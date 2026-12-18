import db from './db.js';

const KNOWN_BRANDS = [
  'skf',
  'fag',
  'ntn',
  'nbc',
  'timken',
  'omron',
  'sick',
  'pepperl+fuchs',
  'pepperl',
  'schneider',
  'banner',
  'fenner',
  'gates',
  'pix',
  'contitech',
  'optibelt',
  'rexroth',
  'bosch',
  'yuken',
  'vickers',
  'smc',
  'festo',
  'airtac',
];

const CATEGORY_MACHINE_MAP = {
  Bearing: [
    'CNC Lathe',
    'Gear Hobber',
    'Conveyor Line',
    'Extrusion Line',
    'Crusher',
    'Textile Loom',
    '5-Axis Mill',
    'Motor Drive',
  ],
  Sensor: [
    'CNC Lathe',
    'Packaging Line',
    'Pharma Bottling',
    'Automation Cell',
    'Conveyor Line',
    '5-Axis Mill',
  ],
  Belt: [
    'Conveyor Line',
    'Extrusion Line',
    'Crusher',
    'Textile Loom',
    'Motor Drive',
    'Gear Hobber',
  ],
  Valve: [
    'Hydraulic Press',
    'Forging Hammer',
    'CNC Lathe',
    'Automation Cell',
    'Packaging Line',
    'Pharma Bottling',
  ],
};

const BRIDGE_FIX_NOTES = {
  Bearing: 'Emergency bronze sleeve/bushing turning & housing repair (2-hr bridge fix)',
  Sensor: 'Temporary mechanical limit-switch / relay bypass rigging (2-hr bridge fix)',
  Belt: 'On-site temporary belt splicing / emergency pulley matching (2-hr bridge fix)',
  Valve: 'Hydraulic hose bypass crimping / solenoid coil rewinding (2-hr bridge fix)',
};

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function estimateEtaMins(distanceKm, avgResponseMins) {
  // Average ~30 km/h across MIDC industrial roads + traffic signals
  const travelMins = Math.max(3, Math.round((distanceKm / 30) * 60));
  return {
    travel_mins: travelMins,
    response_mins: avgResponseMins,
    total_eta_mins: travelMins + avgResponseMins,
  };
}

export function inferCategoryFromQuery(query, explicitCategory) {
  if (explicitCategory && ['Bearing', 'Sensor', 'Belt', 'Valve'].includes(explicitCategory)) {
    return explicitCategory;
  }
  const q = (query || '').toLowerCase();
  if (/bearing|6205|6308|32210|22212|skf|fag|ntn|timken|nbc/.test(q)) return 'Bearing';
  if (/sensor|proxy|proximity|inductive|photo|omron|sick|e2e|e3z|ime12|24v/.test(q)) return 'Sensor';
  if (/belt|b52|spa|fenner|gates|pix|optibelt|contitech/.test(q)) return 'Belt';
  if (/valve|solenoid|hydraulic|pneumatic|rexroth|4we6|yuken|vickers|smc|festo|sy5120/.test(q)) {
    return 'Valve';
  }
  return 'Bearing';
}

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9+]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

function parseJson(value, fallback) {
  try {
    return JSON.parse(value || fallback);
  } catch {
    return JSON.parse(fallback);
  }
}

function parseOrg(org) {
  return {
    ...org,
    machine_profiles: parseJson(org.machine_profiles, '[]'),
    capabilities: parseJson(org.capabilities, '[]'),
  };
}

function parseInv(item) {
  return {
    ...item,
    specs: parseJson(item.specs, '{}'),
  };
}

function computeCompatibility(referenceItem, candidateItem) {
  if (!referenceItem) {
    return {
      score: 96,
      reason: `Matched equivalent group ${candidateItem.equivalent_group}`,
    };
  }
  const refSpecs = referenceItem.specs || {};
  const candSpecs = candidateItem.specs || {};
  const keys = Array.from(new Set([...Object.keys(refSpecs), ...Object.keys(candSpecs)]));
  let matched = 0;
  const highlights = [];
  for (const k of keys) {
    if (refSpecs[k] !== undefined && candSpecs[k] !== undefined && String(refSpecs[k]) === String(candSpecs[k])) {
      matched += 1;
      highlights.push(`${k.replace(/_/g, ' ')}: ${candSpecs[k]}`);
    }
  }
  const ratio = keys.length > 0 ? matched / keys.length : 0.8;
  const score = Math.min(99, Math.max(93, Math.round(92 + ratio * 7)));
  const reason =
    highlights.length > 0
      ? `Cross-brand drop-in (${highlights.slice(0, 2).join(', ')})`
      : `Same ${candidateItem.equivalent_group} industrial spec`;
  return { score, reason };
}

export function runMatchingEngine(sosId, { createPings = true } = {}) {
  const sos = db.prepare('SELECT * FROM sos_requests WHERE id = ?').get(sosId);
  if (!sos) return null;

  const requesterRaw = db.prepare('SELECT * FROM organizations WHERE id = ?').get(sos.requester_org_id);
  if (!requesterRaw) return null;
  const requester = parseOrg(requesterRaw);

  const allOrgs = db.prepare('SELECT * FROM organizations').all().map(parseOrg);
  const allInventory = db.prepare('SELECT * FROM inventory').all().map(parseInv);

  const orgMap = new Map(allOrgs.map((o) => [o.id, o]));
  const queryLower = (sos.part_query || '').toLowerCase();
  const queryTokens = tokenize(sos.part_query);
  const genericStopwords = new Set([
    'bearing',
    'sensor',
    'belt',
    'valve',
    'industrial',
    'spare',
    'part',
    'urgent',
    'line',
    'spindle',
    '24v',
    'vdc',
  ]);

  const brandTokens = queryTokens.filter((t) => KNOWN_BRANDS.includes(t));
  const codeTokens = queryTokens.filter(
    (t) => !KNOWN_BRANDS.includes(t) && !genericStopwords.has(t)
  );

  // Identify candidate items across ALL inventory to discover equivalent_group(s)
  const scoredAll = allInventory.map((item) => {
    const hay = `${item.part_number} ${item.part_name} ${item.brand} ${item.equivalent_group}`.toLowerCase();
    const partNumNorm = item.part_number.toLowerCase();
    const brandNorm = item.brand.toLowerCase();

    let codeMatches = 0;
    for (const tok of codeTokens) {
      if (hay.includes(tok)) codeMatches += 1;
    }

    const brandMatched =
      brandTokens.length === 0 || brandTokens.some((b) => brandNorm.includes(b) || hay.includes(b));

    const exactPartNumHit =
      codeTokens.some((t) => partNumNorm.includes(t) && t.length >= 3) ||
      (queryLower.includes(partNumNorm) && partNumNorm.length >= 3);

    const categoryMatched = item.category === sos.category;

    let relevance = 0;
    if (exactPartNumHit) relevance += 5;
    relevance += codeMatches * 2;
    if (brandMatched && brandTokens.length > 0) relevance += 3;
    if (categoryMatched) relevance += 1;

    // Special handling for "24V Sensor" / "Inductive Sensor" style queries
    if (queryLower.includes('24v') && JSON.stringify(item.specs).toLowerCase().includes('24v')) {
      relevance += 2;
    }

    return {
      item,
      relevance,
      brandMatched,
      exactPartNumHit,
      codeMatches,
      categoryMatched,
    };
  });

  // Determine the matched equivalent_group(s)
  const topHits = scoredAll
    .filter((s) => s.codeMatches > 0 || s.exactPartNumHit || (codeTokens.length === 0 && s.categoryMatched))
    .sort((a, b) => b.relevance - a.relevance);

  const matchedGroups = new Set();
  for (const h of topHits.slice(0, 6)) {
    if (h.relevance >= 3) {
      matchedGroups.add(h.item.equivalent_group);
    }
  }
  if (matchedGroups.size === 0 && topHits.length > 0) {
    matchedGroups.add(topHits[0].item.equivalent_group);
  }

  const referenceItem =
    topHits.find((h) => h.brandMatched && h.exactPartNumHit)?.item || topHits[0]?.item || null;

  const exactMatches = [];
  const equivalentMatches = [];
  const matchedOrgIds = new Set();

  for (const entry of scoredAll) {
    const { item, brandMatched, exactPartNumHit, codeMatches } = entry;
    if (item.quantity <= 0) continue;
    if (item.org_id === requester.id) continue;

    const org = orgMap.get(item.org_id);
    if (!org) continue;

    const distanceKm = haversineKm(requester.lat, requester.lng, org.lat, org.lng);
    if (distanceKm > sos.radius_km) continue;

    const eta = estimateEtaMins(distanceKm, org.avg_response_mins);

    const isInMatchedGroup = matchedGroups.has(item.equivalent_group);
    const isExactMatch =
      (exactPartNumHit || (codeTokens.length === 0 && item.category === sos.category)) &&
      brandMatched;

    if (isExactMatch) {
      matchedOrgIds.add(org.id);
      exactMatches.push({
        layer: 1,
        match_type: 'EXACT_MATCH',
        compatibility_score: 100,
        compatibility_reason: 'Exact OEM brand & specification match',
        distance_km: distanceKm,
        ...eta,
        inventory: item,
        organization: org,
      });
    } else if (isInMatchedGroup || (codeMatches > 0 && item.category === sos.category)) {
      matchedOrgIds.add(org.id);
      const compat = computeCompatibility(referenceItem, item);
      equivalentMatches.push({
        layer: 2,
        match_type: 'CROSS_BRAND_EQUIVALENT',
        compatibility_score: compat.score,
        compatibility_reason: compat.reason,
        distance_km: distanceKm,
        ...eta,
        inventory: item,
        organization: org,
      });
    }
  }

  exactMatches.sort((a, b) => a.total_eta_mins - b.total_eta_mins || b.organization.karma_score - a.organization.karma_score);
  equivalentMatches.sort((a, b) => a.total_eta_mins - b.total_eta_mins || b.organization.karma_score - a.organization.karma_score);

  // Layer 3: Dark Stock Passive Pings for nearby FACTORIES with matching machine profiles
  const relevantMachines = CATEGORY_MACHINE_MAP[sos.category] || ['Conveyor Line', 'CNC Lathe'];

  if (createPings) {
    const existingPings = db
      .prepare('SELECT target_org_id FROM dark_stock_pings WHERE sos_id = ?')
      .all(sosId);
    const pingedOrgIds = new Set(existingPings.map((p) => p.target_org_id));

    const insertPing = db.prepare(`
      INSERT INTO dark_stock_pings (sos_id, target_org_id, status, created_at)
      VALUES (?, ?, 'PENDING', ?)
    `);

    const candidateDarkFactories = allOrgs
      .filter((org) => {
        if (org.type !== 'FACTORY') return false;
        if (org.id === requester.id) return false;
        if (matchedOrgIds.has(org.id)) return false;
        if (pingedOrgIds.has(org.id)) return false;
        const dist = haversineKm(requester.lat, requester.lng, org.lat, org.lng);
        if (dist > sos.radius_km) return false;
        return org.machine_profiles.some((m) => relevantMachines.includes(m));
      })
      .sort(
        (a, b) =>
          haversineKm(requester.lat, requester.lng, a.lat, a.lng) -
          haversineKm(requester.lat, requester.lng, b.lat, b.lng)
      );

    // Fallback: if no un-matched factory had overlapping machine profile, still ping closest factory
    const targets =
      candidateDarkFactories.length > 0
        ? candidateDarkFactories.slice(0, 4)
        : allOrgs
            .filter(
              (org) =>
                org.type === 'FACTORY' &&
                org.id !== requester.id &&
                !pingedOrgIds.has(org.id) &&
                haversineKm(requester.lat, requester.lng, org.lat, org.lng) <= sos.radius_km
            )
            .slice(0, 3);

    const nowIso = new Date().toISOString();
    for (const target of targets) {
      insertPing.run(sosId, target.id, nowIso);
    }
  }

  const pingRows = db
    .prepare('SELECT * FROM dark_stock_pings WHERE sos_id = ? ORDER BY id ASC')
    .all(sosId);

  const darkStockPings = pingRows.map((ping) => {
    const org = orgMap.get(ping.target_org_id);
    const distanceKm = org ? haversineKm(requester.lat, requester.lng, org.lat, org.lng) : 0;
    const eta = org
      ? estimateEtaMins(distanceKm, org.avg_response_mins)
      : { travel_mins: 10, response_mins: 10, total_eta_mins: 20 };

    const invItem = ping.confirmed_inventory_id
      ? parseInv(db.prepare('SELECT * FROM inventory WHERE id = ?').get(ping.confirmed_inventory_id))
      : null;

    const matchingMachines = org
      ? org.machine_profiles.filter((m) => relevantMachines.includes(m))
      : [];

    return {
      ...ping,
      layer: 3,
      match_type:
        ping.status === 'CONFIRMED_AVAILABLE' ? 'DARK_STOCK_CONFIRMED' : 'DARK_STOCK_PING',
      distance_km: distanceKm,
      ...eta,
      matching_machines: matchingMachines,
      organization: org,
      inventory: invItem,
    };
  });

  // Layer 4: Bridge-Fix Workshop Fallback
  const bridgeWorkshops = allOrgs
    .filter((org) => {
      if (org.type !== 'WORKSHOP') return false;
      const dist = haversineKm(requester.lat, requester.lng, org.lat, org.lng);
      return dist <= sos.radius_km;
    })
    .map((org) => {
      const distanceKm = haversineKm(requester.lat, requester.lng, org.lat, org.lng);
      const eta = estimateEtaMins(distanceKm, org.avg_response_mins);
      return {
        layer: 4,
        match_type: 'BRIDGE_FIX_WORKSHOP',
        distance_km: distanceKm,
        ...eta,
        bridge_fix_capability:
          BRIDGE_FIX_NOTES[sos.category] || 'Emergency machining & temporary restoration (2-hr fix)',
        organization: org,
      };
    })
    .sort((a, b) => a.total_eta_mins - b.total_eta_mins || b.organization.karma_score - a.organization.karma_score);

  const activeLocks = db
    .prepare('SELECT * FROM part_locks_and_rgp WHERE sos_id = ? ORDER BY id DESC')
    .all(sosId);

  return {
    sos: {
      ...sos,
      specs: parseJson(sos.specs, '{}'),
    },
    requester,
    exact_matches: exactMatches,
    equivalent_matches: equivalentMatches,
    dark_stock_pings: darkStockPings,
    bridge_workshops: bridgeWorkshops,
    locks: activeLocks,
    summary: {
      exact_count: exactMatches.length,
      equivalent_count: equivalentMatches.length,
      confirmed_dark_stock_count: darkStockPings.filter((p) => p.status === 'CONFIRMED_AVAILABLE').length,
      pending_dark_stock_count: darkStockPings.filter((p) => p.status === 'PENDING').length,
      workshop_count: bridgeWorkshops.length,
      fastest_eta_mins:
        [
          ...exactMatches,
          ...equivalentMatches,
          ...darkStockPings.filter((p) => p.status === 'CONFIRMED_AVAILABLE' && p.inventory?.quantity > 0),
        ].sort((a, b) => a.total_eta_mins - b.total_eta_mins)[0]?.total_eta_mins ?? null,
    },
  };
}

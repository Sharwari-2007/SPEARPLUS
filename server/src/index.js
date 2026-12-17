import express from 'express';
import cors from 'cors';
import multer from 'multer';
import db from './db.js';
import { seedDatabase } from './seed.js';
import { inferCategoryFromQuery, runMatchingEngine } from './matching.js';
import { parseMessyInventory } from './parser.js';

const app = express();
const PORT = process.env.PORT || 5000;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Auto-initialize and seed database on first server startup
const seedStatus = seedDatabase();
console.log('SparePulse DB initialized:', seedStatus);

function parseOrgRow(row) {
  if (!row) return null;
  return {
    ...row,
    machine_profiles: JSON.parse(row.machine_profiles || '[]'),
    capabilities: JSON.parse(row.capabilities || '[]'),
  };
}

function generateGatePassCode(mode) {
  const prefix = mode === 'BORROW_RGP' ? 'RGP-MIDC' : 'BUY-MIDC';
  for (let i = 0; i < 10; i += 1) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `${prefix}-${num}`;
    const existing = db.prepare('SELECT id FROM part_locks_and_rgp WHERE gate_pass_code = ?').get(code);
    if (!existing) return code;
  }
  return `${prefix}-${Date.now().toString().slice(-5)}`;
}

function refreshExpiredLocks() {
  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE part_locks_and_rgp
     SET status = 'EXPIRED'
     WHERE status = 'ACTIVE' AND expires_at <= ?`
  ).run(nowIso);
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'SparePulse API', timestamp: new Date().toISOString() });
});

app.get('/api/organizations', (req, res) => {
  const rows = db.prepare('SELECT * FROM organizations ORDER BY rollout_phase ASC, karma_score DESC').all();
  res.json(rows.map(parseOrgRow));
});

app.get('/api/inventory', (req, res) => {
  const { org_id, category } = req.query;
  let sql = `
    SELECT i.*, o.name as org_name, o.cluster as org_cluster, o.type as org_type
    FROM inventory i
    JOIN organizations o ON o.id = i.org_id
    WHERE 1=1
  `;
  const params = [];
  if (org_id) {
    sql += ' AND i.org_id = ?';
    params.push(Number(org_id));
  }
  if (category) {
    sql += ' AND i.category = ?';
    params.push(category);
  }
  sql += ' ORDER BY i.id DESC';
  const rows = db.prepare(sql).all(...params);
  res.json(
    rows.map((r) => ({
      ...r,
      specs: JSON.parse(r.specs || '{}'),
    }))
  );
});

app.get('/api/sos', (req, res) => {
  const rows = db
    .prepare(
      `SELECT s.*, o.name as requester_name, o.cluster as requester_cluster
       FROM sos_requests s
       JOIN organizations o ON o.id = s.requester_org_id
       ORDER BY s.id DESC
       LIMIT 20`
    )
    .all();
  res.json(
    rows.map((r) => ({
      ...r,
      specs: JSON.parse(r.specs || '{}'),
    }))
  );
});

app.get('/api/sos/:id', (req, res) => {
  const sosId = Number(req.params.id);
  const result = runMatchingEngine(sosId, { createPings: false });
  if (!result) {
    return res.status(404).json({ error: 'SOS request not found' });
  }
  return res.json(result);
});

app.post('/api/sos', (req, res) => {
  try {
    const {
      requester_org_id,
      part_query,
      category,
      specs = {},
      radius_km = 15,
      urgency = 'CRITICAL',
    } = req.body;

    if (!part_query || !String(part_query).trim()) {
      return res.status(400).json({ error: 'part_query is required' });
    }

    let requesterId = Number(requester_org_id);
    if (!requesterId) {
      const defaultOrg = db
        .prepare("SELECT id FROM organizations WHERE type = 'FACTORY' ORDER BY id ASC LIMIT 1")
        .get();
      requesterId = defaultOrg?.id;
    }

    const requesterOrg = db.prepare('SELECT id FROM organizations WHERE id = ?').get(requesterId);
    if (!requesterOrg) {
      return res.status(400).json({ error: 'Invalid requester_org_id' });
    }

    const resolvedCategory = inferCategoryFromQuery(part_query, category);
    const resolvedUrgency = urgency === 'HIGH' ? 'HIGH' : 'CRITICAL';
    const resolvedRadius = Math.max(1, Math.min(100, Number(radius_km) || 15));
    const specsJson = typeof specs === 'string' ? specs : JSON.stringify(specs || {});
    const nowIso = new Date().toISOString();

    const insert = db
      .prepare(
        `INSERT INTO sos_requests (
          requester_org_id, part_query, category, specs, radius_km, urgency, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'OPEN', ?)`
      )
      .run(
        requesterId,
        String(part_query).trim(),
        resolvedCategory,
        specsJson,
        resolvedRadius,
        resolvedUrgency,
        nowIso
      );

    const matchingResult = runMatchingEngine(insert.lastInsertRowid, { createPings: true });
    return res.status(201).json(matchingResult);
  } catch (err) {
    console.error('Error creating SOS:', err);
    return res.status(500).json({ error: 'Failed to create SOS alert' });
  }
});

app.post('/api/locks', (req, res) => {
  try {
    const { sos_id, provider_org_id, inventory_id, mode = 'BUY' } = req.body;
    if (!sos_id || !provider_org_id || !inventory_id) {
      return res.status(400).json({ error: 'sos_id, provider_org_id, and inventory_id are required' });
    }
    if (!['BUY', 'BORROW_RGP'].includes(mode)) {
      return res.status(400).json({ error: 'mode must be BUY or BORROW_RGP' });
    }

    const lockTx = db.transaction(() => {
      const sos = db.prepare('SELECT * FROM sos_requests WHERE id = ?').get(Number(sos_id));
      if (!sos) throw Object.assign(new Error('SOS request not found'), { status: 404 });

      const inv = db.prepare('SELECT * FROM inventory WHERE id = ?').get(Number(inventory_id));
      if (!inv) throw Object.assign(new Error('Inventory item not found'), { status: 404 });
      if (inv.quantity <= 0) throw Object.assign(new Error('Part is out of stock'), { status: 409 });

      const provider = db.prepare('SELECT * FROM organizations WHERE id = ?').get(Number(provider_org_id));
      if (!provider) throw Object.assign(new Error('Provider organization not found'), { status: 404 });

      // Decrement inventory quantity
      db.prepare('UPDATE inventory SET quantity = quantity - 1 WHERE id = ?').run(inv.id);

      const now = new Date();
      const expiresAt = new Date(now.getTime() + 45 * 60 * 1000).toISOString();
      const gatePassCode = generateGatePassCode(mode);
      const replenishmentStatus = mode === 'BORROW_RGP' ? 'AUTO_ORDERED_48H' : 'NONE';

      const lockInfo = db
        .prepare(
          `INSERT INTO part_locks_and_rgp (
            sos_id, provider_org_id, inventory_id, mode, gate_pass_code, expires_at,
            replenishment_status, status, part_label, unit_price, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?)`
        )
        .run(
          sos.id,
          provider.id,
          inv.id,
          mode,
          gatePassCode,
          expiresAt,
          replenishmentStatus,
          inv.part_name,
          inv.unit_price,
          now.toISOString()
        );

      // Update SOS status to LOCKED
      db.prepare("UPDATE sos_requests SET status = 'LOCKED' WHERE id = ?").run(sos.id);

      // Award +10 Karma points (capped at 100 for display or allowed to grow? Spec says karma_score (0-100), let's cap at 100 or allow up to 100, actually let's check: cap at 100 so leaderboard stays 0-100, or store exact? Let's cap at 100 if >=95? Wait: "Also awards +10 Karma points to the provider" — if a 86 score becomes 96, or 92 becomes 100, let's use MIN(100, karma_score + 10) OR let it increment cleanly. Wait: if someone has 94 and gets +10, capping at 100 might hide the +10 badge! Let's check schema: "karma_score (0-100)". Let's cap at 100 in DB or show exact? Let's compute newKarma = Math.min(100, provider.karma_score + 10), and return karma_awarded: 10 in the response so both 0-100 invariant and +10 reward are crystal clear!)
      const newKarma = Math.min(100, provider.karma_score + 10);
      db.prepare('UPDATE organizations SET karma_score = ? WHERE id = ?').run(newKarma, provider.id);

      const createdLock = db.prepare('SELECT * FROM part_locks_and_rgp WHERE id = ?').get(lockInfo.lastInsertRowid);
      return {
        lock: createdLock,
        karma_awarded: 10,
        new_karma_score: newKarma,
        provider: parseOrgRow(db.prepare('SELECT * FROM organizations WHERE id = ?').get(provider.id)),
      };
    });

    const result = lockTx();
    return res.status(201).json(result);
  } catch (err) {
    console.error('Error creating lock:', err);
    return res.status(err.status || 500).json({ error: err.message || 'Failed to lock part' });
  }
});

app.get('/api/locks', (req, res) => {
  refreshExpiredLocks();
  const rows = db
    .prepare(
      `SELECT
        l.*,
        s.part_query,
        s.urgency,
        s.requester_org_id,
        req.name as requester_name,
        req.cluster as requester_cluster,
        req.address as requester_address,
        prov.name as provider_name,
        prov.type as provider_type,
        prov.cluster as provider_cluster,
        prov.address as provider_address,
        prov.contact_phone as provider_phone,
        prov.karma_score as provider_karma,
        i.part_number,
        i.brand,
        i.category
       FROM part_locks_and_rgp l
       JOIN sos_requests s ON s.id = l.sos_id
       JOIN organizations req ON req.id = s.requester_org_id
       JOIN organizations prov ON prov.id = l.provider_org_id
       LEFT JOIN inventory i ON i.id = l.inventory_id
       ORDER BY l.id DESC`
    )
    .all();

  res.json(rows);
});

app.patch('/api/locks/:id/status', (req, res) => {
  const lockId = Number(req.params.id);
  const { status } = req.body;
  if (!['ACTIVE', 'PICKED_UP', 'EXPIRED'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const tx = db.transaction(() => {
    const lock = db.prepare('SELECT * FROM part_locks_and_rgp WHERE id = ?').get(lockId);
    if (!lock) return null;

    db.prepare('UPDATE part_locks_and_rgp SET status = ? WHERE id = ?').run(status, lockId);
    if (status === 'PICKED_UP') {
      db.prepare("UPDATE sos_requests SET status = 'FULFILLED' WHERE id = ?").run(lock.sos_id);
    }
    return db.prepare('SELECT * FROM part_locks_and_rgp WHERE id = ?').get(lockId);
  });

  const updated = tx();
  if (!updated) return res.status(404).json({ error: 'Gate pass lock not found' });
  return res.json(updated);
});

app.get('/api/pings', (req, res) => {
  const { sos_id } = req.query;
  let sql = `
    SELECT
      p.*,
      t.name as target_org_name,
      t.cluster as target_cluster,
      t.contact_phone as target_phone,
      t.machine_profiles as target_machines,
      s.part_query,
      s.category,
      s.urgency,
      req.name as requester_name,
      req.cluster as requester_cluster
    FROM dark_stock_pings p
    JOIN organizations t ON t.id = p.target_org_id
    JOIN sos_requests s ON s.id = p.sos_id
    JOIN organizations req ON req.id = s.requester_org_id
    WHERE 1=1
  `;
  const params = [];
  if (sos_id) {
    sql += ' AND p.sos_id = ?';
    params.push(Number(sos_id));
  }
  sql += ' ORDER BY p.id DESC LIMIT 30';
  const rows = db.prepare(sql).all(...params);
  res.json(
    rows.map((r) => ({
      ...r,
      target_machines: JSON.parse(r.target_machines || '[]'),
    }))
  );
});

app.post('/api/pings/:id/respond', (req, res) => {
  try {
    const pingId = Number(req.params.id);
    const { response, part_note, quantity = 1 } = req.body;
    if (!['CONFIRMED_AVAILABLE', 'NO_STOCK'].includes(response)) {
      return res.status(400).json({ error: 'response must be CONFIRMED_AVAILABLE or NO_STOCK' });
    }

    const tx = db.transaction(() => {
      const ping = db.prepare('SELECT * FROM dark_stock_pings WHERE id = ?').get(pingId);
      if (!ping) throw Object.assign(new Error('Ping not found'), { status: 404 });

      const sos = db.prepare('SELECT * FROM sos_requests WHERE id = ?').get(ping.sos_id);
      if (!sos) throw Object.assign(new Error('Parent SOS not found'), { status: 404 });

      let confirmedInvId = ping.confirmed_inventory_id;
      let note = part_note || '';

      if (response === 'CONFIRMED_AVAILABLE') {
        if (!confirmedInvId) {
          const parsed = parseMessyInventory({
            rawText: `${part_note || sos.part_query} - ${Math.max(1, Number(quantity) || 1)} pcs`,
          })[0];

          const invInfo = db
            .prepare(
              `INSERT INTO inventory (
                org_id, part_number, part_name, category, brand, specs, equivalent_group, quantity, unit_price
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .run(
              ping.target_org_id,
              parsed?.part_number || 'DS-SPARE-1',
              parsed?.part_name || `${sos.part_query} (Unlisted Store Spare)`,
              sos.category || parsed?.category || 'Bearing',
              parsed?.brand || 'OEM Spare',
              JSON.stringify(parsed?.specs || { source: 'Dark Stock Confirmation' }),
              parsed?.equivalent_group || 'EQ-DARK-STOCK',
              Math.max(1, Number(quantity) || 1),
              parsed?.unit_price || 450
            );
          confirmedInvId = invInfo.lastInsertRowid;
          note = note || `Confirmed 1 spare in maintenance store cupboard`;
        }
      }

      db.prepare(
        `UPDATE dark_stock_pings
         SET status = ?, confirmed_inventory_id = ?, confirmed_part_note = ?
         WHERE id = ?`
      ).run(response, confirmedInvId || null, note, pingId);

      return ping.sos_id;
    });

    const sosId = tx();
    const updatedSos = runMatchingEngine(sosId, { createPings: false });
    return res.json({ ok: true, sos: updatedSos });
  } catch (err) {
    console.error('Error responding to ping:', err);
    return res.status(err.status || 500).json({ error: err.message || 'Failed to respond to ping' });
  }
});

app.post('/api/inventory/messy-import', upload.single('file'), (req, res) => {
  try {
    const csvText = req.file ? req.file.buffer.toString('utf8') : req.body.csvText || '';
    const rawText = req.body.rawText || '';
    const previewOnly = req.body.previewOnly === true || req.body.previewOnly === 'true';
    const orgId = Number(req.body.orgId || req.body.org_id || 1);

    const parsedItems = parseMessyInventory({ rawText, csvText });
    if (parsedItems.length === 0) {
      return res.status(400).json({ error: 'No recognizable spare parts found in input' });
    }

    if (previewOnly) {
      return res.json({ preview: true, count: parsedItems.length, items: parsedItems });
    }

    const org = db.prepare('SELECT id, name FROM organizations WHERE id = ?').get(orgId);
    if (!org) {
      return res.status(400).json({ error: 'Invalid organization ID' });
    }

    const insertTx = db.transaction(() => {
      const insertStmt = db.prepare(`
        INSERT INTO inventory (
          org_id, part_number, part_name, category, brand, specs, equivalent_group, quantity, unit_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const saved = [];
      for (const item of parsedItems) {
        const info = insertStmt.run(
          org.id,
          item.part_number,
          item.part_name,
          item.category,
          item.brand,
          JSON.stringify(item.specs || {}),
          item.equivalent_group,
          item.quantity,
          item.unit_price
        );
        saved.push({ id: info.lastInsertRowid, org_id: org.id, org_name: org.name, ...item });
      }
      return saved;
    });

    const savedItems = insertTx();
    return res.status(201).json({
      preview: false,
      imported_count: savedItems.length,
      organization: org,
      items: savedItems,
    });
  } catch (err) {
    console.error('Error in messy-import:', err);
    return res.status(500).json({ error: 'Failed to parse or import messy inventory' });
  }
});

app.get('/api/cluster-stats', (req, res) => {
  refreshExpiredLocks();
  const orgs = db.prepare('SELECT * FROM organizations ORDER BY karma_score DESC').all().map(parseOrgRow);
  const invSummary = db
    .prepare(
      `SELECT COUNT(*) as total_skus, COALESCE(SUM(quantity), 0) as total_units
       FROM inventory`
    )
    .get();

  const locksCount = db.prepare('SELECT COUNT(*) as total FROM part_locks_and_rgp').get();
  const activeLocksCount = db
    .prepare("SELECT COUNT(*) as total FROM part_locks_and_rgp WHERE status = 'ACTIVE'")
    .get();
  const rgpBorrowCount = db
    .prepare("SELECT COUNT(*) as total FROM part_locks_and_rgp WHERE mode = 'BORROW_RGP'")
    .get();
  const sosCount = db.prepare('SELECT COUNT(*) as total FROM sos_requests').get();

  const lentCounts = db
    .prepare(
      `SELECT provider_org_id, COUNT(*) as parts_shared
       FROM part_locks_and_rgp
       GROUP BY provider_org_id`
    )
    .all();
  const lentMap = new Map(lentCounts.map((r) => [r.provider_org_id, r.parts_shared]));

  const leaderboard = orgs.map((o, idx) => ({
    rank: idx + 1,
    ...o,
    parts_shared: lentMap.get(o.id) || 0,
    priority_tier:
      o.karma_score >= 90
        ? 'Apex Priority (<5m Routing)'
        : o.karma_score >= 80
          ? 'Gold Mutual-Aid'
          : 'Standard Member',
  }));

  const phases = [
    {
      phase: 1,
      title: 'Phase 1: 10-Factory Hingna MIDC Pilot',
      subtitle: 'Peer-to-peer emergency spare sharing within 5 km',
      clusters: ['Hingna MIDC'],
      node_types: ['FACTORY'],
      avg_downtime_before_mins: 240,
      avg_downtime_after_mins: 24,
      downtime_reduction_pct: 90,
      active_nodes: orgs.filter((o) => o.rollout_phase <= 1).length,
      coverage_radius_km: 5,
    },
    {
      phase: 2,
      title: 'Phase 2: Local Dealers & Repair Shops',
      subtitle: 'Authorized stockists + 2-hr bridge-fix workshops integrated',
      clusters: ['Hingna MIDC'],
      node_types: ['FACTORY', 'DEALER', 'WORKSHOP'],
      avg_downtime_before_mins: 240,
      avg_downtime_after_mins: 16,
      downtime_reduction_pct: 93,
      active_nodes: orgs.filter((o) => o.rollout_phase <= 2).length,
      coverage_radius_km: 10,
    },
    {
      phase: 3,
      title: 'Phase 3: Hingna + MIHAN + Butibori Connected Network',
      subtitle: 'Full Nagpur Industrial Corridor mutual-aid & 48h RGP mesh',
      clusters: ['Hingna MIDC', 'MIHAN', 'Butibori'],
      node_types: ['FACTORY', 'DEALER', 'WORKSHOP'],
      avg_downtime_before_mins: 240,
      avg_downtime_after_mins: 11,
      downtime_reduction_pct: 95,
      active_nodes: orgs.length,
      coverage_radius_km: 30,
    },
  ];

  res.json({
    metrics: {
      total_organizations: orgs.length,
      total_skus: invSummary.total_skus,
      total_units: invSummary.total_units,
      total_sos_alerts: sosCount.total,
      total_locks_issued: locksCount.total,
      active_locks: activeLocksCount.total,
      rgp_borrows: rgpBorrowCount.total,
    },
    leaderboard,
    organizations: orgs,
    phases,
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SparePulse API server running on http://localhost:${PORT}`);
});

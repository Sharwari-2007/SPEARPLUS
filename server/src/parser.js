const BRAND_DICTIONARY = [
  { key: 'skf', label: 'SKF' },
  { key: 'fag', label: 'FAG' },
  { key: 'ntn', label: 'NTN' },
  { key: 'nbc', label: 'NBC' },
  { key: 'timken', label: 'Timken' },
  { key: 'omron', label: 'Omron' },
  { key: 'sick', label: 'Sick' },
  { key: 'pepperl', label: 'Pepperl+Fuchs' },
  { key: 'schneider', label: 'Schneider' },
  { key: 'banner', label: 'Banner' },
  { key: 'fenner', label: 'Fenner' },
  { key: 'gates', label: 'Gates' },
  { key: 'pix', label: 'Pix' },
  { key: 'contitech', label: 'ContiTech' },
  { key: 'optibelt', label: 'Optibelt' },
  { key: 'rexroth', label: 'Rexroth' },
  { key: 'bosch', label: 'Rexroth' },
  { key: 'yuken', label: 'Yuken' },
  { key: 'vickers', label: 'Vickers' },
  { key: 'smc', label: 'SMC' },
  { key: 'festo', label: 'Festo' },
  { key: 'airtac', label: 'Airtac' },
];

const EQUIVALENT_RULES = [
  { pattern: /\b6205\b/i, group: 'EQ-6205-BRG', category: 'Bearing', price: 420, specs: { bore_mm: 25, od_mm: 52, width_mm: 15 } },
  { pattern: /\b6308\b/i, group: 'EQ-6308-BRG', category: 'Bearing', price: 1240, specs: { bore_mm: 40, od_mm: 90, width_mm: 23 } },
  { pattern: /\b32210\b/i, group: 'EQ-32210-BRG', category: 'Bearing', price: 1850, specs: { bore_mm: 50, od_mm: 90, width_mm: 24.75 } },
  { pattern: /\b22212\b/i, group: 'EQ-22212-BRG', category: 'Bearing', price: 4550, specs: { bore_mm: 60, od_mm: 110, width_mm: 28 } },
  { pattern: /\bb52\b/i, group: 'EQ-B52-BELT', category: 'Belt', price: 390, specs: { section: 'B', top_width_mm: 17, inside_length_in: 52 } },
  { pattern: /\bspa\s*1600\b/i, group: 'EQ-SPA1600-BELT', category: 'Belt', price: 560, specs: { section: 'SPA', pitch_length_mm: 1600 } },
  { pattern: /\b(4we6|dsg-01|dg4v)\b/i, group: 'EQ-4WE6-VALVE', category: 'Valve', price: 7200, specs: { size: 'NG6 / CETOP 3', voltage: '24VDC' } },
  { pattern: /\b(sy5120|vuvg|4v210)\b/i, group: 'EQ-SY5120-VALVE', category: 'Valve', price: 2850, specs: { voltage: '24VDC', function: '5/2 Solenoid' } },
  { pattern: /\b(e2e|ime12|nbb4|xs612|24v.*(?:prox|inductive|sensor))\b/i, group: 'EQ-24V-IND', category: 'Sensor', price: 1650, specs: { voltage: '24VDC', thread: 'M12', sensing_mm: 4 } },
  { pattern: /\b(e3z|qs18|wtb4|photo)\b/i, group: 'EQ-24V-PHOTO', category: 'Sensor', price: 2400, specs: { voltage: '24VDC', type: 'Photoelectric' } },
];

function detectCategory(text) {
  const lower = text.toLowerCase();
  if (/bearing|brg|6205|6308|6206|6204|32210|22212|roller|ball/.test(lower)) return 'Bearing';
  if (/sensor|proxy|prox|proximity|inductive|photo|switch|24v/.test(lower)) return 'Sensor';
  if (/belt|v-belt|vbelt|b52|b48|spa|spb|pulley/.test(lower)) return 'Belt';
  if (/valve|solenoid|hydraulic|pneumatic|4we6|sy5120|dsg/.test(lower)) return 'Valve';
  return 'Bearing';
}

function detectBrand(text) {
  const lower = text.toLowerCase();
  for (const b of BRAND_DICTIONARY) {
    if (new RegExp(`\\b${b.key}\\b`, 'i').test(lower)) {
      return b.label;
    }
  }
  return 'Generic';
}

function titleCase(str) {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      if (/^(skf|fag|ntn|nbc|smc|24v|vdc|m12|b52|ng6)$/i.test(w)) return w.toUpperCase();
      if (/^[a-z0-9-]+$/i.test(w) && /\d/.test(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(' ');
}

function extractPartNumber(cleanedName, category) {
  // Look for industrial alphanumeric codes like 6205-2Z, E2E-X5ME1, B52, 4WE6, SPA1600
  const tokens = cleanedName.split(/\s+/);
  const codeCandidate = tokens.find(
    (t) =>
      /\d/.test(t) &&
      !/^\d+v(dc|ac)?$/i.test(t) &&
      t.length >= 3 &&
      t.length <= 20
  );
  if (codeCandidate) return codeCandidate.toUpperCase();

  if (category === 'Sensor' && /24v/i.test(cleanedName)) return 'IND-24V-M12';
  return `${category.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
}

function inferEquivalentAndDefaults(text, category, partNumber) {
  for (const rule of EQUIVALENT_RULES) {
    if (rule.pattern.test(text)) {
      return {
        category: rule.category,
        equivalent_group: rule.group,
        unit_price: rule.price,
        specs: rule.specs,
      };
    }
  }
  const cleanCode = partNumber.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 8) || 'GEN';
  const defaultPrices = { Bearing: 650, Sensor: 1500, Belt: 420, Valve: 3800 };
  return {
    category,
    equivalent_group: `EQ-${cleanCode}-${category.slice(0, 3).toUpperCase()}`,
    unit_price: defaultPrices[category] || 500,
    specs: { imported: true },
  };
}

function parseSingleLine(rawLine) {
  const line = rawLine.trim();
  if (!line) return null;

  // Extract quantity patterns: "4 pcs", "2 nos", "x3", "qty 5", "(3)", or trailing integer
  let quantity = 1;
  let working = line;

  const qtyPatterns = [
    /(?:qty|quantity)\s*[:=-]?\s*(\d+)/i,
    /[-–—,:]\s*(\d+)\s*(?:pcs?|nos?\.?|units?|ea|numbers?|pieces?)?\s*$/i,
    /\b(\d+)\s*(?:pcs?|nos?\.?|units?|pieces?|numbers?)\b/i,
    /\bx\s*(\d+)\b/i,
    /\s+(\d+)\s*$/,
  ];

  for (const pat of qtyPatterns) {
    const match = working.match(pat);
    if (match) {
      const parsedQty = parseInt(match[1], 10);
      if (!Number.isNaN(parsedQty) && parsedQty > 0 && parsedQty < 10000) {
        quantity = parsedQty;
        working = working.replace(match[0], ' ').trim();
        break;
      }
    }
  }

  working = working.replace(/^[-•*\d.)]+\s*/, '').replace(/[-–—,:]+$/, '').trim();
  if (!working) return null;

  // Expand shorthand register slang
  working = working.replace(/\bproxy\b/gi, 'Proximity');
  working = working.replace(/\bbrg\b/gi, 'Bearing');
  working = working.replace(/\bhyd\b/gi, 'Hydraulic');

  const brand = detectBrand(working);
  const baseCategory = detectCategory(working);
  const partNumber = extractPartNumber(working, baseCategory);
  const defaults = inferEquivalentAndDefaults(working, baseCategory, partNumber);

  let partName = titleCase(working);
  if (brand !== 'Generic' && !partName.toLowerCase().includes(brand.toLowerCase())) {
    partName = `${brand} ${partName}`;
  }

  return {
    part_number: partNumber,
    part_name: partName,
    category: defaults.category,
    brand,
    quantity,
    unit_price: defaults.unit_price,
    equivalent_group: defaults.equivalent_group,
    specs: defaults.specs,
    raw_source: line,
  };
}

function parseCsvContent(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const splitRow = (row) =>
    row.split(',').map((cell) => cell.trim().replace(/^["']|["']$/g, ''));

  const firstRow = splitRow(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstRow.some((c) =>
    ['part_name', 'part', 'name', 'item', 'brand', 'qty', 'quantity', 'category', 'part_number'].includes(c)
  );

  if (!hasHeader) {
    // Treat each row/cell intelligently
    return lines
      .map((line) => {
        const cols = splitRow(line);
        if (cols.length >= 2 && /^\d+$/.test(cols[1])) {
          return parseSingleLine(`${cols[0]} - ${cols[1]} pcs`);
        }
        return parseSingleLine(cols.join(' '));
      })
      .filter(Boolean);
  }

  const colIdx = {
    part_number: firstRow.findIndex((h) => ['part_number', 'part_no', 'sku', 'code'].includes(h)),
    part_name: firstRow.findIndex((h) => ['part_name', 'part', 'name', 'item', 'description'].includes(h)),
    brand: firstRow.findIndex((h) => ['brand', 'make', 'oem'].includes(h)),
    category: firstRow.findIndex((h) => ['category', 'type', 'group'].includes(h)),
    quantity: firstRow.findIndex((h) => ['quantity', 'qty', 'stock', 'count', 'nos'].includes(h)),
    unit_price: firstRow.findIndex((h) => ['unit_price', 'price', 'rate', 'cost'].includes(h)),
  };

  const results = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitRow(lines[i]);
    if (cols.every((c) => !c)) continue;

    const rawName = (colIdx.part_name >= 0 ? cols[colIdx.part_name] : cols[0]) || '';
    const rawBrand = colIdx.brand >= 0 ? cols[colIdx.brand] : '';
    const rawPartNo = colIdx.part_number >= 0 ? cols[colIdx.part_number] : '';
    const rawCat = colIdx.category >= 0 ? cols[colIdx.category] : '';
    const rawQty = colIdx.quantity >= 0 ? parseInt(cols[colIdx.quantity], 10) : NaN;
    const rawPrice = colIdx.unit_price >= 0 ? parseFloat(cols[colIdx.unit_price]) : NaN;

    const combined = [rawBrand, rawPartNo, rawName].filter(Boolean).join(' ');
    const parsed = parseSingleLine(combined);
    if (!parsed) continue;

    if (rawBrand) parsed.brand = titleCase(rawBrand);
    if (rawPartNo) parsed.part_number = rawPartNo.toUpperCase();
    if (rawCat && ['Bearing', 'Sensor', 'Belt', 'Valve'].includes(titleCase(rawCat))) {
      parsed.category = titleCase(rawCat);
    }
    if (!Number.isNaN(rawQty) && rawQty > 0) parsed.quantity = rawQty;
    if (!Number.isNaN(rawPrice) && rawPrice > 0) parsed.unit_price = rawPrice;
    parsed.raw_source = lines[i];
    results.push(parsed);
  }

  return results;
}

export function parseMessyInventory({ rawText = '', csvText = '' }) {
  if (csvText && csvText.trim().length > 0) {
    return parseCsvContent(csvText);
  }

  const trimmed = (rawText || '').trim();
  if (!trimmed) return [];

  // Detect if user pasted CSV into rawText box
  const firstLine = trimmed.split(/\r?\n/)[0] || '';
  if (
    firstLine.includes(',') &&
    /part_name|quantity|brand|category/i.test(firstLine)
  ) {
    return parseCsvContent(trimmed);
  }

  // Split by newlines, semicolons, or commas (when commas separate distinct items)
  const chunks = trimmed
    .split(/[\r\n;]+/)
    .flatMap((line) => line.split(/,(?=\s*[a-zA-Z0-9])/))
    .map((s) => s.trim())
    .filter(Boolean);

  return chunks.map(parseSingleLine).filter(Boolean);
}

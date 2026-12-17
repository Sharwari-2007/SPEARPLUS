import db, { initializeSchema } from './db.js';

const ORGANIZATIONS = [
  // Hingna MIDC (Phase 1 Pilot Factories + Phase 2 Dealers/Workshops)
  {
    name: 'Vidarbha Precision Gears Pvt Ltd',
    type: 'FACTORY',
    cluster: 'Hingna MIDC',
    lat: 21.1215,
    lng: 78.9852,
    machine_profiles: ['CNC Lathe', 'Gear Hobber', 'Conveyor Line'],
    karma_score: 86,
    avg_response_mins: 8,
    contact_phone: '+91 98230 11204',
    address: 'Plot C-14, Hingna MIDC, Nagpur 440016',
    capabilities: ['CNC Turning', 'Spur & Helical Gears'],
    rollout_phase: 1,
  },
  {
    name: 'Nagpur Auto Ancillaries Ltd',
    type: 'FACTORY',
    cluster: 'Hingna MIDC',
    lat: 21.1258,
    lng: 78.9918,
    machine_profiles: ['CNC Lathe', 'Hydraulic Press', 'Conveyor Line'],
    karma_score: 92,
    avg_response_mins: 6,
    contact_phone: '+91 98230 22419',
    address: 'Plot E-42, Hingna MIDC, Nagpur 440016',
    capabilities: ['Stamping', 'Automated Machining'],
    rollout_phase: 1,
  },
  {
    name: 'Deccan Agro Extrusions',
    type: 'FACTORY',
    cluster: 'Hingna MIDC',
    lat: 21.1134,
    lng: 78.9788,
    machine_profiles: ['Conveyor Line', 'Extrusion Line', 'Crusher'],
    karma_score: 71,
    avg_response_mins: 10,
    contact_phone: '+91 98225 61209',
    address: 'Plot A-8, Hingna MIDC, Nagpur 440016',
    capabilities: ['Pelletizing', 'High-Torque Drives'],
    rollout_phase: 1,
  },
  {
    name: 'Orange City Packaging Systems',
    type: 'FACTORY',
    cluster: 'Hingna MIDC',
    lat: 21.1301,
    lng: 78.9942,
    machine_profiles: ['Packaging Line', 'Automation Cell', 'Conveyor Line'],
    karma_score: 78,
    avg_response_mins: 9,
    contact_phone: '+91 97654 88102',
    address: 'Plot J-21, Hingna MIDC, Nagpur 440016',
    capabilities: ['High-Speed Cartoners', 'PLC Conveyors'],
    rollout_phase: 1,
  },
  {
    name: 'Central India Bearings & Mill Stores',
    type: 'DEALER',
    cluster: 'Hingna MIDC',
    lat: 21.1172,
    lng: 78.9985,
    machine_profiles: ['Bearing Stockist', 'Power Transmission', 'Pneumatics'],
    karma_score: 88,
    avg_response_mins: 5,
    contact_phone: '+91 94221 44510',
    address: 'Shop 7, MIDC Square, Hingna Road, Nagpur 440016',
    capabilities: ['Authorized SKF/FAG/Gates Counter', '24x7 Dispatch'],
    rollout_phase: 2,
  },
  {
    name: 'Shree Ganesh Engineering & Rewinders',
    type: 'WORKSHOP',
    cluster: 'Hingna MIDC',
    lat: 21.1289,
    lng: 78.9810,
    machine_profiles: ['Motor Rewinding', 'CNC Lathe', 'Shaft Machining'],
    karma_score: 81,
    avg_response_mins: 11,
    contact_phone: '+91 93731 55820',
    address: 'Plot W-19, Hingna MIDC, Nagpur 440016',
    capabilities: ['Emergency Shaft Turning', 'Bushing & Sleeve Boring', '3-Phase Motor Rewinding'],
    rollout_phase: 2,
  },
  {
    name: 'Mahalaxmi Hydraulic & Hose Works',
    type: 'WORKSHOP',
    cluster: 'Hingna MIDC',
    lat: 21.1235,
    lng: 79.0021,
    machine_profiles: ['Hydraulic Hose Crimping', 'Hydraulic Press', 'Valve Calibration'],
    karma_score: 84,
    avg_response_mins: 9,
    contact_phone: '+91 98902 77314',
    address: 'Plot K-3, Hingna MIDC, Nagpur 440016',
    capabilities: ['Hydraulic Hose Crimping', 'Solenoid Coil Replacement', 'Bypass Manifold Rigging'],
    rollout_phase: 2,
  },

  // MIHAN SEZ (Phase 3 Connected Network)
  {
    name: 'MIHAN Aero-Tech Components',
    type: 'FACTORY',
    cluster: 'MIHAN',
    lat: 21.0612,
    lng: 79.0385,
    machine_profiles: ['CNC Lathe', '5-Axis Mill', 'Automation Cell'],
    karma_score: 94,
    avg_response_mins: 7,
    contact_phone: '+91 98231 90311',
    address: 'Sector 4, MIHAN SEZ, Nagpur 441108',
    capabilities: ['Precision Aerospace Machining', 'Automated Tooling'],
    rollout_phase: 3,
  },
  {
    name: 'Sahyadri Pharma Bottling Pvt Ltd',
    type: 'FACTORY',
    cluster: 'MIHAN',
    lat: 21.0545,
    lng: 79.0462,
    machine_profiles: ['Packaging Line', 'Pharma Bottling', 'Conveyor Line'],
    karma_score: 79,
    avg_response_mins: 9,
    contact_phone: '+91 98500 33190',
    address: 'Sector 9, MIHAN SEZ, Nagpur 441108',
    capabilities: ['Sterile Filling Lines', 'Servo Indexing'],
    rollout_phase: 3,
  },
  {
    name: 'Vidarbha Industrial Controls & Sensors',
    type: 'DEALER',
    cluster: 'MIHAN',
    lat: 21.0678,
    lng: 79.0315,
    machine_profiles: ['Automation Sensors', 'PLC & Switchgear', 'Pneumatic Valves'],
    karma_score: 90,
    avg_response_mins: 6,
    contact_phone: '+91 94236 71022',
    address: 'MIHAN Commercial Hub, Unit 12, Nagpur 441108',
    capabilities: ['Omron/Sick/Festo Authorized Stockist', 'Express Runner Bike'],
    rollout_phase: 3,
  },
  {
    name: 'Apex Precision Machining & Fabrication',
    type: 'WORKSHOP',
    cluster: 'MIHAN',
    lat: 21.0518,
    lng: 79.0332,
    machine_profiles: ['Precision Machining', 'Bearing Housing Repair', 'TIG Welding'],
    karma_score: 77,
    avg_response_mins: 14,
    contact_phone: '+91 93709 64215',
    address: 'Plot M-11, MIHAN Industrial Area, Nagpur 441108',
    capabilities: ['Bearing Housing Metal Spray', 'Custom Bracket Fabrication', 'V-Pulley Grooving'],
    rollout_phase: 3,
  },

  // Butibori MIDC (Phase 3 Connected Network)
  {
    name: 'Butibori Spintex Mills Ltd',
    type: 'FACTORY',
    cluster: 'Butibori',
    lat: 20.9385,
    lng: 78.9964,
    machine_profiles: ['Textile Loom', 'Conveyor Line', 'Motor Drive'],
    karma_score: 85,
    avg_response_mins: 10,
    contact_phone: '+91 98229 41800',
    address: 'Plot B-104, Butibori MIDC, Nagpur 441122',
    capabilities: ['Air-Jet Looms', 'High-Speed Spindles'],
    rollout_phase: 3,
  },
  {
    name: 'Gondwana Heavy Forgings',
    type: 'FACTORY',
    cluster: 'Butibori',
    lat: 20.9268,
    lng: 79.0045,
    machine_profiles: ['Hydraulic Press', 'Forging Hammer', 'CNC Lathe'],
    karma_score: 73,
    avg_response_mins: 12,
    contact_phone: '+91 94228 52910',
    address: 'Plot D-27, Butibori MIDC, Nagpur 441122',
    capabilities: ['2000T Hydraulic Presses', 'Induction Furnaces'],
    rollout_phase: 3,
  },
  {
    name: 'Kaveri Fluid Power & Belting Co.',
    type: 'DEALER',
    cluster: 'Butibori',
    lat: 20.9452,
    lng: 78.9891,
    machine_profiles: ['Belts & Pulleys', 'Hydraulic Valves', 'Bearing Stockist'],
    karma_score: 87,
    avg_response_mins: 7,
    contact_phone: '+91 98233 19405',
    address: 'Plot P-5, Main Industrial Road, Butibori MIDC, Nagpur 441122',
    capabilities: ['Rexroth/Yuken Hydraulics', 'Fenner/Pix Belting'],
    rollout_phase: 3,
  },
  {
    name: 'Satpura Millwright & Winding Services',
    type: 'WORKSHOP',
    cluster: 'Butibori',
    lat: 20.9310,
    lng: 78.9845,
    machine_profiles: ['Motor Rewinding', 'Hydraulic Hose Crimping', 'Emergency Millwright'],
    karma_score: 80,
    avg_response_mins: 15,
    contact_phone: '+91 97640 28731',
    address: 'Plot S-12, Butibori MIDC, Nagpur 441122',
    capabilities: ['On-Site Belt Splicing', 'Hydraulic Hose Crimping', 'Emergency Motor Rewinding'],
    rollout_phase: 3,
  },
];

// Inventory mapped by organization name for clean seeding
const INVENTORY_ITEMS = [
  // --- EQ-6205-BRG (25x52x15mm Deep Groove Ball Bearing) ---
  {
    orgName: 'Central India Bearings & Mill Stores',
    part_number: '6205-2Z',
    part_name: 'SKF 6205-2Z Deep Groove Ball Bearing',
    category: 'Bearing',
    brand: 'SKF',
    specs: { bore_mm: 25, od_mm: 52, width_mm: 15, seal: '2Z Metal Shield' },
    equivalent_group: 'EQ-6205-BRG',
    quantity: 8,
    unit_price: 420,
  },
  {
    orgName: 'Nagpur Auto Ancillaries Ltd',
    part_number: '6205-2ZR',
    part_name: 'FAG 6205-2ZR Deep Groove Ball Bearing',
    category: 'Bearing',
    brand: 'FAG',
    specs: { bore_mm: 25, od_mm: 52, width_mm: 15, seal: '2ZR Metal Shield' },
    equivalent_group: 'EQ-6205-BRG',
    quantity: 5,
    unit_price: 405,
  },
  {
    orgName: 'MIHAN Aero-Tech Components',
    part_number: '6205ZZ',
    part_name: 'NTN 6205ZZ Precision Ball Bearing',
    category: 'Bearing',
    brand: 'NTN',
    specs: { bore_mm: 25, od_mm: 52, width_mm: 15, seal: 'ZZ Shielded' },
    equivalent_group: 'EQ-6205-BRG',
    quantity: 4,
    unit_price: 440,
  },
  {
    orgName: 'Butibori Spintex Mills Ltd',
    part_number: '6205-2Z',
    part_name: 'SKF 6205-2Z Deep Groove Ball Bearing',
    category: 'Bearing',
    brand: 'SKF',
    specs: { bore_mm: 25, od_mm: 52, width_mm: 15, seal: '2Z Metal Shield' },
    equivalent_group: 'EQ-6205-BRG',
    quantity: 6,
    unit_price: 420,
  },
  {
    orgName: 'Kaveri Fluid Power & Belting Co.',
    part_number: '6205-2RS',
    part_name: 'NBC 6205-2RS Sealed Ball Bearing',
    category: 'Bearing',
    brand: 'NBC',
    specs: { bore_mm: 25, od_mm: 52, width_mm: 15, seal: '2RS Rubber Seal' },
    equivalent_group: 'EQ-6205-BRG',
    quantity: 12,
    unit_price: 340,
  },

  // --- EQ-6308-BRG (40x90x23mm Heavy Duty Bearing) ---
  {
    orgName: 'Central India Bearings & Mill Stores',
    part_number: '6308-2RS1',
    part_name: 'SKF 6308-2RS1 Heavy Duty Ball Bearing',
    category: 'Bearing',
    brand: 'SKF',
    specs: { bore_mm: 40, od_mm: 90, width_mm: 23, seal: '2RS1 Contact Seal' },
    equivalent_group: 'EQ-6308-BRG',
    quantity: 3,
    unit_price: 1280,
  },
  {
    orgName: 'Deccan Agro Extrusions',
    part_number: '6308-2RSR',
    part_name: 'FAG 6308-2RSR Heavy Duty Ball Bearing',
    category: 'Bearing',
    brand: 'FAG',
    specs: { bore_mm: 40, od_mm: 90, width_mm: 23, seal: '2RSR Lip Seal' },
    equivalent_group: 'EQ-6308-BRG',
    quantity: 2,
    unit_price: 1210,
  },
  {
    orgName: 'Gondwana Heavy Forgings',
    part_number: '6308LLU',
    part_name: 'NTN 6308LLU Heavy Duty Bearing',
    category: 'Bearing',
    brand: 'NTN',
    specs: { bore_mm: 40, od_mm: 90, width_mm: 23, seal: 'LLU Synthetic Seal' },
    equivalent_group: 'EQ-6308-BRG',
    quantity: 4,
    unit_price: 1190,
  },

  // --- EQ-32210-BRG (Tapered Roller Bearing 50x90x24.75mm) ---
  {
    orgName: 'Vidarbha Precision Gears Pvt Ltd',
    part_number: '32210-J2/Q',
    part_name: 'SKF 32210 Tapered Roller Bearing',
    category: 'Bearing',
    brand: 'SKF',
    specs: { bore_mm: 50, od_mm: 90, width_mm: 24.75, type: 'Tapered Roller' },
    equivalent_group: 'EQ-32210-BRG',
    quantity: 3,
    unit_price: 1850,
  },
  {
    orgName: 'Nagpur Auto Ancillaries Ltd',
    part_number: '32210M',
    part_name: 'Timken 32210M Tapered Roller Bearing',
    category: 'Bearing',
    brand: 'Timken',
    specs: { bore_mm: 50, od_mm: 90, width_mm: 24.75, type: 'Tapered Roller' },
    equivalent_group: 'EQ-32210-BRG',
    quantity: 2,
    unit_price: 1920,
  },

  // --- EQ-24V-IND (M12 24VDC PNP Inductive Proximity Sensor) ---
  {
    orgName: 'Vidarbha Industrial Controls & Sensors',
    part_number: 'E2E-X5ME1',
    part_name: 'Omron E2E-X5ME1 24V Inductive Proximity Sensor',
    category: 'Sensor',
    brand: 'Omron',
    specs: { voltage: '12-24VDC', thread: 'M12', sensing_mm: 4, output: 'NPN/PNP NO' },
    equivalent_group: 'EQ-24V-IND',
    quantity: 7,
    unit_price: 1650,
  },
  {
    orgName: 'Nagpur Auto Ancillaries Ltd',
    part_number: 'IME12-04BPSZC0S',
    part_name: 'Sick IME12-04BPSZC0S 24V Inductive Sensor',
    category: 'Sensor',
    brand: 'Sick',
    specs: { voltage: '10-30VDC', thread: 'M12', sensing_mm: 4, output: 'PNP NO' },
    equivalent_group: 'EQ-24V-IND',
    quantity: 3,
    unit_price: 1720,
  },
  {
    orgName: 'Orange City Packaging Systems',
    part_number: 'NBB4-12GM50-E2',
    part_name: 'Pepperl+Fuchs 24V M12 Inductive Sensor',
    category: 'Sensor',
    brand: 'Pepperl+Fuchs',
    specs: { voltage: '10-30VDC', thread: 'M12', sensing_mm: 4, output: 'PNP NO' },
    equivalent_group: 'EQ-24V-IND',
    quantity: 4,
    unit_price: 1590,
  },
  {
    orgName: 'Sahyadri Pharma Bottling Pvt Ltd',
    part_number: 'XS612B1PAL2',
    part_name: 'Schneider Telemecanique 24V Inductive Sensor',
    category: 'Sensor',
    brand: 'Schneider',
    specs: { voltage: '12-48VDC', thread: 'M12', sensing_mm: 4, output: 'PNP NO' },
    equivalent_group: 'EQ-24V-IND',
    quantity: 2,
    unit_price: 1680,
  },

  // --- EQ-24V-PHOTO (Photoelectric Diffuse Sensor 24VDC) ---
  {
    orgName: 'Vidarbha Industrial Controls & Sensors',
    part_number: 'E3Z-D61',
    part_name: 'Omron E3Z-D61 24V Photoelectric Sensor',
    category: 'Sensor',
    brand: 'Omron',
    specs: { voltage: '12-24VDC', range_mm: 100, type: 'Diffuse Reflective' },
    equivalent_group: 'EQ-24V-PHOTO',
    quantity: 5,
    unit_price: 2350,
  },
  {
    orgName: 'Orange City Packaging Systems',
    part_number: 'QS18VP6DQ8',
    part_name: 'Banner QS18 24V Photoelectric Sensor',
    category: 'Sensor',
    brand: 'Banner',
    specs: { voltage: '10-30VDC', range_mm: 120, type: 'Diffuse Reflective' },
    equivalent_group: 'EQ-24V-PHOTO',
    quantity: 3,
    unit_price: 2490,
  },
  {
    orgName: 'Sahyadri Pharma Bottling Pvt Ltd',
    part_number: 'WTB4-3P2161',
    part_name: 'Sick WTB4 24V Photoelectric Sensor',
    category: 'Sensor',
    brand: 'Sick',
    specs: { voltage: '10-30VDC', range_mm: 100, type: 'Background Suppression' },
    equivalent_group: 'EQ-24V-PHOTO',
    quantity: 2,
    unit_price: 2600,
  },

  // --- EQ-B52-BELT (Classical V-Belt B52 / 17x1321mm Li) ---
  {
    orgName: 'Deccan Agro Extrusions',
    part_number: 'B52',
    part_name: 'Fenner Classical V-Belt B52',
    category: 'Belt',
    brand: 'Fenner',
    specs: { section: 'B', top_width_mm: 17, inside_length_in: 52, length_mm: 1321 },
    equivalent_group: 'EQ-B52-BELT',
    quantity: 2,
    unit_price: 380,
  },
  {
    orgName: 'Central India Bearings & Mill Stores',
    part_number: 'B52-HP2',
    part_name: 'Gates Hi-Power II B52 V-Belt',
    category: 'Belt',
    brand: 'Gates',
    specs: { section: 'B', top_width_mm: 17, inside_length_in: 52, length_mm: 1321 },
    equivalent_group: 'EQ-B52-BELT',
    quantity: 9,
    unit_price: 410,
  },
  {
    orgName: 'Kaveri Fluid Power & Belting Co.',
    part_number: 'B52',
    part_name: 'Fenner Classical V-Belt B52',
    category: 'Belt',
    brand: 'Fenner',
    specs: { section: 'B', top_width_mm: 17, inside_length_in: 52, length_mm: 1321 },
    equivalent_group: 'EQ-B52-BELT',
    quantity: 14,
    unit_price: 375,
  },
  {
    orgName: 'Butibori Spintex Mills Ltd',
    part_number: 'B52-XSET',
    part_name: 'Pix X-Set B52 Industrial V-Belt',
    category: 'Belt',
    brand: 'Pix',
    specs: { section: 'B', top_width_mm: 17, inside_length_in: 52, length_mm: 1321 },
    equivalent_group: 'EQ-B52-BELT',
    quantity: 6,
    unit_price: 350,
  },
  {
    orgName: 'Sahyadri Pharma Bottling Pvt Ltd',
    part_number: '17x1320Li',
    part_name: 'ContiTech Conti-V B52 V-Belt',
    category: 'Belt',
    brand: 'ContiTech',
    specs: { section: 'B', top_width_mm: 17, inside_length_in: 52, length_mm: 1320 },
    equivalent_group: 'EQ-B52-BELT',
    quantity: 3,
    unit_price: 430,
  },

  // --- EQ-SPA1600-BELT (Narrow Wedge Belt SPA 1600) ---
  {
    orgName: 'Central India Bearings & Mill Stores',
    part_number: 'SPA1600',
    part_name: 'Fenner Wedge V-Belt SPA 1600',
    category: 'Belt',
    brand: 'Fenner',
    specs: { section: 'SPA', top_width_mm: 13, pitch_length_mm: 1600 },
    equivalent_group: 'EQ-SPA1600-BELT',
    quantity: 5,
    unit_price: 540,
  },
  {
    orgName: 'Butibori Spintex Mills Ltd',
    part_number: 'SPA1600-OP',
    part_name: 'Optibelt SK SPA 1600 Wedge Belt',
    category: 'Belt',
    brand: 'Optibelt',
    specs: { section: 'SPA', top_width_mm: 13, pitch_length_mm: 1600 },
    equivalent_group: 'EQ-SPA1600-BELT',
    quantity: 4,
    unit_price: 590,
  },

  // --- EQ-4WE6-VALVE (CETOP 3 / NG6 24VDC Hydraulic Directional Valve) ---
  {
    orgName: 'Kaveri Fluid Power & Belting Co.',
    part_number: '4WE6D6X/EG24N9K4',
    part_name: 'Bosch Rexroth 4WE6 24V Solenoid Valve',
    category: 'Valve',
    brand: 'Rexroth',
    specs: { size: 'NG6 / CETOP 3', voltage: '24VDC', max_bar: 350, flow_lpm: 60 },
    equivalent_group: 'EQ-4WE6-VALVE',
    quantity: 3,
    unit_price: 7800,
  },
  {
    orgName: 'Nagpur Auto Ancillaries Ltd',
    part_number: 'DSG-01-3C2-D24',
    part_name: 'Yuken DSG-01 24V Hydraulic Solenoid Valve',
    category: 'Valve',
    brand: 'Yuken',
    specs: { size: 'NG6 / CETOP 3', voltage: '24VDC', max_bar: 315, flow_lpm: 63 },
    equivalent_group: 'EQ-4WE6-VALVE',
    quantity: 2,
    unit_price: 6950,
  },
  {
    orgName: 'Gondwana Heavy Forgings',
    part_number: 'DG4V-3-2A-M-U-H7-60',
    part_name: 'Vickers DG4V-3 24V Directional Valve',
    category: 'Valve',
    brand: 'Vickers',
    specs: { size: 'NG6 / CETOP 3', voltage: '24VDC', max_bar: 350, flow_lpm: 60 },
    equivalent_group: 'EQ-4WE6-VALVE',
    quantity: 2,
    unit_price: 7400,
  },

  // --- EQ-SY5120-VALVE (5/2 Pneumatic Solenoid Valve 24VDC) ---
  {
    orgName: 'Vidarbha Industrial Controls & Sensors',
    part_number: 'SY5120-5DZ-01',
    part_name: 'SMC SY5120 5/2 Pneumatic Solenoid Valve',
    category: 'Valve',
    brand: 'SMC',
    specs: { ports: '1/8 BSP', voltage: '24VDC', function: '5/2 Single Solenoid' },
    equivalent_group: 'EQ-SY5120-VALVE',
    quantity: 6,
    unit_price: 3150,
  },
  {
    orgName: 'MIHAN Aero-Tech Components',
    part_number: 'VUVG-L10-M52-RT-M5',
    part_name: 'Festo VUVG 5/2 Pneumatic Solenoid Valve',
    category: 'Valve',
    brand: 'Festo',
    specs: { ports: 'M5 / 1/8', voltage: '24VDC', function: '5/2 Single Solenoid' },
    equivalent_group: 'EQ-SY5120-VALVE',
    quantity: 3,
    unit_price: 3450,
  },
  {
    orgName: 'Orange City Packaging Systems',
    part_number: '4V210-08-24V',
    part_name: 'Airtac 4V210-08 24V Pneumatic Valve',
    category: 'Valve',
    brand: 'Airtac',
    specs: { ports: '1/4 BSP', voltage: '24VDC', function: '5/2 Single Solenoid' },
    equivalent_group: 'EQ-SY5120-VALVE',
    quantity: 5,
    unit_price: 1450,
  },
  {
    orgName: 'Central India Bearings & Mill Stores',
    part_number: '22212-E',
    part_name: 'SKF 22212 E Spherical Roller Bearing',
    category: 'Bearing',
    brand: 'SKF',
    specs: { bore_mm: 60, od_mm: 110, width_mm: 28, type: 'Spherical Roller' },
    equivalent_group: 'EQ-22212-BRG',
    quantity: 2,
    unit_price: 4650,
  },
  {
    orgName: 'Gondwana Heavy Forgings',
    part_number: '22212-E1-XL',
    part_name: 'FAG 22212-E1-XL Spherical Roller Bearing',
    category: 'Bearing',
    brand: 'FAG',
    specs: { bore_mm: 60, od_mm: 110, width_mm: 28, type: 'Spherical Roller' },
    equivalent_group: 'EQ-22212-BRG',
    quantity: 2,
    unit_price: 4520,
  },
];

export function seedDatabase({ force = false } = {}) {
  initializeSchema();

  const existingOrgs = db.prepare('SELECT COUNT(*) as count FROM organizations').get();
  if (existingOrgs.count > 0 && !force) {
    return { seeded: false, organizations: existingOrgs.count };
  }

  const runSeed = db.transaction(() => {
    if (force) {
      db.prepare('DELETE FROM dark_stock_pings').run();
      db.prepare('DELETE FROM part_locks_and_rgp').run();
      db.prepare('DELETE FROM sos_requests').run();
      db.prepare('DELETE FROM inventory').run();
      db.prepare('DELETE FROM organizations').run();
    }

    const insertOrg = db.prepare(`
      INSERT INTO organizations (
        name, type, cluster, lat, lng, machine_profiles,
        karma_score, avg_response_mins, contact_phone, address, capabilities, rollout_phase
      ) VALUES (
        @name, @type, @cluster, @lat, @lng, @machine_profiles,
        @karma_score, @avg_response_mins, @contact_phone, @address, @capabilities, @rollout_phase
      )
    `);

    const orgIdByName = new Map();
    for (const org of ORGANIZATIONS) {
      const info = insertOrg.run({
        ...org,
        machine_profiles: JSON.stringify(org.machine_profiles),
        capabilities: JSON.stringify(org.capabilities),
      });
      orgIdByName.set(org.name, info.lastInsertRowid);
    }

    const insertInv = db.prepare(`
      INSERT INTO inventory (
        org_id, part_number, part_name, category, brand, specs, equivalent_group, quantity, unit_price
      ) VALUES (
        @org_id, @part_number, @part_name, @category, @brand, @specs, @equivalent_group, @quantity, @unit_price
      )
    `);

    for (const item of INVENTORY_ITEMS) {
      const orgId = orgIdByName.get(item.orgName);
      if (!orgId) continue;
      insertInv.run({
        org_id: orgId,
        part_number: item.part_number,
        part_name: item.part_name,
        category: item.category,
        brand: item.brand,
        specs: JSON.stringify(item.specs),
        equivalent_group: item.equivalent_group,
        quantity: item.quantity,
        unit_price: item.unit_price,
      });
    }

    // Seed one historical fulfilled SOS & one active RGP gate pass so Gate Pass Tracker isn't empty on first load
    const requesterId = orgIdByName.get('Vidarbha Precision Gears Pvt Ltd');
    const providerId = orgIdByName.get('Nagpur Auto Ancillaries Ltd');
    const sampleInv = db
      .prepare('SELECT id, part_name, unit_price FROM inventory WHERE org_id = ? LIMIT 1')
      .get(providerId);

    if (requesterId && providerId && sampleInv) {
      const now = new Date();
      const createdIso = new Date(now.getTime() - 12 * 60000).toISOString();
      const expiresIso = new Date(now.getTime() + 33 * 60000).toISOString();

      const sosInfo = db
        .prepare(
          `INSERT INTO sos_requests (requester_org_id, part_query, category, specs, radius_km, urgency, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          requesterId,
          'SKF 6205 Bearing (Line 2 Spindle)',
          'Bearing',
          JSON.stringify({ bore_mm: 25, od_mm: 52, width_mm: 15 }),
          15,
          'CRITICAL',
          'LOCKED',
          createdIso
        );

      db.prepare(
        `INSERT INTO part_locks_and_rgp (
          sos_id, provider_org_id, inventory_id, mode, gate_pass_code, expires_at, replenishment_status, status, part_label, unit_price, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        sosInfo.lastInsertRowid,
        providerId,
        sampleInv.id,
        'BORROW_RGP',
        'RGP-MIDC-4921',
        expiresIso,
        'AUTO_ORDERED_48H',
        'ACTIVE',
        sampleInv.part_name,
        sampleInv.unit_price,
        createdIso
      );
    }

    return {
      seeded: true,
      organizations: ORGANIZATIONS.length,
      inventory: INVENTORY_ITEMS.length,
    };
  });

  return runSeed();
}

// Allow running directly via `node src/seed.js`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const force = process.argv.includes('--force');
  const result = seedDatabase({ force });
  console.log('SparePulse seed result:', result);
}

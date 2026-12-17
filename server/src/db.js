import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'sparepulse.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('FACTORY', 'DEALER', 'WORKSHOP')),
      cluster TEXT NOT NULL CHECK(cluster IN ('Hingna MIDC', 'MIHAN', 'Butibori')),
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      machine_profiles TEXT NOT NULL DEFAULT '[]',
      karma_score INTEGER NOT NULL DEFAULT 50,
      avg_response_mins INTEGER NOT NULL DEFAULT 10,
      contact_phone TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      capabilities TEXT NOT NULL DEFAULT '[]',
      rollout_phase INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      part_number TEXT NOT NULL,
      part_name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('Bearing', 'Sensor', 'Belt', 'Valve')),
      brand TEXT NOT NULL,
      specs TEXT NOT NULL DEFAULT '{}',
      equivalent_group TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      unit_price REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sos_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requester_org_id INTEGER NOT NULL REFERENCES organizations(id),
      part_query TEXT NOT NULL,
      category TEXT NOT NULL,
      specs TEXT NOT NULL DEFAULT '{}',
      radius_km REAL NOT NULL DEFAULT 15,
      urgency TEXT NOT NULL CHECK(urgency IN ('CRITICAL', 'HIGH')) DEFAULT 'CRITICAL',
      status TEXT NOT NULL CHECK(status IN ('OPEN', 'LOCKED', 'FULFILLED')) DEFAULT 'OPEN',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS part_locks_and_rgp (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sos_id INTEGER NOT NULL REFERENCES sos_requests(id) ON DELETE CASCADE,
      provider_org_id INTEGER NOT NULL REFERENCES organizations(id),
      inventory_id INTEGER REFERENCES inventory(id) ON DELETE SET NULL,
      mode TEXT NOT NULL CHECK(mode IN ('BUY', 'BORROW_RGP')),
      gate_pass_code TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      replenishment_status TEXT NOT NULL CHECK(replenishment_status IN ('NONE', 'AUTO_ORDERED_48H')) DEFAULT 'NONE',
      status TEXT NOT NULL CHECK(status IN ('ACTIVE', 'PICKED_UP', 'EXPIRED')) DEFAULT 'ACTIVE',
      part_label TEXT NOT NULL DEFAULT '',
      unit_price REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dark_stock_pings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sos_id INTEGER NOT NULL REFERENCES sos_requests(id) ON DELETE CASCADE,
      target_org_id INTEGER NOT NULL REFERENCES organizations(id),
      status TEXT NOT NULL CHECK(status IN ('PENDING', 'CONFIRMED_AVAILABLE', 'NO_STOCK')) DEFAULT 'PENDING',
      confirmed_inventory_id INTEGER REFERENCES inventory(id) ON DELETE SET NULL,
      confirmed_part_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);
}

export default db;

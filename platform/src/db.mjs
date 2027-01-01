import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const SCHEMA_PATH = join(__dirname, '..', 'db', 'schema.sql');

// Idempotent auto-migrate statements for tables that may be missing in older DB files.
const AUTO_MIGRATE = [
  `CREATE TABLE IF NOT EXISTS employer_shortlists (
    id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), employer_id TEXT, user_id TEXT NOT NULL REFERENCES users(id),
    stage TEXT NOT NULL DEFAULT 'shortlisted' CHECK (stage IN ('shortlisted','interview','offer','rejected')),
    note TEXT, created_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT,
    UNIQUE(org_id, user_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_shortlists_org ON employer_shortlists(org_id, stage)`,
  `CREATE TABLE IF NOT EXISTS hiring_outcomes (
    id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), user_id TEXT NOT NULL REFERENCES users(id),
    shortlist_id TEXT REFERENCES employer_shortlists(id), outcome_type TEXT NOT NULL CHECK (outcome_type IN ('offer','placement','internship','rejected','withdrawn','other')),
    role_title TEXT, employer_name TEXT, salary_minor INTEGER, currency TEXT DEFAULT 'INR', notes TEXT,
    reported_by TEXT NOT NULL REFERENCES users(id), reported_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_hiring_outcomes_org ON hiring_outcomes(org_id)`,
  `INSERT OR IGNORE INTO schema_migrations(version) VALUES ('002_employer_shortlists_outcomes')`,
];

export function runAutoMigrations(db) {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime(\'now\')))');
  for (const stmt of AUTO_MIGRATE) db.exec(stmt + ';');
  return true;
}

export function openDb(path = ':memory:') {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  const schema = readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schema);
  runAutoMigrations(db);
  return db;
}

export const id = () => randomUUID();
export const now = () => new Date().toISOString();

export function audit(db, { actorId = null, actorRole = null, action, entityType = null, entityId = null, orgId = null, metadata = null, ip = null }) {
  const aid = id();
  db.prepare(`INSERT INTO audit_events (id, actor_id, actor_role, action, entity_type, entity_id, org_id, metadata_json, ip, created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?)`).run(aid, actorId, actorRole, action, entityType, entityId, orgId, metadata ? JSON.stringify(metadata) : null, ip, now());
  return aid;
}

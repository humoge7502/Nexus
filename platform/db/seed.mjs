import { openDb, id, now } from '../src/db.mjs';
import { registerUser } from '../src/auth.mjs';
import { normalisedHash } from '../src/graph.mjs';

export function seedDemo(db) {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to seed demo data in production unless ALLOW_DEMO_SEED=true');
  }
  const existing = db.prepare("SELECT id FROM organisations WHERE is_demo=1 LIMIT 1").get();
  if (existing) return { seeded: false, reason: 'already_seeded' };
  return seedDemoRows(db);
}

export function seedDemoRows(db) {
  const instId = id(), empId = id();
  db.prepare('INSERT INTO organisations (id, org_type, name, is_demo, verification_state, created_at) VALUES (?,?,?,?,?,?)').run(instId, 'institution', '[DEMO] Demo Institute of Technology', 1, 'verified', now());
  db.prepare('INSERT INTO organisations (id, org_type, name, is_demo, verification_state, created_at) VALUES (?,?,?,?,?,?)').run(empId, 'employer', '[DEMO] Demo Tech Corp', 1, 'verified', now());
  db.prepare('INSERT INTO employers (id, org_id, industry, verification_state, created_at) VALUES (?,?,?,?,?)').run(id(), empId, 'Technology', 'verified', now());

  const roles = ['platform_owner','institution_admin','faculty','student'];
  for (const role of roles) {
    const email = `demo_${role}@example.test`;
    if (!db.prepare('SELECT id FROM users WHERE email=?').get(email)) {
      registerUser(db, { email, password: 'DemoPass123!', fullName: `[DEMO] ${role}`, role, orgId: role.startsWith('institution') || role === 'faculty' ? instId : null, isDemo: 1 });
    }
  }
  for (const sk of ['JavaScript', 'Python', 'SQL', 'Communication']) {
    db.prepare('INSERT OR IGNORE INTO skills (id, name, normalised_name, category, created_at) VALUES (?,?,?,?,?)').run(id(), `[DEMO] ${sk}`, `demo ${sk.toLowerCase()}`, 'technical', now());
  }
  for (const r of roles) {
    db.prepare('INSERT OR IGNORE INTO roles (name, description) VALUES (?,?)').run(r, `[DEMO] seeded role ${r}`);
  }
  const students = [];
  for (let i = 1; i <= 5; i++) {
    const email = `demo_student${i}@example.test`;
    const existingU = db.prepare('SELECT id FROM users WHERE email=?').get(email);
    if (existingU) { students.push(existingU.id); continue; }
    const u = registerUser(db, { email, password: 'DemoPass123!', fullName: `[DEMO] Student ${i}`, role: 'student', orgId: instId, isDemo: 1 });
    students.push(u.id);
    db.prepare('INSERT INTO evidence (id, user_id, title, evidence_type, provenance, visibility, verification_state, confidence, version, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(id(), u.id, `[DEMO] Project ${i}`, 'project', 'demo_seed', 'private', 'self_reported', 0.2, 1, now(), now());
  }
  db.prepare('INSERT INTO opportunities (id, title, org_id, opportunity_type, description, location, source_url, source_name, verification_state, duplicate_hash, is_demo, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id(), '[DEMO] Software Engineering Internship', empId, 'internship', 'Sample opportunity for demo only', 'Remote', 'https://demo.example.test/jobs/1', 'Demo Employer', 'verified', normalisedHash('demo software engineering internship'), 1, now());
  return { seeded: true, instId, empId, students };
}

if (process.argv[1] && process.argv[1].endsWith('seed.mjs')) {
  const db = openDb(process.env.DB_PATH || ':memory:');
  console.log(JSON.stringify(seedDemo(db)));
}

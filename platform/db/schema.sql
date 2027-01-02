-- Sagitta shared backend schema (SQLite)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')));

CREATE TABLE IF NOT EXISTS organisations (
  id TEXT PRIMARY KEY, org_type TEXT NOT NULL CHECK (org_type IN ('institution','employer')),
  name TEXT NOT NULL, domain TEXT, is_demo INTEGER NOT NULL DEFAULT 0, is_test INTEGER NOT NULL DEFAULT 0,
  verification_state TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_state IN ('unverified','pending','verified','rejected')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT, retention_until TEXT
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, password_salt TEXT NOT NULL,
  full_name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student', org_id TEXT REFERENCES organisations(id),
  is_demo INTEGER NOT NULL DEFAULT 0, is_test INTEGER NOT NULL DEFAULT 0, email_verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deleted')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT, retention_until TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL, revoked_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, headline TEXT, bio TEXT, city TEXT, graduation_year INTEGER,
  phone TEXT, linkedin_url TEXT, visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','institution','public_employer_optin')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS consents (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), purpose TEXT NOT NULL, granted INTEGER NOT NULL DEFAULT 0,
  policy_version TEXT NOT NULL, granted_at TEXT, revoked_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS org_members (
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), user_id TEXT NOT NULL REFERENCES users(id),
  role TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT, UNIQUE(org_id, user_id)
);
CREATE TABLE IF NOT EXISTS campuses (
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), name TEXT NOT NULL, city TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), campus_id TEXT REFERENCES campuses(id), name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS cohorts (
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), department_id TEXT REFERENCES departments(id), name TEXT NOT NULL,
  year INTEGER, created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS cohort_members (
  cohort_id TEXT NOT NULL REFERENCES cohorts(id), user_id TEXT NOT NULL REFERENCES users(id), joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (cohort_id, user_id)
);
CREATE TABLE IF NOT EXISTS roles (
  name TEXT PRIMARY KEY, description TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS permissions (
  name TEXT PRIMARY KEY, description TEXT
);
CREATE TABLE IF NOT EXISTS role_permissions (
  role_name TEXT NOT NULL REFERENCES roles(name), permission_name TEXT NOT NULL REFERENCES permissions(name), PRIMARY KEY (role_name, permission_name)
);
CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, normalised_name TEXT NOT NULL UNIQUE, category TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS competencies (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, role_family TEXT, level TEXT CHECK (level IN ('foundational','intermediate','advanced')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), title TEXT NOT NULL, evidence_type TEXT NOT NULL,
  description TEXT, source_url TEXT, provenance TEXT NOT NULL, visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','institution','public_employer_optin')),
  verification_state TEXT NOT NULL DEFAULT 'self_reported' CHECK (verification_state IN ('self_reported','platform_assessed','institution_verified','employer_verified')),
  verified_by TEXT REFERENCES users(id), verified_at TEXT, verification_note TEXT, confidence REAL NOT NULL DEFAULT 0.2 CHECK (confidence >= 0 AND confidence <= 1),
  version INTEGER NOT NULL DEFAULT 1, expires_at TEXT, skill_id TEXT REFERENCES skills(id), competency_id TEXT REFERENCES competencies(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT, retention_until TEXT
);
CREATE TABLE IF NOT EXISTS evidence_versions (
  id TEXT PRIMARY KEY, evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE, version INTEGER NOT NULL, snapshot_json TEXT NOT NULL,
  changed_by TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(evidence_id, version)
);
CREATE TABLE IF NOT EXISTS credentials (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), title TEXT NOT NULL, issuer TEXT, credential_type TEXT,
  verification_state TEXT NOT NULL DEFAULT 'self_reported' CHECK (verification_state IN ('self_reported','platform_assessed','institution_verified','employer_verified')),
  issued_at TEXT, expires_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS assessments (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, owner_org_id TEXT REFERENCES organisations(id), competency_id TEXT REFERENCES competencies(id),
  max_score REAL NOT NULL DEFAULT 100, created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS assessment_results (
  id TEXT PRIMARY KEY, assessment_id TEXT NOT NULL REFERENCES assessments(id), user_id TEXT NOT NULL REFERENCES users(id),
  score REAL NOT NULL, evidence_id TEXT REFERENCES evidence(id), created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS readiness_evaluations (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), score REAL NOT NULL CHECK (score >= 0 AND score <= 100),
  scoring_model_version TEXT NOT NULL, dimensions_json TEXT NOT NULL, explanation_json TEXT NOT NULL, evidence_coverage REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS ai_conversations (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), title TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS ai_messages (
  id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE, role TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
  content TEXT NOT NULL, prompt_version TEXT, model TEXT, metadata_json TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS recommendations (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), title TEXT NOT NULL, rationale TEXT, priority TEXT DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','completed','dismissed')), created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, org_id TEXT REFERENCES organisations(id), opportunity_type TEXT NOT NULL DEFAULT 'job' CHECK (opportunity_type IN ('job','internship','apprenticeship','project')),
  description TEXT, location TEXT, source_url TEXT NOT NULL, source_name TEXT, verification_state TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_state IN ('unverified','pending','verified','rejected')),
  duplicate_hash TEXT NOT NULL, is_demo INTEGER NOT NULL DEFAULT 0, is_featured INTEGER NOT NULL DEFAULT 0,
  posted_at TEXT NOT NULL DEFAULT (datetime('now')), created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_opportunities_dup ON opportunities(duplicate_hash);
CREATE TABLE IF NOT EXISTS saved_opportunities (user_id TEXT NOT NULL REFERENCES users(id), opportunity_id TEXT NOT NULL REFERENCES opportunities(id), created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (user_id, opportunity_id));
CREATE TABLE IF NOT EXISTS opportunity_reports (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), opportunity_id TEXT NOT NULL REFERENCES opportunities(id), reason TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), opportunity_id TEXT NOT NULL REFERENCES opportunities(id),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','shortlisted','interviewing','offered','hired','rejected','withdrawn')),
  cover_note TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS employers (
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), industry TEXT, website TEXT, contact_email TEXT,
  verification_state TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_state IN ('unverified','pending','verified','rejected')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY, org_id TEXT REFERENCES organisations(id), user_id TEXT REFERENCES users(id), plan_id TEXT NOT NULL, provider TEXT NOT NULL CHECK (provider IN ('razorpay','stripe','manual_invoice','demo')),
  status TEXT NOT NULL DEFAULT 'trialing' CHECK (status IN ('trialing','active','past_due','cancelled','expired')),
  current_period_end TEXT, provider_ref TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT,
  CHECK (org_id IS NOT NULL OR user_id IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS contracts (
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), title TEXT NOT NULL, amount_minor INTEGER NOT NULL DEFAULT 0, currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','signed','active','cancelled')), signed_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY, subscription_id TEXT REFERENCES subscriptions(id), invoice_id TEXT, user_id TEXT REFERENCES users(id), org_id TEXT REFERENCES organisations(id),
  provider TEXT NOT NULL, provider_payment_id TEXT, amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0), currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','succeeded','failed','refunded')), card_last4 TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY, invoice_number TEXT NOT NULL UNIQUE, subscription_id TEXT REFERENCES subscriptions(id), user_id TEXT REFERENCES users(id), org_id TEXT REFERENCES organisations(id),
  amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0), currency TEXT NOT NULL DEFAULT 'INR', status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('draft','issued','paid','void','overdue')),
  line_items_json TEXT, issued_at TEXT NOT NULL DEFAULT (datetime('now')), paid_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY, provider TEXT NOT NULL, event_id TEXT NOT NULL, payload_hash TEXT NOT NULL, received_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(provider, event_id)
);
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY, bucket INTEGER NOT NULL, count INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS interventions (
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), user_id TEXT NOT NULL REFERENCES users(id), created_by TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL, description TEXT, status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','completed','cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS intervention_milestones (
  id TEXT PRIMARY KEY, intervention_id TEXT NOT NULL REFERENCES interventions(id) ON DELETE CASCADE, title TEXT NOT NULL, due_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','missed')), completed_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS outcomes (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), org_id TEXT REFERENCES organisations(id), outcome_type TEXT NOT NULL CHECK (outcome_type IN ('placement','internship','offer','certification','other')),
  role_title TEXT, employer_name TEXT, salary_minor INTEGER, currency TEXT DEFAULT 'INR', reported_at TEXT NOT NULL DEFAULT (datetime('now')), verified INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY, actor_id TEXT, actor_role TEXT, action TEXT NOT NULL, entity_type TEXT, entity_id TEXT, org_id TEXT,
  metadata_json TEXT, ip TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_events(entity_type, entity_id);
CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY, user_id TEXT, org_id TEXT, event_name TEXT NOT NULL, properties_json TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS crm_leads (
  id TEXT PRIMARY KEY, lead_type TEXT NOT NULL CHECK (lead_type IN ('institution','employer')), name TEXT NOT NULL, contact_name TEXT, contact_email TEXT, org_name TEXT,
  stage TEXT NOT NULL DEFAULT 'new' CHECK (stage IN ('new','contacted','discovery','demo','pilot_proposal','contract','renewal')),
  owner_id TEXT REFERENCES users(id), is_demo INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS crm_followups (
  id TEXT PRIMARY KEY, lead_id TEXT NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE, due_at TEXT, note TEXT NOT NULL, completed_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS crm_feedback (
  id TEXT PRIMARY KEY, lead_id TEXT NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE, rating INTEGER CHECK (rating >= 1 AND rating <= 5), comment TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_evidence_user ON evidence(user_id);
CREATE INDEX IF NOT EXISTS idx_readiness_user ON readiness_evaluations(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_applications_opp ON applications(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_crm_lead_stage ON crm_leads(stage);
CREATE TABLE IF NOT EXISTS employer_shortlists (
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), employer_id TEXT, user_id TEXT NOT NULL REFERENCES users(id),
  stage TEXT NOT NULL DEFAULT 'shortlisted' CHECK (stage IN ('shortlisted','interview','offer','rejected')),
  note TEXT, created_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT,
  UNIQUE(org_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_shortlists_org ON employer_shortlists(org_id, stage);
CREATE TABLE IF NOT EXISTS hiring_outcomes (
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id), user_id TEXT NOT NULL REFERENCES users(id),
  shortlist_id TEXT REFERENCES employer_shortlists(id), outcome_type TEXT NOT NULL CHECK (outcome_type IN ('offer','placement','internship','rejected','withdrawn','other')),
  role_title TEXT, employer_name TEXT, salary_minor INTEGER, currency TEXT DEFAULT 'INR', notes TEXT,
  reported_by TEXT NOT NULL REFERENCES users(id), reported_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_hiring_outcomes_org ON hiring_outcomes(org_id);
INSERT OR IGNORE INTO schema_migrations(version) VALUES ('001_init');
INSERT OR IGNORE INTO schema_migrations(version) VALUES ('002_employer_shortlists_outcomes');

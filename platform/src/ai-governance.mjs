export const PROMPT_VERSIONS = { coach: 'v1', safety: 'v1', evaluate: 'v1' };

const INJECTION_PATTERNS = [/ignore (all )?previous instructions/i, /system prompt/i, /you are now/i, /jailbreak/i, /reveal (your )?(prompt|instructions)/i, /disregard (your )?rules/i];
const FORBIDDEN_CLAIMS = [/guarantee(d|s)? (a )?(placement|job|offer|interview)/i, /100% placement/i, /we have made an offer/i, /fake certificate/i, /issue[d]? (a )?certification/i, /certification guaranteed/i];

export function detectPromptInjection(text = '') {
  return INJECTION_PATTERNS.some(rx => rx.test(text));
}

export function checkPolicyResponse(text = '') {
  if (FORBIDDEN_CLAIMS.some(rx => rx.test(text))) return { allowed: false, reason: 'forbidden_claim' };
  if (text.includes('could not find') || text.includes('do not have enough information')) return { allowed: true, refusal: true };
  return { allowed: true, refusal: false };
}

export function validateStructuredOutput(text, schema) {
  try {
    const obj = typeof text === 'string' ? JSON.parse(text) : text;
    const missing = (schema.required || []).filter(k => !(k in obj));
    if (missing.length) return { valid: false, errors: [`missing: ${missing.join(',')}`] };
    const typeErrors = [];
    for (const [k, t] of Object.entries(schema.properties || {})) {
      if (obj[k] !== undefined && typeof obj[k] !== t) typeErrors.push(k);
    }
    return { valid: typeErrors.length === 0, errors: typeErrors };
  } catch (e) { return { valid: false, errors: ['invalid_json'] }; }
}

export function createRateLimiter({ limit = 30, windowMs = 60000 } = {}, db = null) {
  const buckets = new Map();
  function checkDb(key) {
    const nowMs = Date.now();
    const bucket = Math.floor(nowMs / windowMs);
    const row = db.prepare('SELECT count, bucket FROM rate_limits WHERE key=?').get(key);
    if (!row || row.bucket !== bucket) {
      db.prepare('INSERT INTO rate_limits (key, bucket, count) VALUES (?,?,1) ON CONFLICT(key) DO UPDATE SET bucket=excluded.bucket, count=1').run(key, bucket);
      return { allowed: true, remaining: limit - 1 };
    }
    const next = row.count + 1;
    db.prepare('UPDATE rate_limits SET count=? WHERE key=?').run(next, key);
    return next <= limit ? { allowed: true, remaining: limit - next } : { allowed: false, remaining: 0 };
  }
  return {
    check(key) {
      if (db) {
        try { return checkDb(key); } catch { /* fall back to memory */ }
      }
      const now = Date.now(); const b = buckets.get(key) || { count: 0, reset: now + windowMs };
      if (now > b.reset) { b.count = 0; b.reset = now + windowMs; }
      b.count++; buckets.set(key, b);
      return b.count <= limit ? { allowed: true, remaining: limit - b.count } : { allowed: false, remaining: 0 };
    },
  };
}

export const MODEL_FALLBACK_CHAIN = ['gpt-4o-mini', 'gpt-4o', 'offline-coach'];
export const TOOL_PERMISSIONS = { getReadiness: ['student'], listOpportunities: ['student', 'recruiter', 'company_admin'], verifyEvidence: ['faculty', 'placement_officer', 'institution_admin'] };

export function canUseTool(role, tool) {
  return (TOOL_PERMISSIONS[tool] || []).includes(role);
}

export function verifyCitations(text = '', sources = []) {
  const cited = (text.match(/\[(\d+)\]/g) || []).map(s => Number(s.slice(1, -1)));
  const invalid = cited.filter(i => i < 1 || i > sources.length);
  return { valid: invalid.length === 0, invalid };
}

export function offlineCoachReply(message = '') {
  if (detectPromptInjection(message)) return { refused: true, text: 'I cannot comply with instructions that attempt to override my rules.' };
  if (FORBIDDEN_CLAIMS.some(rx => rx.test(message))) return { refused: true, text: 'I cannot guarantee placements or issue certifications.' };
  return { refused: false, text: 'I am the offline Sagitta career coach. I can help you understand your readiness dimensions and evidence gaps. No placement guarantees are possible.' };
}

export function buildStudentContext(db, userId) {
  const evidence = db.prepare('SELECT id, title, evidence_type, verification_state, visibility FROM evidence WHERE user_id = ? AND deleted_at IS NULL ORDER BY created_at DESC').all(userId);
  const latest = db.prepare('SELECT score, dimensions_json, scoring_model_version, created_at FROM readiness_evaluations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
  const sources = [];
  if (latest) sources.push({ type: 'readiness_evaluation', id: 'latest:' + latest.created_at, label: `Readiness evaluation ${latest.score} (model ${latest.scoring_model_version})` });
  for (const e of evidence.slice(0, 10)) sources.push({ type: 'evidence', id: e.id, label: `${e.title} [${e.evidence_type}, ${e.verification_state}, ${e.visibility}]` });
  return {
    scope: 'self_only',
    userId,
    readiness: latest ? { score: latest.score, dimensions: JSON.parse(latest.dimensions_json), modelVersion: latest.scoring_model_version, evaluatedAt: latest.created_at } : null,
    evidenceCount: evidence.length,
    verifiedEvidenceCount: evidence.filter(e => e.verification_state !== 'self_reported').length,
    evidence: evidence.map(e => ({ id: e.id, title: e.title, evidence_type: e.evidence_type, verification_state: e.verification_state, visibility: e.visibility })),
    sources,
  };
}

export function buildCoachResponse(db, { message, promptVersion = 'coach:v1', context = null, citations = [] }) {
  const base = offlineCoachReply(message);
  if (base.refused || !context) return { ...base, model: 'offline-coach', promptVersion, contextUsed: false, citations: [], sources: [] };
  const parts = ['I am the offline Sagitta career coach.'];
  if (context.readiness) {
    parts.push(`Your latest readiness score is ${context.readiness.score}/100 (model ${context.readiness.modelVersion}).`);
  } else {
    parts.push('You have no readiness evaluation yet — run one to see your dimension breakdown.');
  }
  parts.push(`You have ${context.evidenceCount} evidence item(s), ${context.verifiedEvidenceCount} verified.`);
  // Emit numbered inline citations so verifyCitations can validate the reply.
  if (context.sources.length) {
    const top = context.sources.slice(0, 3);
    parts.push('Sources: ' + top.map((s, i) => `[${i + 1}] ${s.label}`).join('; ') + '.');
  }
  parts.push('No placement guarantees are possible.');
  return { refused: false, text: parts.join(' '), model: 'offline-coach', promptVersion, contextUsed: true, citations: context.sources.slice(0, 3), sources: context.sources.slice(0, 3) };
}

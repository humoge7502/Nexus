import { id, now } from './db.mjs';

export const SCORING_MODEL_VERSION = '1.0.0';
export const DEFAULT_WEIGHTS = {
  technical_skills: 0.20, role_competencies: 0.15, problem_solving: 0.10, projects: 0.12,
  communication: 0.08, interview_prep: 0.08, experience: 0.10, credentials: 0.07, preparation_consistency: 0.10,
};
export const DIMENSION_EVIDENCE_TYPES = {
  technical_skills: ['skill'], role_competencies: ['competency'], problem_solving: ['problem_solving'],
  projects: ['project'], communication: ['communication'], interview_prep: ['interview_prep'],
  experience: ['experience'], credentials: ['credential'], preparation_consistency: ['project', 'skill', 'competency'],
};

const VERIFICATION_WEIGHT = { self_reported: 0.5, platform_assessed: 0.75, institution_verified: 1.0, employer_verified: 1.0 };
const clamp = (n) => Math.max(0, Math.min(100, Number(n) || 0));

function evidenceScore(items) {
  if (!items.length) return 0;
  let sum = 0;
  for (const e of items) sum += clamp((e.confidence ?? 0.5) * 60 + (VERIFICATION_WEIGHT[e.verification_state] ?? 0.4) * 40);
  return clamp(sum / items.length);
}

export function evaluateReadiness(db, userId, options = {}) {
  const version = options.modelVersion || SCORING_MODEL_VERSION;
  const weights = { ...DEFAULT_WEIGHTS, ...(options.weights || {}) };
  const weightSum = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  const prevRow = db.prepare('SELECT score, dimensions_json, created_at FROM readiness_evaluations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
  const previous = prevRow ? { score: prevRow.score, dimensions: JSON.parse(prevRow.dimensions_json), created_at: prevRow.created_at } : null;

  const rows = db.prepare('SELECT * FROM evidence WHERE user_id = ? AND deleted_at IS NULL').all(userId);
  const byType = (type) => rows.filter(r => r.evidence_type === type);

  const dims = {
    technical_skills: evidenceScore(rows.filter(r => r.skill_id || r.evidence_type === 'skill')),
    role_competencies: evidenceScore(rows.filter(r => r.competency_id || r.evidence_type === 'competency')),
    problem_solving: evidenceScore(byType('problem_solving')),
    projects: evidenceScore(byType('project')),
    communication: evidenceScore(byType('communication')),
    interview_prep: evidenceScore(byType('interview_prep')),
    experience: evidenceScore(byType('experience')),
    credentials: evidenceScore(byType('credential')),
    preparation_consistency: (() => {
      const dates = new Set(rows.map(r => (r.created_at || '').slice(0, 10)));
      return clamp(dates.size * 20);
    })(),
  };

  const dimensions = {};
  const explanation = {};
  let total = 0;
  for (const [k, w] of Object.entries(weights)) {
    const score = clamp(dims[k] ?? 0);
    const nw = w / weightSum;
    total += score * nw;
    dimensions[k] = Number(score.toFixed(2));
    const support = DIMENSION_EVIDENCE_TYPES[k] || [k];
    const hasEvidence = k === 'preparation_consistency' ? rows.length > 0 : rows.some(r => r.evidence_type === support[0] || (k === 'technical_skills' && r.skill_id) || (k === 'role_competencies' && r.competency_id));
    const missingInformation = [];
    if (!hasEvidence) missingInformation.push(`No ${support.join(' or ')} evidence recorded`);
    else if (dimensions[k] < 40) missingInformation.push(`Evidence exists but is low-confidence or unverified; add verification or stronger artifacts`);
    const prevScore = previous?.dimensions?.[k] ?? null;
    const delta = prevScore === null ? null : Number((dimensions[k] - Number(prevScore)).toFixed(2));
    const whyChanged = prevScore === null
      ? 'First evaluation recorded; no prior baseline exists.'
      : delta === 0
        ? 'Unchanged since previous evaluation.'
        : `${delta > 0 ? 'Increased' : 'Decreased'} by ${Math.abs(delta)} from ${prevScore} to ${dimensions[k]} based on added, edited, verified, or deleted evidence.`;
    explanation[k] = {
      score: dimensions[k], weight: Number(nw.toFixed(4)), contribution: Number((score * nw).toFixed(2)),
      hasEvidence, missingInformation, whyChanged, previousScore: prevScore, delta,
      formula: `evidence_avg(confidence*60 + verification_weight*40) where verification_weight in {self_reported:0.5, platform_assessed:0.75, verified:1.0}; empty=0; consistency = min(100, distinct_days*20)`,
    };
  }
  const score = Number(clamp(total).toFixed(2));
  const gaps = Object.entries(dimensions).filter(([, v]) => v < 40).map(([k]) => k);
  const recommendedActions = gaps.map(g => ({
    dimension: g,
    action: `Add verified evidence for ${g.replace(/_/g, ' ')}`,
    evidenceTypes: DIMENSION_EVIDENCE_TYPES[g] || [g],
    priority: dimensions[g] === 0 ? 'high' : 'medium',
  }));
  if (!recommendedActions.length) {
    recommendedActions.push({ dimension: 'all', action: 'Maintain momentum: verify existing evidence and add one new project artifact this term', evidenceTypes: ['project'], priority: 'low' });
  }
  const maxPerDim = Object.keys(weights).length * 100;
  const coverage = Number(clamp((rows.length ? (Object.values(dimensions).reduce((a, b) => a + b, 0) / maxPerDim) * 100 : 0)).toFixed(2));
  const result = {
    userId, score, dimensions, evidenceCoverage: coverage, gaps, recommendedActions,
    scoringModelVersion: version, explanation,
    previousScore: previous ? previous.score : null,
    scoreChange: previous ? Number((score - previous.score).toFixed(2)) : null,
    comparedTo: previous ? previous.created_at : null,
    methodology: 'Weighted deterministic rubric over evidence. Separately, placement probability is NOT predicted; this score is readiness only.',
  };
  db.prepare('INSERT INTO readiness_evaluations (id, user_id, score, scoring_model_version, dimensions_json, explanation_json, evidence_coverage, created_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(id(), userId, score, version, JSON.stringify(dimensions), JSON.stringify(explanation), coverage, now());
  result.evaluationId = db.prepare('SELECT id FROM readiness_evaluations WHERE user_id=? ORDER BY created_at DESC LIMIT 1').get(userId).id;
  return result;
}

export function readinessHistory(db, userId) {
  return db.prepare('SELECT id, score, scoring_model_version, dimensions_json, explanation_json, evidence_coverage, created_at FROM readiness_evaluations WHERE user_id = ? ORDER BY created_at DESC').all(userId).map(r => ({ ...r, dimensions: JSON.parse(r.dimensions_json), explanation: JSON.parse(r.explanation_json) }));
}

export function scoringModel() {
  return { scoringModelVersion: SCORING_MODEL_VERSION, dimensions: Object.keys(DEFAULT_WEIGHTS), weights: DEFAULT_WEIGHTS, dimensionEvidenceTypes: DIMENSION_EVIDENCE_TYPES, versioned: true };
}

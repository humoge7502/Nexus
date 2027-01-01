export const FORECAST_DISCLOSURE = 'Predictive placement models are NOT validated on real outcome data. Outputs are deterministic scenario simulations only and must not be interpreted as placement probability.';

export function loadModelMetadata(meta = null) {
  if (!meta) return { loaded: false, model_version: 'none', validated_on_real_data: false, disclosure: FORECAST_DISCLOSURE };
  return { loaded: true, ...meta, validated_on_real_data: false, disclosure: FORECAST_DISCLOSURE };
}

export function scenarioSimulate(inputs = {}, deltas = {}) {
  const base = {
    readiness: Number(inputs.readiness ?? 50),
    applications: Number(inputs.applications ?? 0),
    interview_prep: Number(inputs.interview_prep ?? 40),
    verified_evidence: Number(inputs.verified_evidence ?? 0),
  };
  const apply = (d) => ({
    readiness: Math.max(0, Math.min(100, base.readiness + Number(d.readiness ?? 0))),
    applications: Math.max(0, base.applications + Number(d.applications ?? 0)),
    interview_prep: Math.max(0, Math.min(100, base.interview_prep + Number(d.interview_prep ?? 0))),
    verified_evidence: Math.max(0, base.verified_evidence + Number(d.verified_evidence ?? 0)),
  });
  const sensitivity = {};
  for (const [k, v] of Object.entries(deltas)) {
    const scenario = apply({ [k]: v });
    sensitivity[k] = { delta: Number(v), projected: scenario, readiness_change: Number((scenario.readiness - base.readiness).toFixed(2)) };
  }
  return { baseline_readiness: base.readiness, scenarios: sensitivity, model_validated: false, disclosure: FORECAST_DISCLOSURE, deterministic: true };
}

export function splitDataset(rows, { train = 0.6, val = 0.2 } = {}) {
  const n = rows.length; const t = Math.floor(n * train); const v = t + Math.floor(n * val);
  return { train: rows.slice(0, t), val: rows.slice(t, v), test: rows.slice(v) };
}

export function calibrationMetrics(predictions, labels, bins = 5) {
  if (!predictions.length || predictions.length !== labels.length) return { n: 0, brier_score: null, ece: null };
  let brier = 0; const buckets = Array.from({ length: bins }, () => ({ sum: 0, cnt: 0, pos: 0 }));
  for (let i = 0; i < predictions.length; i++) {
    const p = Math.max(0, Math.min(1, predictions[i])); const y = labels[i] ? 1 : 0;
    brier += (p - y) ** 2;
    const b = Math.min(bins - 1, Math.floor(p * bins));
    buckets[b].sum += p; buckets[b].cnt += 1; buckets[b].pos += y;
  }
  let ece = 0;
  for (const b of buckets) if (b.cnt) ece += (b.cnt / predictions.length) * Math.abs(b.pos / b.cnt - b.sum / b.cnt);
  return { n: predictions.length, brier_score: Number((brier / predictions.length).toFixed(4)), ece: Number(ece.toFixed(4)) };
}

export function detectDrift(baseline = [], current = []) {
  return { status: 'stub', drift_detected: false, baseline_n: baseline.length, current_n: current.length, note: 'Drift detection stub — requires validated production outcomes before enabling.' };
}

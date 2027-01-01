import { getPlan, PRICING } from './billing.mjs';

export function monthlyAmountForPlan(planId) {
  const plan = getPlan(planId);
  if (!plan) return 0;
  if (plan.interval === 'month') return plan.amount_minor;
  if (plan.interval === 'year') return Math.round(plan.amount_minor / 12);
  return Math.round(plan.amount_minor / 12); // one_time amortised over 12 months, flagged as amortised
}

export const METRIC_DEFINITIONS = {
  MRR: 'Sum of active monthly-equivalent subscription amounts in minor units (yearly / 12, one-time / 12 amortised), excluding users/orgs flagged is_demo or is_test.',
  ARR: 'MRR * 12',
  activation_rate: 'activated_users / eligible_users * 100 (excludes demo/test)',
  conversion_rate: 'paid_users / activated_users * 100 (excludes demo/test)',
  churn_rate: 'cancelled_subs / active_subs * 100 (excludes demo/test)',
  institution_adoption: 'institutions_with_active_students / total_verified_institutions * 100 (excludes demo)',
  employer_funnel: 'applications by status counts, excluding demo/test users/orgs',
};

export function computeMetrics(db) {
  const subs = db.prepare(`SELECT s.*, u.is_demo AS u_demo, u.is_test AS u_test, o.is_demo AS o_demo, o.is_test AS o_test
    FROM subscriptions s LEFT JOIN users u ON u.id = s.user_id LEFT JOIN organisations o ON o.id = s.org_id
    WHERE s.deleted_at IS NULL`).all();
  const valid = subs.filter(s => !(s.u_demo || s.u_test || s.o_demo || s.o_test));
  const active = valid.filter(s => ['active', 'trialing'].includes(s.status));
  // monthly-equivalent price lookup from config/pricing.json
  const mrr = active.reduce((sum, s) => sum + monthlyAmountForPlan(s.plan_id), 0);
  const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users WHERE is_demo = 0 AND is_test = 0 AND deleted_at IS NULL').get().c;
  const activatedUsers = db.prepare("SELECT COUNT(DISTINCT a.user_id) as c FROM applications a JOIN users u ON u.id = a.user_id WHERE u.is_demo = 0 AND u.is_test = 0 AND a.deleted_at IS NULL").get().c;
  const paidUsers = valid.filter(s => s.status === 'active' && s.user_id).length;
  const cancelled = valid.filter(s => s.status === 'cancelled').length;
  const funnelRows = db.prepare(`SELECT a.status AS status, COUNT(*) as c FROM applications a JOIN users u ON u.id = a.user_id
    LEFT JOIN opportunities o ON o.id = a.opportunity_id
    WHERE u.is_demo = 0 AND u.is_test = 0 AND a.deleted_at IS NULL AND COALESCE(o.is_demo, 0) = 0 GROUP BY a.status`).all();
  const realInsts = db.prepare("SELECT COUNT(*) as c FROM organisations WHERE org_type='institution' AND is_demo=0 AND is_test=0 AND deleted_at IS NULL").get().c;
  const adoptingInsts = db.prepare(`SELECT COUNT(DISTINCT o.id) as c FROM organisations o JOIN users u ON u.org_id = o.id
    WHERE o.org_type='institution' AND o.is_demo=0 AND o.is_test=0 AND o.deleted_at IS NULL AND u.is_demo=0 AND u.is_test=0 AND u.deleted_at IS NULL`).get().c;
  return {
    mrr_minor: mrr, arr_minor: mrr * 12, active_subscriptions: active.length, cancelled_subscriptions: cancelled,
    total_real_users: totalUsers, activated_users: activatedUsers, paid_users: paidUsers,
    activation_rate: totalUsers ? Number((activatedUsers / totalUsers * 100).toFixed(2)) : 0,
    conversion_rate: activatedUsers ? Number((paidUsers / activatedUsers * 100).toFixed(2)) : 0,
    churn_rate: (active.length + cancelled) ? Number((cancelled / (active.length + cancelled) * 100).toFixed(2)) : 0,
    institution_adoption: realInsts ? Number((adoptingInsts / realInsts * 100).toFixed(2)) : 0,
    employer_funnel: funnelRows, currency: PRICING.currency, definitions: METRIC_DEFINITIONS,
  };
}

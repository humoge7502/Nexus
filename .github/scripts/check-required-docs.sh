#!/usr/bin/env bash
# Verifies the canonical Sagitta documentation set is present.
# Used by both .github/workflows/ci.yml (docs job) and
# .github/workflows/platform-web-ci.yml (docs-check job).
set -euo pipefail

required=(
  docs/MASTER_SYSTEM_AUDIT.md
  docs/IMPLEMENTATION_GAP_ANALYSIS.md
  docs/PRODUCT_REQUIREMENTS.md
  docs/MASTER_ARCHITECTURE.md
  docs/MASTER_IMPLEMENTATION_PLAN.md
  docs/ACCEPTANCE_CRITERIA.md
  docs/AUTONOMOUS_EXECUTION_LOG.md
  docs/MASTER_IMPLEMENTATION_TRACKER.md
  docs/KNOWN_LIMITATIONS.md
  docs/VERIFICATION_EVIDENCE.md
  docs/acquisition/ACQUISITION_STRATEGY.md
  docs/acquisition/BUYER_MAP.md
  docs/acquisition/STRATEGIC_VALUE_ANALYSIS.md
  docs/acquisition/ACQUISITION_DATA_ROOM_INDEX.md
  docs/acquisition/IP_OWNERSHIP_AUDIT.md
  docs/acquisition/FINANCIAL_DUE_DILIGENCE.md
  docs/acquisition/TECHNICAL_DUE_DILIGENCE.md
  docs/acquisition/SECURITY_DUE_DILIGENCE.md
  docs/acquisition/PRIVACY_DUE_DILIGENCE.md
  docs/acquisition/INTEGRATION_PLAYBOOK.md
  docs/acquisition/ACQUISITION_PRESENTATION.md
  docs/security/SECURITY_ARCHITECTURE.md
  docs/security/THREAT_MODEL.md
  docs/security/INCIDENT_RESPONSE_PLAN.md
  docs/security/BACKUP_DR_AND_RETENTION.md
  docs/privacy/PRIVACY_IMPACT_ASSESSMENT.md
  docs/privacy/SUBPROCESSOR_INVENTORY.md
  docs/commercial/ANALYTICS_AND_KPIS.md
  docs/commercial/BILLING_ARCHITECTURE.md
  docs/commercial/CRM_PIPELINE.md
  docs/commercial/CUSTOMER_ONBOARDING_AND_SUCCESS_PLAYBOOK.md
  docs/commercial/FINANCIAL_MODEL_AND_FUNDING.md
  docs/commercial/PILOT_PROPOSAL_TEMPLATE.md
  docs/commercial/PILOT_SUCCESS_MEASUREMENT_TEMPLATE.md
  docs/commercial/PRICING_AND_PACKAGING.md
  docs/commercial/SALES_PLAYBOOK.md
)

missing=0
for f in "${required[@]}"; do
  if [[ ! -s "$f" ]]; then
    echo "MISSING or empty: $f" >&2
    missing=1
  fi
done

if [[ "$missing" -ne 0 ]]; then
  echo "Required documentation is incomplete." >&2
  exit 1
fi

echo "All ${#required[@]} required documentation files present."

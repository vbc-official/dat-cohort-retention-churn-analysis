#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="204"
SKILL_SLUG="dat-cohort-retention-churn-analysis"
REPO_URL="https://github.com/vbc-official/dat-cohort-retention-churn-analysis.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Activity or Billing Log" "Table with user_id/account_id, activity_date (or invoice_date), and optional revenue amount."
  printf '  - %s: %s\n' "Cohort Definition" "Event defining cohort entry (signup, first paid invoice, activation) and granularity (week/month)."
  printf '  - %s: %s\n' "Retention Metric" "Active user count (logo retention) or recurring revenue (GRR/NRR)."
  printf '  - %s: %s\n' "Observation Cutoff" "As-of date to trim incomplete trailing periods."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Cohort retention matrix (rows = cohort_period, columns = period_number 0..N) with cohort sizes."
  printf '%s\n' "2. [ ] Weighted average retention curve excluding incomplete trailing periods."
  printf '%s\n' "3. [ ] Comparison summary of M1/M3/M6 (or W1/W4/W12) retention across early vs recent cohorts."
  printf '%s\n' "4. [ ] Clear definition note distinguishing active-return retention vs continuous subscription retention."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --playbook)
    printf 'Workflow Playbook for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. Assign Immutable Cohort Dates"
  printf '   - %s\n' "Compute each entity's first qualifying event date and truncate to cohort_period (week or month)."
  printf '   - %s\n' "Filter out test accounts, internal staff, and events occurring after the observation cutoff."
  printf '%s\n' "2. Compute Elapsed Period Index"
  printf '   - %s\n' "Truncate each subsequent activity_date to the same granularity (activity_period)."
  printf '   - %s\n' "Calculate period_number = datediff(granularity, cohort_period, activity_period) and assert period_number >= 0."
  printf '%s\n' "3. Aggregate Cohort Numerators and Denominators"
  printf '   - %s\n' "Count distinct active entities (or sum MRR) per (cohort_period, period_number)."
  printf '   - %s\n' "Join each row with the Period 0 cohort_size (or Period 0 cohort_mrr) to compute retention_rate."
  printf '%s\n' "4. Mask Incomplete Trailing Periods"
  printf '   - %s\n' "Determine max_complete_period for each cohort based on the observation cutoff date."
  printf '   - %s\n' "Exclude or null out partial current-month cells so they do not create artificial end-of-curve drops."
  printf '%s\n' "5. Summarize Curves and Weighted Averages"
  printf '   - %s\n' "Compute cohort-size-weighted average retention at each period_number alongside unweighted averages."
  printf '   - %s\n' "Compare recent 3 cohorts vs older cohorts at fixed milestones (M1, M3, M6) to detect retention trends."
    printf '\nRules & Guardrails:\n'
  printf '  * %s\n' "Logo Retention(c, t) = active_users(c, t) / cohort_users(c, 0)."
  printf '  * %s\n' "Weighted Average Retention(t) = SUM_c(active_users(c, t)) / SUM_c(cohort_users(c, 0)) over cohorts with complete period t."
  printf '  * %s\n' "Period Churn Rate(c, t) = 1 - (active_users(c, t) / active_users(c, t-1)) for sequential retention, or 1 - Retention(c, t) for cumulative churn."
    ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac

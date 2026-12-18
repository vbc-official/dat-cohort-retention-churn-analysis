#!/usr/bin/env python3
"""Python runner and input validator for dat-cohort-retention-churn-analysis."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "204",
  "slug": "dat-cohort-retention-churn-analysis",
  "title": "Building Monthly and Weekly Cohort Retention and Churn Curves",
  "description": "Constructs accurate user or revenue cohort retention matrices and churn curves from event or subscription logs, preventing survivorship bias and incomplete-period distortion.",
  "category": "Data Analytics & Spreadsheets",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Activity or Billing Log",
      "detail": "Table with user_id/account_id, activity_date (or invoice_date), and optional revenue amount."
    },
    {
      "field": "Cohort Definition",
      "detail": "Event defining cohort entry (signup, first paid invoice, activation) and granularity (week/month)."
    },
    {
      "field": "Retention Metric",
      "detail": "Active user count (logo retention) or recurring revenue (GRR/NRR)."
    },
    {
      "field": "Observation Cutoff",
      "detail": "As-of date to trim incomplete trailing periods."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Assign Immutable Cohort Dates",
      "actions": [
        "Compute each entity's first qualifying event date and truncate to cohort_period (week or month).",
        "Filter out test accounts, internal staff, and events occurring after the observation cutoff."
      ]
    },
    {
      "stepTitle": "Compute Elapsed Period Index",
      "actions": [
        "Truncate each subsequent activity_date to the same granularity (activity_period).",
        "Calculate period_number = datediff(granularity, cohort_period, activity_period) and assert period_number >= 0."
      ]
    },
    {
      "stepTitle": "Aggregate Cohort Numerators and Denominators",
      "actions": [
        "Count distinct active entities (or sum MRR) per (cohort_period, period_number).",
        "Join each row with the Period 0 cohort_size (or Period 0 cohort_mrr) to compute retention_rate."
      ]
    },
    {
      "stepTitle": "Mask Incomplete Trailing Periods",
      "actions": [
        "Determine max_complete_period for each cohort based on the observation cutoff date.",
        "Exclude or null out partial current-month cells so they do not create artificial end-of-curve drops."
      ]
    },
    {
      "stepTitle": "Summarize Curves and Weighted Averages",
      "actions": [
        "Compute cohort-size-weighted average retention at each period_number alongside unweighted averages.",
        "Compare recent 3 cohorts vs older cohorts at fixed milestones (M1, M3, M6) to detect retention trends."
      ]
    }
  ],
  "rules": [
    "Logo Retention(c, t) = active_users(c, t) / cohort_users(c, 0).",
    "Weighted Average Retention(t) = SUM_c(active_users(c, t)) / SUM_c(cohort_users(c, 0)) over cohorts with complete period t.",
    "Period Churn Rate(c, t) = 1 - (active_users(c, t) / active_users(c, t-1)) for sequential retention, or 1 - Retention(c, t) for cumulative churn."
  ],
  "pitfalls": [
    "Including an in-progress month (e.g., 5 days into the current month), making the newest diagonal look like a 70% retention crash.",
    "Averaging cohort percentages equally when one cohort has 50 users and another has 5,000 users.",
    "Confusing reactivation (users returning after skipping a month) with continuous subscription retention."
  ],
  "checklist": [
    "Cohort retention matrix (rows = cohort_period, columns = period_number 0..N) with cohort sizes.",
    "Weighted average retention curve excluding incomplete trailing periods.",
    "Comparison summary of M1/M3/M6 (or W1/W4/W12) retention across early vs recent cohorts.",
    "Clear definition note distinguishing active-return retention vs continuous subscription retention."
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())

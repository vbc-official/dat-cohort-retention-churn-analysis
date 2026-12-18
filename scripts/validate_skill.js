#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };

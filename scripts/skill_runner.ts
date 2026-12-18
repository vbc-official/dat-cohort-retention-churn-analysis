import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}

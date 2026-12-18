# Building Monthly and Weekly Cohort Retention and Churn Curves (Xây dựng biểu đồ giữ chân (Retention) và rời bỏ (Churn) theo Cohort)

> **Category / Danh mục:** Data Analytics & Spreadsheets | **Repository:** `vbc-official/dat-cohort-retention-churn-analysis` | **License:** MIT

- **EN:** Constructs accurate user or revenue cohort retention matrices and churn curves from event or subscription logs, preventing survivorship bias and incomplete-period distortion.
- **VI:** **Xây dựng biểu đồ giữ chân (Retention) và rời bỏ (Churn) theo Cohort** - Tạo ma trận giữ chân người dùng hoặc doanh thu và đường cong rời bỏ theo cohort tuần/tháng từ log sự kiện hoặc gói thuê bao, tránh thiên lệch sống sót và sai số kỳ chưa hoàn tất.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Building Monthly and Weekly Cohort Retention and Churn Curves** (**Xây dựng biểu đồ giữ chân (Retention) và rời bỏ (Churn) theo Cohort**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Measuring whether product changes improved Day-7, Week-4, or Month-6 user retention across signup vintages.
- Analyzing SaaS logo retention vs Gross/Net Revenue Retention (GRR/NRR) by acquisition cohort.
- Diagnosing whether overall active-user growth is masking worsening retention in recent cohorts.

**Sample Prompts (EN / VI):**
- *"Use `dat-cohort-retention-churn-analysis` to execute Building Monthly and Weekly Cohort Retention and Churn Curves for my current project."*
- *"Áp dụng skill `dat-cohort-retention-churn-analysis` (Xây dựng biểu đồ giữ chân (Retention) và rời bỏ (Churn) theo Cohort) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Building Monthly and Weekly Cohort Retention and Churn Curves."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Anchor every user to a single, immutable cohort_period (e.g., first purchase month or signup week) so users never shift cohorts.
- Measure period_index as integer elapsed periods since cohort_period (0, 1, 2, ...), where Period 0 is always 100% by definition.
- Never include incomplete ongoing periods at the diagonal edge without flagging or excluding them from averages.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Activity or Billing Log** | Table with user_id/account_id, activity_date (or invoice_date), and optional revenue amount. |
| **Cohort Definition** | Event defining cohort entry (signup, first paid invoice, activation) and granularity (week/month). |
| **Retention Metric** | Active user count (logo retention) or recurring revenue (GRR/NRR). |
| **Observation Cutoff** | As-of date to trim incomplete trailing periods. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Activity or Billing Log": "<Table with user_id/account_id, activity_date (or>",
  "Cohort Definition": "<Event defining cohort entry (signup, first paid >",
  "Retention Metric": "<Active user count (logo retention) or recurring >",
  "Observation Cutoff": "<As-of date to trim incomplete trailing periods.>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Assign Immutable Cohort Dates
  - Compute each entity's first qualifying event date and truncate to cohort_period (week or month).
  - Filter out test accounts, internal staff, and events occurring after the observation cutoff.

### Step 2: Compute Elapsed Period Index
  - Truncate each subsequent activity_date to the same granularity (activity_period).
  - Calculate period_number = datediff(granularity, cohort_period, activity_period) and assert period_number >= 0.

### Step 3: Aggregate Cohort Numerators and Denominators
  - Count distinct active entities (or sum MRR) per (cohort_period, period_number).
  - Join each row with the Period 0 cohort_size (or Period 0 cohort_mrr) to compute retention_rate.

### Step 4: Mask Incomplete Trailing Periods
  - Determine max_complete_period for each cohort based on the observation cutoff date.
  - Exclude or null out partial current-month cells so they do not create artificial end-of-curve drops.

### Step 5: Summarize Curves and Weighted Averages
  - Compute cohort-size-weighted average retention at each period_number alongside unweighted averages.
  - Compare recent 3 cohorts vs older cohorts at fixed milestones (M1, M3, M6) to detect retention trends.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Logo Retention(c, t) = active_users(c, t) / cohort_users(c, 0).
- Weighted Average Retention(t) = SUM_c(active_users(c, t)) / SUM_c(cohort_users(c, 0)) over cohorts with complete period t.
- Period Churn Rate(c, t) = 1 - (active_users(c, t) / active_users(c, t-1)) for sequential retention, or 1 - Retention(c, t) for cumulative churn.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Including an in-progress month (e.g., 5 days into the current month), making the newest diagonal look like a 70% retention crash.
- [!] Averaging cohort percentages equally when one cohort has 50 users and another has 5,000 users.
- [!] Confusing reactivation (users returning after skipping a month) with continuous subscription retention.

### Verification Checklist
- [ ] Cohort retention matrix (rows = cohort_period, columns = period_number 0..N) with cohort sizes.
- [ ] Weighted average retention curve excluding incomplete trailing periods.
- [ ] Comparison summary of M1/M3/M6 (or W1/W4/W12) retention across early vs recent cohorts.
- [ ] Clear definition note distinguishing active-return retention vs continuous subscription retention.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/dat-cohort-retention-churn-analysis.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\dat-cohort-retention-churn-analysis` (Windows) or `~/.gemini/config/plugins/dat-cohort-retention-churn-analysis` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/dat-cohort-retention-churn-analysis/` into `.agents/skills/dat-cohort-retention-churn-analysis` or `.claude/skills/dat-cohort-retention-churn-analysis`.

### Repository Layout / Cấu trúc tệp
```text
dat-cohort-retention-churn-analysis/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/dat-cohort-retention-churn-analysis/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).

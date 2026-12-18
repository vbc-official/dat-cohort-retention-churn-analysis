---
name: dat-cohort-retention-churn-analysis
description: >-
  Use when: Measuring whether product changes improved Day-7, Week-4, or Month-6 user retention across signup vintages. Constructs accurate user or revenue cohort retention matrices and churn curves from event or subscription logs, preventing survivorship bias and incomplete-period distortion. Produces: Cohort retention matrix (rows = cohort_period, columns = period_number 0..N) with cohort sizes. | Kích hoạt khi cần: Xây dựng biểu đồ giữ chân (Retention) và rời bỏ (Churn) theo Cohort - Tạo ma trận giữ chân người dùng hoặc doanh thu và đường cong rời bỏ theo cohort tuần/tháng từ log sự kiện hoặc gói thuê bao, tránh thiên lệch sống sót và sai số kỳ chưa hoàn tất..
---

# Building Monthly and Weekly Cohort Retention and Churn Curves (Xây dựng biểu đồ giữ chân (Retention) và rời bỏ (Churn) theo Cohort)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Data Analytics & Spreadsheets | **Repository:** `vbc-official/dat-cohort-retention-churn-analysis`
> **VI Summary:** Tạo ma trận giữ chân người dùng hoặc doanh thu và đường cong rời bỏ theo cohort tuần/tháng từ log sự kiện hoặc gói thuê bao, tránh thiên lệch sống sót và sai số kỳ chưa hoàn tất.

## 1. When to Use / Khi nào kích hoạt
- Measuring whether product changes improved Day-7, Week-4, or Month-6 user retention across signup vintages.
- Analyzing SaaS logo retention vs Gross/Net Revenue Retention (GRR/NRR) by acquisition cohort.
- Diagnosing whether overall active-user growth is masking worsening retention in recent cohorts.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Anchor every user to a single, immutable cohort_period (e.g., first purchase month or signup week) so users never shift cohorts.
- Measure period_index as integer elapsed periods since cohort_period (0, 1, 2, ...), where Period 0 is always 100% by definition.
- Never include incomplete ongoing periods at the diagonal edge without flagging or excluding them from averages.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Activity or Billing Log** | Table with user_id/account_id, activity_date (or invoice_date), and optional revenue amount. |
| **Cohort Definition** | Event defining cohort entry (signup, first paid invoice, activation) and granularity (week/month). |
| **Retention Metric** | Active user count (logo retention) or recurring revenue (GRR/NRR). |
| **Observation Cutoff** | As-of date to trim incomplete trailing periods. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Logo Retention(c, t) = active_users(c, t) / cohort_users(c, 0).
- Weighted Average Retention(t) = SUM_c(active_users(c, t)) / SUM_c(cohort_users(c, 0)) over cohorts with complete period t.
- Period Churn Rate(c, t) = 1 - (active_users(c, t) / active_users(c, t-1)) for sequential retention, or 1 - Retention(c, t) for cumulative churn.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Including an in-progress month (e.g., 5 days into the current month), making the newest diagonal look like a 70% retention crash.
- [!] Averaging cohort percentages equally when one cohort has 50 users and another has 5,000 users.
- [!] Confusing reactivation (users returning after skipping a month) with continuous subscription retention.

### Verification Checklist
- [ ] Cohort retention matrix (rows = cohort_period, columns = period_number 0..N) with cohort sizes.
- [ ] Weighted average retention curve excluding incomplete trailing periods.
- [ ] Comparison summary of M1/M3/M6 (or W1/W4/W12) retention across early vs recent cohorts.
- [ ] Clear definition note distinguishing active-return retention vs continuous subscription retention.

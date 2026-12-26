-- DeliveryOS reporting views.
-- One source of truth for the three dashboards and the Power BI exports.
-- Safe to re-run: npm run views
-- Definitions follow the Project Pack (section 3.4). "Today" means the database's current date.

-- ---------- Dimension views (who / what) ----------

CREATE OR REPLACE VIEW dim_department AS
SELECT id AS department_id, name AS department_name
FROM departments;

CREATE OR REPLACE VIEW dim_employee AS
SELECT e.id AS employee_id, e.name AS employee_name, e.email, e.role::text AS role, e.job_title,
       e.department_id, d.name AS department_name
FROM employees e
JOIN departments d ON d.id = e.department_id;

CREATE OR REPLACE VIEW dim_program AS
SELECT p.id AS program_id, p.name AS program_name, p.description, p.owner_id, o.name AS owner_name
FROM programs p
JOIN employees o ON o.id = p.owner_id;

CREATE OR REPLACE VIEW dim_project AS
SELECT p.id AS project_id, p.name AS project_name, p.program_id, g.name AS program_name,
       p.manager_id, m.name AS manager_name, p.status::text AS status,
       p.start_date, p.planned_end_date, p.actual_end_date, p.planned_budget::float8 AS planned_budget
FROM projects p
JOIN programs g ON g.id = p.program_id
JOIN employees m ON m.id = p.manager_id;

-- ---------- Fact views (what happened) ----------

CREATE OR REPLACE VIEW fact_task AS
SELECT t.id AS task_id, t.project_id, t.title, t.assignee_id, a.name AS assignee_name,
       t.status::text AS status, t.percent_complete, t.start_date, t.due_date, t.completed_date,
       (t.status <> 'DONE' AND t.due_date < CURRENT_DATE) AS is_overdue,
       ((t.status <> 'DONE' AND t.due_date < CURRENT_DATE)
         OR (t.completed_date IS NOT NULL AND t.completed_date > t.due_date)) AS is_delayed,
       CASE WHEN t.status <> 'DONE' AND t.due_date < CURRENT_DATE
            THEN (CURRENT_DATE - t.due_date) ELSE 0 END AS days_overdue
FROM tasks t
LEFT JOIN employees a ON a.id = t.assignee_id;

CREATE OR REPLACE VIEW fact_milestone AS
SELECT m.id AS milestone_id, m.project_id, m.name AS milestone_name, m.target_date, m.achieved_date,
       m.status::text AS status,
       (m.status <> 'ACHIEVED' AND m.target_date < CURRENT_DATE) AS is_missed,
       (m.status <> 'ACHIEVED' AND m.target_date >= CURRENT_DATE
         AND m.target_date <= CURRENT_DATE + 30) AS is_upcoming
FROM milestones m;

CREATE OR REPLACE VIEW fact_risk AS
SELECT r.id AS risk_id, r.project_id, r.type::text AS type, r.title, r.probability, r.impact,
       (r.probability * r.impact) AS risk_score,
       ((r.probability * r.impact) >= 15) AS is_high_priority,
       r.status::text AS status, r.mitigation_status::text AS mitigation_status, r.mitigation_plan,
       r.owner_id, o.name AS owner_name, r.created_at::date AS created_date
FROM risks r
LEFT JOIN employees o ON o.id = r.owner_id;

CREATE OR REPLACE VIEW fact_allocation AS
SELECT a.id AS allocation_id, a.employee_id, e.name AS employee_name, e.department_id,
       d.name AS department_name, a.project_id, a.allocation_percent, a.start_date, a.end_date,
       (CURRENT_DATE BETWEEN a.start_date AND a.end_date) AS is_current
FROM allocations a
JOIN employees e ON e.id = a.employee_id
JOIN departments d ON d.id = e.department_id;

CREATE OR REPLACE VIEW fact_expense AS
SELECT x.id AS expense_id, x.project_id, p.program_id, x.description, x.category,
       x.amount::float8 AS amount, x.expense_date
FROM expenses x
JOIN projects p ON p.id = x.project_id;

-- ---------- KPI views (one row per project, program, employee, department) ----------

CREATE OR REPLACE VIEW rpt_project_metrics AS
WITH t AS (
  SELECT project_id,
         COUNT(*)::int AS total_tasks,
         COUNT(*) FILTER (WHERE status = 'DONE')::int AS done_tasks,
         COUNT(*) FILTER (WHERE is_overdue)::int AS overdue_tasks,
         COUNT(*) FILTER (WHERE is_delayed)::int AS delayed_tasks,
         COALESCE(AVG(percent_complete), 0)::float8 AS actual_progress
  FROM fact_task GROUP BY project_id
), m AS (
  SELECT project_id,
         COUNT(*)::int AS total_milestones,
         COUNT(*) FILTER (WHERE status = 'ACHIEVED')::int AS achieved_milestones,
         COUNT(*) FILTER (WHERE is_missed)::int AS missed_milestones,
         COUNT(*) FILTER (WHERE is_upcoming)::int AS upcoming_milestones
  FROM fact_milestone GROUP BY project_id
), r AS (
  SELECT project_id,
         COUNT(*) FILTER (WHERE status = 'OPEN')::int AS open_risks_and_issues,
         COUNT(*) FILTER (WHERE status = 'OPEN' AND type = 'ISSUE')::int AS open_issues,
         COALESCE(SUM(risk_score) FILTER (WHERE status = 'OPEN'), 0)::int AS open_risk_exposure,
         COUNT(*) FILTER (WHERE status = 'OPEN' AND is_high_priority)::int AS high_priority_open_risks
  FROM fact_risk GROUP BY project_id
), x AS (
  SELECT project_id, COALESCE(SUM(amount), 0)::float8 AS actual_spend
  FROM fact_expense GROUP BY project_id
), b AS (
  SELECT p.*,
         COALESCE(LEAST(100, GREATEST(0,
           (CURRENT_DATE - p.start_date)::float8 / NULLIF(p.planned_end_date - p.start_date, 0) * 100)), 100)
           AS planned_progress
  FROM dim_project p
)
SELECT b.project_id, b.project_name, b.program_id, b.program_name, b.manager_id, b.manager_name,
       b.status, b.start_date, b.planned_end_date, b.actual_end_date, b.planned_budget,
       COALESCE(t.total_tasks, 0) AS total_tasks,
       COALESCE(t.done_tasks, 0) AS done_tasks,
       COALESCE(t.overdue_tasks, 0) AS overdue_tasks,
       COALESCE(t.delayed_tasks, 0) AS delayed_tasks,
       ROUND(b.planned_progress::numeric, 1)::float8 AS planned_progress_pct,
       ROUND(COALESCE(t.actual_progress, 0)::numeric, 1)::float8 AS actual_progress_pct,
       ROUND((COALESCE(t.actual_progress, 0) - b.planned_progress)::numeric, 1)::float8 AS schedule_variance_pct,
       COALESCE(m.total_milestones, 0) AS total_milestones,
       COALESCE(m.achieved_milestones, 0) AS achieved_milestones,
       COALESCE(m.missed_milestones, 0) AS missed_milestones,
       COALESCE(m.upcoming_milestones, 0) AS upcoming_milestones,
       (b.status <> 'COMPLETED'
         AND (b.planned_end_date < CURRENT_DATE OR COALESCE(m.missed_milestones, 0) > 0)) AS is_delayed,
       CASE WHEN b.status <> 'COMPLETED' AND b.planned_end_date < CURRENT_DATE
            THEN (CURRENT_DATE - b.planned_end_date) ELSE 0 END AS days_past_planned_end,
       COALESCE(r.open_risks_and_issues, 0) AS open_risks_and_issues,
       COALESCE(r.open_issues, 0) AS open_issues,
       COALESCE(r.open_risk_exposure, 0) AS open_risk_exposure,
       COALESCE(r.high_priority_open_risks, 0) AS high_priority_open_risks,
       COALESCE(x.actual_spend, 0)::float8 AS actual_spend,
       (b.planned_budget - COALESCE(x.actual_spend, 0))::float8 AS remaining_budget,
       (b.planned_budget - COALESCE(x.actual_spend, 0))::float8 AS budget_variance,
       ROUND((100.0 * (b.planned_budget - COALESCE(x.actual_spend, 0))
              / NULLIF(b.planned_budget, 0))::numeric, 1)::float8 AS budget_variance_pct
FROM b
LEFT JOIN t ON t.project_id = b.project_id
LEFT JOIN m ON m.project_id = b.project_id
LEFT JOIN r ON r.project_id = b.project_id
LEFT JOIN x ON x.project_id = b.project_id;

CREATE OR REPLACE VIEW rpt_program_summary AS
SELECT program_id, program_name,
       COUNT(*)::int AS total_projects,
       COUNT(*) FILTER (WHERE status = 'ACTIVE')::int AS active_projects,
       COUNT(*) FILTER (WHERE status = 'COMPLETED')::int AS completed_projects,
       COUNT(*) FILTER (WHERE is_delayed)::int AS delayed_projects,
       ROUND((100.0 * COUNT(*) FILTER (WHERE status = 'COMPLETED') / NULLIF(COUNT(*), 0))::numeric, 1)::float8
         AS completion_rate_pct,
       ROUND((AVG(schedule_variance_pct) FILTER (WHERE status IN ('ACTIVE', 'ON_HOLD')))::numeric, 1)::float8
         AS avg_schedule_variance_pct,
       SUM(planned_budget)::float8 AS planned_budget,
       SUM(actual_spend)::float8 AS actual_spend
FROM rpt_project_metrics
GROUP BY program_id, program_name;

-- Only delivery staff (Project Managers and Team Members) are counted as resources.
CREATE OR REPLACE VIEW rpt_employee_utilization AS
SELECT e.employee_id, e.employee_name, e.role, e.job_title, e.department_id, e.department_name,
       COALESCE(SUM(a.allocation_percent) FILTER (WHERE a.is_current), 0)::int AS utilization_pct,
       (100 - COALESCE(SUM(a.allocation_percent) FILTER (WHERE a.is_current), 0))::int AS available_capacity_pct,
       (COALESCE(SUM(a.allocation_percent) FILTER (WHERE a.is_current), 0) > 100) AS is_over_allocated,
       COUNT(a.allocation_id) FILTER (WHERE a.is_current)::int AS current_allocations
FROM dim_employee e
LEFT JOIN fact_allocation a ON a.employee_id = e.employee_id
WHERE e.role IN ('PROJECT_MANAGER', 'TEAM_MEMBER')
GROUP BY e.employee_id, e.employee_name, e.role, e.job_title, e.department_id, e.department_name;

CREATE OR REPLACE VIEW rpt_department_summary AS
SELECT department_id, department_name,
       COUNT(*)::int AS employees,
       COUNT(*) FILTER (WHERE current_allocations > 0)::int AS allocated_employees,
       ROUND(AVG(utilization_pct)::numeric, 1)::float8 AS avg_utilization_pct,
       SUM(utilization_pct)::int AS total_allocated_pct,
       COUNT(*) FILTER (WHERE is_over_allocated)::int AS over_allocated_employees,
       SUM(available_capacity_pct) FILTER (WHERE available_capacity_pct > 0)::int AS available_capacity_pct_total
FROM rpt_employee_utilization
GROUP BY department_id, department_name;

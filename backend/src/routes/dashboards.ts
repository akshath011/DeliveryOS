import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { optionalId, query } from "../services/reportService";

const router = Router();
router.use(requireAuth);

type ProjectMetric = {
  project_id: number; project_name: string; program_name: string; status: string;
  planned_progress_pct: number; actual_progress_pct: number; schedule_variance_pct: number;
  overdue_tasks: number; delayed_tasks: number; missed_milestones: number; upcoming_milestones: number;
  is_delayed: boolean; days_past_planned_end: number; open_risk_exposure: number;
  high_priority_open_risks: number; actual_spend: number; planned_budget: number;
  remaining_budget: number; budget_variance: number; budget_variance_pct: number | null;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// "Why is this project listed?" Built only from measured numbers, never from a colour or label.
function reasonsFor(p: ProjectMetric): string[] {
  const reasons: string[] = [];
  if (p.days_past_planned_end > 0) reasons.push(`${plural(p.days_past_planned_end, "day")} past planned end`);
  if (p.missed_milestones > 0) reasons.push(`${plural(p.missed_milestones, "missed milestone")}`);
  if (p.overdue_tasks > 0) reasons.push(`${plural(p.overdue_tasks, "overdue task")}`);
  if (p.budget_variance < 0) reasons.push(`over budget by ${Math.abs(p.budget_variance_pct ?? 0)}%`);
  if (p.high_priority_open_risks > 0) reasons.push(`${plural(p.high_priority_open_risks, "high-priority open risk")}`);
  return reasons;
}

// Dashboard 1: Executive Portfolio. Optional filter: ?programId=
router.get("/executive", async (req, res) => {
  const programId = optionalId(req.query.programId);
  if (programId === false) { res.status(400).json({ error: "Invalid programId" }); return; }
  const where = "WHERE ($1::int IS NULL OR program_id = $1::int)";

  const [kpis] = await query(
    `SELECT COUNT(*)::int AS total_projects,
            COUNT(*) FILTER (WHERE status = 'ACTIVE')::int AS active_projects,
            COUNT(*) FILTER (WHERE status = 'COMPLETED')::int AS completed_projects,
            COUNT(*) FILTER (WHERE is_delayed)::int AS delayed_projects,
            COALESCE(ROUND((100.0 * COUNT(*) FILTER (WHERE status = 'COMPLETED') / NULLIF(COUNT(*), 0))::numeric, 1), 0)::float8 AS completion_rate_pct,
            ROUND((AVG(schedule_variance_pct) FILTER (WHERE status IN ('ACTIVE', 'ON_HOLD')))::numeric, 1)::float8 AS avg_schedule_variance_pct,
            ROUND((100.0 * (SUM(planned_budget) FILTER (WHERE status <> 'PLANNED') - SUM(actual_spend))
                   / NULLIF(SUM(planned_budget) FILTER (WHERE status <> 'PLANNED'), 0))::numeric, 1)::float8 AS budget_variance_pct,
            COUNT(*) FILTER (WHERE missed_milestones > 0)::int AS projects_with_missed_milestones
     FROM rpt_project_metrics ${where}`,
    programId,
  );
  const programs = await query("SELECT * FROM rpt_program_summary ORDER BY program_id");
  const projects = await query<ProjectMetric>(
    `SELECT * FROM rpt_project_metrics ${where} ORDER BY schedule_variance_pct ASC, project_id`,
    programId,
  );

  // A project needs attention if it is delayed, has overdue tasks, or has spent more than its budget.
  const attention = projects
    .filter((p) => p.status !== "COMPLETED" && p.status !== "PLANNED")
    .filter((p) => p.is_delayed || p.overdue_tasks > 0 || p.budget_variance < 0)
    .map((p) => ({ ...p, reasons: reasonsFor(p) }));

  res.json({ kpis, programs, attention });
});

// Dashboard 2: Project Delivery and Risk. Optional filter: ?projectId=
router.get("/delivery", async (req, res) => {
  const projectId = optionalId(req.query.projectId);
  if (projectId === false) { res.status(400).json({ error: "Invalid projectId" }); return; }
  const filter = (col: string) => `($1::int IS NULL OR ${col} = $1::int)`;

  const [kpis] = await query(
    `SELECT COALESCE(SUM(overdue_tasks), 0)::int AS overdue_tasks,
            COALESCE(SUM(delayed_tasks), 0)::int AS delayed_tasks,
            COALESCE(SUM(missed_milestones), 0)::int AS missed_milestones,
            COALESCE(SUM(upcoming_milestones), 0)::int AS upcoming_milestones,
            COALESCE(SUM(open_risks_and_issues), 0)::int AS open_risks_and_issues,
            COALESCE(SUM(high_priority_open_risks), 0)::int AS high_priority_open_risks,
            ROUND((AVG(schedule_variance_pct) FILTER (WHERE status IN ('ACTIVE', 'ON_HOLD')))::numeric, 1)::float8 AS avg_schedule_variance_pct
     FROM rpt_project_metrics WHERE status <> 'PLANNED' AND ${filter("project_id")}`,
    projectId,
  );
  const progress = await query(
    `SELECT project_id, project_name, status, planned_progress_pct, actual_progress_pct, schedule_variance_pct,
            total_tasks, overdue_tasks, delayed_tasks, missed_milestones, upcoming_milestones
     FROM rpt_project_metrics WHERE status <> 'PLANNED' AND ${filter("project_id")}
     ORDER BY schedule_variance_pct ASC, project_id`,
    projectId,
  );
  const milestones = await query(
    `SELECT m.milestone_id, m.project_id, p.project_name, m.milestone_name, m.target_date, m.status, m.is_missed, m.is_upcoming
     FROM fact_milestone m JOIN dim_project p ON p.project_id = m.project_id
     WHERE (m.is_missed OR m.is_upcoming) AND ${filter("m.project_id")}
     ORDER BY m.target_date, m.milestone_id LIMIT 50`,
    projectId,
  );
  const overdueTasks = await query(
    `SELECT t.task_id, t.project_id, p.project_name, t.title, t.assignee_name, t.due_date, t.days_overdue, t.percent_complete
     FROM fact_task t JOIN dim_project p ON p.project_id = t.project_id
     WHERE t.is_overdue AND ${filter("t.project_id")}
     ORDER BY t.days_overdue DESC, t.task_id LIMIT 15`,
    projectId,
  );
  const riskMatrix = await query(
    `SELECT probability, impact, COUNT(*)::int AS count FROM fact_risk
     WHERE status = 'OPEN' AND ${filter("project_id")} GROUP BY probability, impact ORDER BY probability, impact`,
    projectId,
  );
  const topRisks = await query(
    `SELECT r.risk_id, r.project_id, p.project_name, r.type, r.title, r.probability, r.impact, r.risk_score,
            r.is_high_priority, r.mitigation_status, r.owner_name
     FROM fact_risk r JOIN dim_project p ON p.project_id = r.project_id
     WHERE r.status = 'OPEN' AND ${filter("r.project_id")}
     ORDER BY r.risk_score DESC, r.risk_id LIMIT 10`,
    projectId,
  );
  const mitigation = await query(
    `SELECT mitigation_status, COUNT(*)::int AS count FROM fact_risk
     WHERE status = 'OPEN' AND ${filter("project_id")} GROUP BY mitigation_status ORDER BY mitigation_status`,
    projectId,
  );

  res.json({ kpis, progress, milestones, overdueTasks, riskMatrix, topRisks, mitigation });
});

// Dashboard 3: Resource and Financial. Optional filter: ?departmentId= (affects the people charts)
router.get("/resources", async (req, res) => {
  const departmentId = optionalId(req.query.departmentId);
  if (departmentId === false) { res.status(400).json({ error: "Invalid departmentId" }); return; }
  const where = "WHERE ($1::int IS NULL OR department_id = $1::int)";

  const [resourceKpis] = await query(
    `SELECT COUNT(*)::int AS resources,
            COALESCE(ROUND(AVG(utilization_pct)::numeric, 1), 0)::float8 AS avg_utilization_pct,
            COUNT(*) FILTER (WHERE is_over_allocated)::int AS over_allocated,
            COALESCE(SUM(available_capacity_pct) FILTER (WHERE available_capacity_pct > 0), 0)::int AS available_capacity_pct_total
     FROM rpt_employee_utilization ${where}`,
    departmentId,
  );
  const employees = await query(
    `SELECT * FROM rpt_employee_utilization ${where} ORDER BY utilization_pct DESC, employee_id`,
    departmentId,
  );
  const departments = await query("SELECT * FROM rpt_department_summary ORDER BY department_id");
  const [financeKpis] = await query(
    `SELECT COALESCE(SUM(planned_budget), 0)::float8 AS planned_budget,
            COALESCE(SUM(actual_spend), 0)::float8 AS actual_spend,
            COALESCE(SUM(remaining_budget), 0)::float8 AS remaining_budget,
            ROUND((100.0 * SUM(budget_variance) / NULLIF(SUM(planned_budget), 0))::numeric, 1)::float8 AS budget_variance_pct
     FROM rpt_project_metrics WHERE status <> 'PLANNED'`,
  );
  const budget = await query(
    `SELECT project_id, project_name, program_name, status, planned_budget, actual_spend, remaining_budget,
            budget_variance, budget_variance_pct
     FROM rpt_project_metrics WHERE status <> 'PLANNED' ORDER BY budget_variance_pct ASC, project_id`,
  );

  res.json({ resourceKpis, employees, departments, financeKpis, budget });
});

export default router;

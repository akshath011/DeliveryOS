export type ProjectMetric = {
  project_id: number
  project_name: string
  program_id: number
  program_name: string
  manager_name: string
  status: string
  planned_progress_pct: number
  actual_progress_pct: number
  schedule_variance_pct: number
  total_tasks: number
  overdue_tasks: number
  delayed_tasks: number
  missed_milestones: number
  upcoming_milestones: number
  is_delayed: boolean
  days_past_planned_end: number
  open_risk_exposure: number
  high_priority_open_risks: number
  planned_budget: number
  actual_spend: number
  remaining_budget: number
  budget_variance: number
  budget_variance_pct: number | null
}

export type AttentionRow = ProjectMetric & { reasons: string[] }

export type ProgramSummary = {
  program_id: number
  program_name: string
  total_projects: number
  active_projects: number
  completed_projects: number
  delayed_projects: number
  completion_rate_pct: number
  avg_schedule_variance_pct: number | null
  planned_budget: number
  actual_spend: number
}

export type ExecutiveData = {
  kpis: {
    total_projects: number
    active_projects: number
    completed_projects: number
    delayed_projects: number
    completion_rate_pct: number
    avg_schedule_variance_pct: number | null
    budget_variance_pct: number | null
    projects_with_missed_milestones: number
  }
  programs: ProgramSummary[]
  attention: AttentionRow[]
}

export type DeliveryData = {
  kpis: {
    overdue_tasks: number
    delayed_tasks: number
    missed_milestones: number
    upcoming_milestones: number
    open_risks_and_issues: number
    high_priority_open_risks: number
    avg_schedule_variance_pct: number | null
  }
  progress: ProjectMetric[]
  milestones: {
    milestone_id: number
    project_name: string
    milestone_name: string
    target_date: string
    status: string
    is_missed: boolean
    is_upcoming: boolean
  }[]
  overdueTasks: {
    task_id: number
    project_name: string
    title: string
    assignee_name: string | null
    due_date: string
    days_overdue: number
    percent_complete: number
  }[]
  riskMatrix: { probability: number; impact: number; count: number }[]
  topRisks: {
    risk_id: number
    project_name: string
    type: string
    title: string
    probability: number
    impact: number
    risk_score: number
    is_high_priority: boolean
    mitigation_status: string
    owner_name: string | null
  }[]
  mitigation: { mitigation_status: string; count: number }[]
}

export type EmployeeUtilization = {
  employee_id: number
  employee_name: string
  role: string
  department_id: number
  department_name: string
  utilization_pct: number
  available_capacity_pct: number
  is_over_allocated: boolean
  current_allocations: number
}

export type DepartmentSummary = {
  department_id: number
  department_name: string
  employees: number
  allocated_employees: number
  avg_utilization_pct: number
  total_allocated_pct: number
  over_allocated_employees: number
  available_capacity_pct_total: number | null
}

export type ResourcesData = {
  resourceKpis: { resources: number; avg_utilization_pct: number; over_allocated: number; available_capacity_pct_total: number }
  employees: EmployeeUtilization[]
  departments: DepartmentSummary[]
  financeKpis: { planned_budget: number; actual_spend: number; remaining_budget: number; budget_variance_pct: number | null }
  budget: ProjectMetric[]
}

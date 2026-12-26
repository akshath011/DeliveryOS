import { useState } from "react"
import { Link } from "react-router-dom"
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Badge, Field, inputClass } from "@/components/common"
import { KpiCard, Loading, Section, Th, chartColors, rowClass, tableClass, theadClass } from "@/components/dashboard"
import { useApi } from "@/hooks/useApi"
import type { Program } from "@/types"
import type { AttentionRow, ExecutiveData } from "@/types/dashboards"
import { formatCompactMoney, formatPct, formatSigned, projectStatusLabel } from "@/utils/format"
import type { ProjectStatus } from "@/types"

type SortKey = "project_name" | "schedule_variance_pct" | "overdue_tasks" | "missed_milestones" | "budget_variance_pct" | "open_risk_exposure"

export default function ExecutivePage() {
  const [programId, setProgramId] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("schedule_variance_pct")
  const [asc, setAsc] = useState(true)
  const { data, error, loading } = useApi<ExecutiveData>("/dashboards/executive", { programId: programId || undefined })
  const { data: programList } = useApi<{ programs: Program[] }>("/programs")

  const sorted: AttentionRow[] = [...(data?.attention ?? [])].sort((a, b) => {
    const x = a[sortKey] ?? 0
    const y = b[sortKey] ?? 0
    const result = typeof x === "string" ? x.localeCompare(String(y)) : Number(x) - Number(y)
    return asc ? result : -result
  })

  const sortBy = (key: SortKey) => {
    if (key === sortKey) setAsc(!asc)
    else {
      setSortKey(key)
      setAsc(true)
    }
  }
  const header = (key: SortKey, label: string, right = false) => (
    <Th right={right}>
      <button className="font-semibold uppercase" onClick={() => sortBy(key)}>
        {label} {sortKey === key ? (asc ? "▲" : "▼") : ""}
      </button>
    </Th>
  )

  const k = data?.kpis

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Executive Portfolio</h1>
          <p className="text-sm text-slate-600">Where is delivery on plan, and which projects need a decision this week?</p>
        </div>
        <div className="w-64">
          <Field label="Program">
            <select className={inputClass} value={programId} onChange={(e) => setProgramId(e.target.value)}>
              <option value="">All programs</option>
              {programList?.programs.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      <Loading loading={loading && !data} error={error} />

      {k && (
        <>
          <div className="grid gap-3 md:grid-cols-4">
            <KpiCard label="Total projects" value={k.total_projects} />
            <KpiCard label="Active projects" value={k.active_projects} />
            <KpiCard label="Completed projects" value={k.completed_projects} />
            <KpiCard label="Delayed projects" value={k.delayed_projects} hint="Not complete, and past planned end or a milestone missed" />
            <KpiCard label="Completion rate" value={formatPct(k.completion_rate_pct)} hint="Completed projects divided by all projects" />
            <KpiCard label="Schedule variance" value={`${formatSigned(k.avg_schedule_variance_pct)} pts`} hint="Average actual minus planned progress, active projects" />
            <KpiCard label="Budget variance" value={formatPct(k.budget_variance_pct)} hint="Planned budget minus spend, as % of planned" />
            <KpiCard label="Projects with a missed milestone" value={k.projects_with_missed_milestones} />
          </div>

          <Section
            title="Schedule variance by program"
            caption="Average of actual progress minus planned progress, in percentage points. Bars below zero are behind plan."
          >
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.programs} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="program_name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => [`${formatSigned(Number(v))} pts`, "Schedule variance"]} />
                  <ReferenceLine y={0} stroke="#334155" />
                  <Bar dataKey="avg_schedule_variance_pct" name="Schedule variance" fill={chartColors.dark} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Section>

          <Section title="Program performance" caption="All programs, regardless of the filter above.">
            <div className="overflow-x-auto">
              <table className={tableClass}>
                <thead className={theadClass}>
                  <tr>
                    <Th>Program</Th><Th right>Projects</Th><Th right>Active</Th><Th right>Completed</Th>
                    <Th right>Delayed</Th><Th right>Completion rate</Th><Th right>Schedule variance</Th>
                    <Th right>Planned budget</Th><Th right>Actual spend</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.programs.map((p) => (
                    <tr key={p.program_id} className={rowClass}>
                      <td className="px-3 py-2 font-medium">{p.program_name}</td>
                      <td className="px-3 py-2 text-right">{p.total_projects}</td>
                      <td className="px-3 py-2 text-right">{p.active_projects}</td>
                      <td className="px-3 py-2 text-right">{p.completed_projects}</td>
                      <td className="px-3 py-2 text-right">{p.delayed_projects}</td>
                      <td className="px-3 py-2 text-right">{formatPct(p.completion_rate_pct)}</td>
                      <td className="px-3 py-2 text-right">{formatSigned(p.avg_schedule_variance_pct)} pts</td>
                      <td className="px-3 py-2 text-right">{formatCompactMoney(p.planned_budget)}</td>
                      <td className="px-3 py-2 text-right">{formatCompactMoney(p.actual_spend)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section
            title="Projects requiring attention"
            caption="Listed when a project is delayed, has overdue tasks, or has spent more than its budget. Click a column heading to sort. The last column states the measured reason."
          >
            <div className="overflow-x-auto">
              <table className={tableClass}>
                <thead className={theadClass}>
                  <tr>
                    {header("project_name", "Project")}
                    <Th>Program</Th>
                    {header("schedule_variance_pct", "Schedule var.", true)}
                    {header("overdue_tasks", "Overdue tasks", true)}
                    {header("missed_milestones", "Missed milestones", true)}
                    {header("budget_variance_pct", "Budget var. %", true)}
                    {header("open_risk_exposure", "Risk exposure", true)}
                    <Th>Why listed</Th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.length === 0 && (
                    <tr><td className="px-3 py-4 text-slate-500" colSpan={8}>No projects meet these conditions.</td></tr>
                  )}
                  {sorted.map((p) => (
                    <tr key={p.project_id} className={rowClass}>
                      <td className="px-3 py-2 font-medium">
                        <Link className="text-blue-800 hover:underline" to={`/projects/${p.project_id}`}>{p.project_name}</Link>{" "}
                        <Badge>{projectStatusLabel[p.status as ProjectStatus] ?? p.status}</Badge>
                      </td>
                      <td className="px-3 py-2">{p.program_name}</td>
                      <td className="px-3 py-2 text-right">{formatSigned(p.schedule_variance_pct)}</td>
                      <td className="px-3 py-2 text-right">{p.overdue_tasks}</td>
                      <td className="px-3 py-2 text-right">{p.missed_milestones}</td>
                      <td className="px-3 py-2 text-right">{formatPct(p.budget_variance_pct)}</td>
                      <td className="px-3 py-2 text-right">{p.open_risk_exposure}</td>
                      <td className="px-3 py-2 text-slate-700">{p.reasons.join("; ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </div>
  )
}

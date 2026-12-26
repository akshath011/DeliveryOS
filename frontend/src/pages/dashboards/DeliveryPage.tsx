import { useState } from "react"
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Badge, Field, Flag, inputClass } from "@/components/common"
import { KpiCard, Loading, Section, Th, chartColors, rowClass, tableClass, theadClass } from "@/components/dashboard"
import { useApi } from "@/hooks/useApi"
import type { Project } from "@/types"
import type { DeliveryData } from "@/types/dashboards"
import { formatDate, formatPct, formatSigned } from "@/utils/format"

const mitigationLabel: Record<string, string> = { NOT_STARTED: "Not started", IN_PROGRESS: "In progress", DONE: "Done" }

function RiskMatrix({ cells }: { cells: DeliveryData["riskMatrix"] }) {
  const counts = new Map(cells.map((c) => [`${c.probability}-${c.impact}`, c.count]))
  const max = Math.max(1, ...cells.map((c) => c.count))
  const levels = [1, 2, 3, 4, 5]
  return (
    <div className="inline-block">
      <div className="flex">
        <div className="mr-2 flex flex-col justify-around text-xs text-slate-500">
          {[...levels].reverse().map((i) => (
            <span key={i} className="h-10 leading-10">Impact {i}</span>
          ))}
        </div>
        <div>
          {[...levels].reverse().map((impact) => (
            <div key={impact} className="flex">
              {levels.map((probability) => {
                const count = counts.get(`${probability}-${impact}`) ?? 0
                const strength = count / max
                return (
                  <div
                    key={probability}
                    title={`Probability ${probability} x impact ${impact} = score ${probability * impact}: ${count} open`}
                    className="flex h-10 w-14 items-center justify-center border border-white text-sm font-semibold"
                    style={{
                      backgroundColor: count === 0 ? "#f1f5f9" : `rgba(29, 78, 216, ${0.2 + 0.8 * strength})`,
                      color: strength > 0.45 ? "#ffffff" : "#0f172a",
                    }}
                  >
                    {count || ""}
                  </div>
                )
              })}
            </div>
          ))}
          <div className="mt-1 flex">
            {levels.map((p) => (
              <span key={p} className="w-14 text-center text-xs text-slate-500">Prob. {p}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function DeliveryPage() {
  const [projectId, setProjectId] = useState("")
  const { data, error, loading } = useApi<DeliveryData>("/dashboards/delivery", { projectId: projectId || undefined })
  const { data: projectList } = useApi<{ projects: Project[] }>("/projects")
  const k = data?.kpis

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Project Delivery and Risk</h1>
          <p className="text-sm text-slate-600">What is behind plan, what is coming up, and which risks need action?</p>
        </div>
        <div className="w-72">
          <Field label="Project">
            <select className={inputClass} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">All projects</option>
              {projectList?.projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      <Loading loading={loading && !data} error={error} />

      {k && data && (
        <>
          <div className="grid gap-3 md:grid-cols-4">
            <KpiCard label="Overdue tasks" value={k.overdue_tasks} hint="Due date passed, not done" />
            <KpiCard label="Delayed tasks" value={k.delayed_tasks} hint="Overdue, or finished after the due date" />
            <KpiCard label="Missed milestones" value={k.missed_milestones} />
            <KpiCard label="Upcoming milestones" value={k.upcoming_milestones} hint="Due in the next 30 days" />
            <KpiCard label="Open risks and issues" value={k.open_risks_and_issues} />
            <KpiCard label="High-priority open risks" value={k.high_priority_open_risks} hint="Probability x impact of 15 or more" />
            <KpiCard label="Schedule variance" value={`${formatSigned(k.avg_schedule_variance_pct)} pts`} hint="Average, active projects" />
          </div>

          <Section
            title="Planned versus actual progress"
            caption="Planned progress is the share of the planned dates that has passed. Actual progress is the average percent complete of the tasks."
          >
            <div style={{ height: Math.max(220, data.progress.length * 44) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.progress} layout="vertical" margin={{ top: 8, right: 24, left: 16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="project_name" width={190} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />
                  <Legend />
                  <Bar dataKey="planned_progress_pct" name="Planned %" fill={chartColors.light} />
                  <Bar dataKey="actual_progress_pct" name="Actual %" fill={chartColors.dark} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className={tableClass}>
                <thead className={theadClass}>
                  <tr>
                    <Th>Project</Th><Th right>Planned</Th><Th right>Actual</Th><Th right>Schedule var.</Th>
                    <Th right>Overdue tasks</Th><Th right>Missed milestones</Th><Th right>Upcoming milestones</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.progress.map((p) => (
                    <tr key={p.project_id} className={rowClass}>
                      <td className="px-3 py-2 font-medium">{p.project_name}</td>
                      <td className="px-3 py-2 text-right">{formatPct(p.planned_progress_pct)}</td>
                      <td className="px-3 py-2 text-right">{formatPct(p.actual_progress_pct)}</td>
                      <td className="px-3 py-2 text-right">{formatSigned(p.schedule_variance_pct)}</td>
                      <td className="px-3 py-2 text-right">{p.overdue_tasks}</td>
                      <td className="px-3 py-2 text-right">{p.missed_milestones}</td>
                      <td className="px-3 py-2 text-right">{p.upcoming_milestones}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Milestones: missed and upcoming" caption="Missed: target date passed and not achieved. Upcoming: due within 30 days.">
              <div className="overflow-x-auto">
                <table className={tableClass}>
                  <thead className={theadClass}>
                    <tr><Th>Milestone</Th><Th>Project</Th><Th>Target</Th><Th>Flag</Th></tr>
                  </thead>
                  <tbody>
                    {data.milestones.length === 0 && (
                      <tr><td className="px-3 py-4 text-slate-500" colSpan={4}>None.</td></tr>
                    )}
                    {data.milestones.map((m) => (
                      <tr key={m.milestone_id} className={rowClass}>
                        <td className="px-3 py-2 font-medium">{m.milestone_name}</td>
                        <td className="px-3 py-2">{m.project_name}</td>
                        <td className="px-3 py-2">{formatDate(m.target_date)}</td>
                        <td className="px-3 py-2"><Flag>{m.is_missed ? "Missed" : "Upcoming"}</Flag></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>

            <Section title="Most overdue tasks" caption="The 15 tasks that have been overdue the longest.">
              <div className="overflow-x-auto">
                <table className={tableClass}>
                  <thead className={theadClass}>
                    <tr><Th>Task</Th><Th>Project</Th><Th>Assignee</Th><Th right>Days overdue</Th><Th right>% done</Th></tr>
                  </thead>
                  <tbody>
                    {data.overdueTasks.length === 0 && (
                      <tr><td className="px-3 py-4 text-slate-500" colSpan={5}>None.</td></tr>
                    )}
                    {data.overdueTasks.map((t) => (
                      <tr key={t.task_id} className={rowClass}>
                        <td className="px-3 py-2 font-medium">{t.title}</td>
                        <td className="px-3 py-2">{t.project_name}</td>
                        <td className="px-3 py-2">{t.assignee_name ?? "Unassigned"}</td>
                        <td className="px-3 py-2 text-right">{t.days_overdue}</td>
                        <td className="px-3 py-2 text-right">{t.percent_complete}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Section
              title="Risk matrix (open items)"
              caption="Each cell counts open risks and issues at that probability and impact. A darker cell has more items. Score = probability x impact."
            >
              <RiskMatrix cells={data.riskMatrix} />
              <div className="flex flex-wrap gap-2 pt-2 text-sm">
                <span className="text-slate-600">Mitigation progress of open items:</span>
                {["NOT_STARTED", "IN_PROGRESS", "DONE"].map((s) => (
                  <Badge key={s}>
                    {mitigationLabel[s]}: {data.mitigation.find((m) => m.mitigation_status === s)?.count ?? 0}
                  </Badge>
                ))}
              </div>
            </Section>

            <Section title="Top 10 open risks by score" caption="High priority means a score of 15 or more.">
              <div className="overflow-x-auto">
                <table className={tableClass}>
                  <thead className={theadClass}>
                    <tr><Th>Risk</Th><Th>Project</Th><Th right>P</Th><Th right>I</Th><Th right>Score</Th><Th>Mitigation</Th></tr>
                  </thead>
                  <tbody>
                    {data.topRisks.map((r) => (
                      <tr key={r.risk_id} className={rowClass}>
                        <td className="px-3 py-2 font-medium">{r.title} {r.type === "ISSUE" && <Badge>Issue</Badge>}</td>
                        <td className="px-3 py-2">{r.project_name}</td>
                        <td className="px-3 py-2 text-right">{r.probability}</td>
                        <td className="px-3 py-2 text-right">{r.impact}</td>
                        <td className="px-3 py-2 text-right font-semibold">{r.risk_score}</td>
                        <td className="px-3 py-2">{mitigationLabel[r.mitigation_status] ?? r.mitigation_status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          </div>
        </>
      )}
    </div>
  )
}

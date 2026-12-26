import { useState } from "react"
import { Bar, BarChart, CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Field, Flag, inputClass } from "@/components/common"
import { KpiCard, Loading, Section, Th, chartColors, rowClass, tableClass, theadClass } from "@/components/dashboard"
import { useApi } from "@/hooks/useApi"
import type { ResourcesData } from "@/types/dashboards"
import { formatCompactMoney, formatMoney, formatPct, formatSigned } from "@/utils/format"

export default function ResourcesPage() {
  const [departmentId, setDepartmentId] = useState("")
  const { data, error, loading } = useApi<ResourcesData>("/dashboards/resources", { departmentId: departmentId || undefined })
  const r = data?.resourceKpis
  const f = data?.financeKpis

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Resource and Financial</h1>
          <p className="text-sm text-slate-600">Who is over or under used, and is spend within budget?</p>
        </div>
        <div className="w-64">
          <Field label="Department (people charts)">
            <select className={inputClass} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">All departments</option>
              {data?.departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      <Loading loading={loading && !data} error={error} />

      {r && f && data && (
        <>
          <div className="grid gap-3 md:grid-cols-4">
            <KpiCard label="Resources" value={r.resources} hint="Project managers and team members" />
            <KpiCard label="Average utilization" value={formatPct(r.avg_utilization_pct)} hint="Sum of current allocation per person" />
            <KpiCard label="Over-allocated people" value={r.over_allocated} hint="Utilization above 100%" />
            <KpiCard label="Available capacity" value={`${(r.available_capacity_pct_total / 100).toFixed(1)} FTE`} hint="Unused capacity of people below 100%" />
            <KpiCard label="Planned budget" value={formatMoney(f.planned_budget)} hint="Projects that have started" />
            <KpiCard label="Actual expenditure" value={formatMoney(f.actual_spend)} />
            <KpiCard label="Remaining budget" value={formatMoney(f.remaining_budget)} />
            <KpiCard label="Budget variance" value={formatPct(f.budget_variance_pct)} hint="Planned minus actual, as % of planned" />
          </div>

          <Section
            title="Utilization by person"
            caption="Utilization is the sum of a person's current allocations. The line marks 100%. Bars past it are over-allocated."
          >
            <div style={{ height: Math.max(240, data.employees.length * 30) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.employees} layout="vertical" margin={{ top: 8, right: 24, left: 16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 140]} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="employee_name" width={150} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <ReferenceLine x={100} stroke="#334155" strokeDasharray="4 2" />
                  <Bar dataKey="utilization_pct" name="Utilization %" fill={chartColors.dark} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Section>

          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Department-wise allocation" caption="Average utilization and number of over-allocated people per department.">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.departments} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="department_name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => `${v}%`} />
                    <ReferenceLine y={100} stroke="#334155" strokeDasharray="4 2" />
                    <Bar dataKey="avg_utilization_pct" name="Average utilization %" fill={chartColors.mid} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto">
                <table className={tableClass}>
                  <thead className={theadClass}>
                    <tr><Th>Department</Th><Th right>People</Th><Th right>Avg util.</Th><Th right>Over-allocated</Th></tr>
                  </thead>
                  <tbody>
                    {data.departments.map((d) => (
                      <tr key={d.department_id} className={rowClass}>
                        <td className="px-3 py-2 font-medium">{d.department_name}</td>
                        <td className="px-3 py-2 text-right">{d.employees}</td>
                        <td className="px-3 py-2 text-right">{formatPct(d.avg_utilization_pct)}</td>
                        <td className="px-3 py-2 text-right">{d.over_allocated_employees}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>

            <Section title="Capacity by person" caption="Available capacity is 100% minus utilization. A negative number means over-allocated.">
              <div className="max-h-96 overflow-auto">
                <table className={tableClass}>
                  <thead className={theadClass}>
                    <tr><Th>Person</Th><Th>Department</Th><Th right>Utilization</Th><Th right>Available</Th><Th /></tr>
                  </thead>
                  <tbody>
                    {data.employees.map((e) => (
                      <tr key={e.employee_id} className={rowClass}>
                        <td className="px-3 py-2 font-medium">{e.employee_name}</td>
                        <td className="px-3 py-2">{e.department_name}</td>
                        <td className="px-3 py-2 text-right">{e.utilization_pct}%</td>
                        <td className="px-3 py-2 text-right">{formatSigned(e.available_capacity_pct, 0)}%</td>
                        <td className="px-3 py-2">{e.is_over_allocated && <Flag>Over 100%</Flag>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          </div>

          <Section title="Budget by project" caption="Planned budget against actual expenditure for projects that have started. Amounts in INR.">
            <div style={{ height: Math.max(240, data.budget.length * 44) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.budget} layout="vertical" margin={{ top: 8, right: 24, left: 16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tickFormatter={(v) => formatCompactMoney(Number(v))} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="project_name" width={190} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => formatMoney(Number(v))} />
                  <Legend />
                  <Bar dataKey="planned_budget" name="Planned budget" fill={chartColors.light} />
                  <Bar dataKey="actual_spend" name="Actual expenditure" fill={chartColors.dark} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className={tableClass}>
                <thead className={theadClass}>
                  <tr>
                    <Th>Project</Th><Th right>Planned</Th><Th right>Actual</Th><Th right>Remaining</Th>
                    <Th right>Variance</Th><Th right>Variance %</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.budget.map((b) => (
                    <tr key={b.project_id} className={rowClass}>
                      <td className="px-3 py-2 font-medium">{b.project_name}</td>
                      <td className="px-3 py-2 text-right">{formatMoney(b.planned_budget)}</td>
                      <td className="px-3 py-2 text-right">{formatMoney(b.actual_spend)}</td>
                      <td className="px-3 py-2 text-right">{formatMoney(b.remaining_budget)}</td>
                      <td className="px-3 py-2 text-right">{formatMoney(b.budget_variance)}</td>
                      <td className="px-3 py-2 text-right">{formatPct(b.budget_variance_pct)}</td>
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

import { useCallback, useEffect, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { Badge, Btn, Card, Field, Notice, inputClass } from "@/components/common"
import { useAuth } from "@/context/AuthContext"
import { api, errorMessage } from "@/services/api"
import type { Employee, Program, Project, ProjectStatus } from "@/types"
import { formatDate, formatMoney, projectStatusLabel, todayIso } from "@/utils/format"

const emptyForm = { name: "", programId: "", managerId: "", startDate: todayIso(), plannedEndDate: "", plannedBudget: "", status: "PLANNED" }

export default function ProjectsPage() {
  const { canEdit } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [managers, setManagers] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ projects: Project[] }>("/projects")
      setProjects(res.data.projects)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // The dropdowns are only needed when the person is allowed to create a project.
  useEffect(() => {
    if (!canEdit) return
    api.get<{ programs: Program[] }>("/programs").then((r) => setPrograms(r.data.programs)).catch(() => {})
    api
      .get<{ employees: Employee[] }>("/employees")
      .then((r) => setManagers(r.data.employees.filter((e) => e.role === "PROJECT_MANAGER" || e.role === "PROGRAM_MANAGER")))
      .catch(() => {})
  }, [canEdit])

  const set = (key: keyof typeof emptyForm) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })

  const onCreate = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    setSaving(true)
    try {
      await api.post("/projects", {
        name: form.name,
        programId: Number(form.programId),
        managerId: Number(form.managerId),
        startDate: form.startDate,
        plannedEndDate: form.plannedEndDate,
        plannedBudget: Number(form.plannedBudget),
        status: form.status as ProjectStatus,
      })
      setForm(emptyForm)
      setShowForm(false)
      await load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Projects</h1>
        {canEdit && (
          <Btn onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "New project"}</Btn>
        )}
      </div>

      <Notice message={error} />

      {showForm && (
        <Card>
          <form onSubmit={onCreate} className="grid gap-3 md:grid-cols-3">
            <Field label="Project name">
              <input className={inputClass} value={form.name} onChange={set("name")} required />
            </Field>
            <Field label="Program">
              <select className={inputClass} value={form.programId} onChange={set("programId")} required>
                <option value="">Select...</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Project manager">
              <select className={inputClass} value={form.managerId} onChange={set("managerId")} required>
                <option value="">Select...</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Start date">
              <input className={inputClass} type="date" value={form.startDate} onChange={set("startDate")} required />
            </Field>
            <Field label="Planned end date">
              <input className={inputClass} type="date" value={form.plannedEndDate} onChange={set("plannedEndDate")} required />
            </Field>
            <Field label="Planned budget (INR)">
              <input className={inputClass} type="number" min="0" value={form.plannedBudget} onChange={set("plannedBudget")} required />
            </Field>
            <Field label="Status">
              <select className={inputClass} value={form.status} onChange={set("status")}>
                {(Object.keys(projectStatusLabel) as ProjectStatus[]).map((s) => (
                  <option key={s} value={s}>{projectStatusLabel[s]}</option>
                ))}
              </select>
            </Field>
            <div className="flex items-end">
              <Btn type="submit" disabled={saving}>{saving ? "Saving..." : "Create project"}</Btn>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-4 py-3">Project</th>
              <th className="px-4 py-3">Program</th>
              <th className="px-4 py-3">Manager</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Start</th>
              <th className="px-4 py-3">Planned end</th>
              <th className="px-4 py-3 text-right">Budget</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td className="px-4 py-6 text-slate-500" colSpan={7}>Loading...</td></tr>
            )}
            {!loading && projects.length === 0 && (
              <tr><td className="px-4 py-6 text-slate-500" colSpan={7}>No projects yet.</td></tr>
            )}
            {projects.map((p) => (
              <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">
                  <Link className="text-blue-800 hover:underline" to={`/projects/${p.id}`}>{p.name}</Link>
                </td>
                <td className="px-4 py-3">{p.program.name}</td>
                <td className="px-4 py-3">{p.manager.name}</td>
                <td className="px-4 py-3"><Badge>{projectStatusLabel[p.status]}</Badge></td>
                <td className="px-4 py-3">{formatDate(p.startDate)}</td>
                <td className="px-4 py-3">{formatDate(p.plannedEndDate)}</td>
                <td className="px-4 py-3 text-right">{formatMoney(p.plannedBudget)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

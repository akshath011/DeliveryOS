import { useCallback, useEffect, useState, type FormEvent } from "react"
import { Link, useParams } from "react-router-dom"
import { Badge, Btn, Card, Field, Flag, Notice, inputClass } from "@/components/common"
import { useAuth } from "@/context/AuthContext"
import { api, errorMessage } from "@/services/api"
import type { Employee, Milestone, Project, ProjectStatus, Task, TaskStatus } from "@/types"
import {
  formatDate, formatMoney, isOverdue, milestoneFlag, projectStatusLabel, taskStatusLabel, todayIso,
} from "@/utils/format"

type Tab = "tasks" | "milestones"

export default function ProjectDetailPage() {
  const { id } = useParams()
  const { user, canEdit } = useAuth()
  const [project, setProject] = useState<Project | null>(null)
  const [employees, setEmployees] = useState<Employee[]>([])
  const [tab, setTab] = useState<Tab>("tasks")
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ project: Project }>(`/projects/${id}`)
      setProject(res.data.project)
      setError("")
    } catch (err) {
      setError(errorMessage(err))
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!canEdit) return
    api.get<{ employees: Employee[] }>("/employees").then((r) => setEmployees(r.data.employees)).catch(() => {})
  }, [canEdit])

  const changeStatus = async (status: ProjectStatus) => {
    try {
      await api.patch(`/projects/${id}`, { status })
      await load()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (!project) {
    return (
      <div className="space-y-3">
        <Link className="text-sm text-blue-800 hover:underline" to="/projects">&larr; All projects</Link>
        {error ? <Notice message={error} /> : <p className="text-slate-600">Loading...</p>}
      </div>
    )
  }

  const tasks = project.tasks ?? []
  const milestones = project.milestones ?? []

  return (
    <div className="space-y-4">
      <Link className="text-sm text-blue-800 hover:underline" to="/projects">&larr; All projects</Link>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{project.name}</h1>
            <p className="text-sm text-slate-600">{project.program.name} &middot; Manager: {project.manager.name}</p>
          </div>
          {canEdit ? (
            <Field label="Status">
              <select className={inputClass} value={project.status} onChange={(e) => changeStatus(e.target.value as ProjectStatus)}>
                {(Object.keys(projectStatusLabel) as ProjectStatus[]).map((s) => (
                  <option key={s} value={s}>{projectStatusLabel[s]}</option>
                ))}
              </select>
            </Field>
          ) : (
            <Badge>{projectStatusLabel[project.status]}</Badge>
          )}
        </div>
        <dl className="grid gap-3 text-sm md:grid-cols-4">
          <div><dt className="text-slate-500">Start</dt><dd className="font-medium">{formatDate(project.startDate)}</dd></div>
          <div><dt className="text-slate-500">Planned end</dt><dd className="font-medium">{formatDate(project.plannedEndDate)}</dd></div>
          <div><dt className="text-slate-500">Actual end</dt><dd className="font-medium">{formatDate(project.actualEndDate)}</dd></div>
          <div><dt className="text-slate-500">Planned budget</dt><dd className="font-medium">{formatMoney(project.plannedBudget)}</dd></div>
        </dl>
      </Card>

      <Notice message={error} />

      <div className="flex gap-2 border-b border-slate-200">
        {(["tasks", "milestones"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${
              tab === t ? "border-blue-700 text-blue-800" : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            {t === "tasks" ? `Tasks (${tasks.length})` : `Milestones (${milestones.length})`}
          </button>
        ))}
      </div>

      {tab === "tasks" ? (
        <TasksTab
          projectId={project.id}
          tasks={tasks}
          employees={employees}
          canEdit={canEdit}
          userId={user?.id ?? 0}
          onChanged={load}
          onError={setError}
        />
      ) : (
        <MilestonesTab projectId={project.id} milestones={milestones} canEdit={canEdit} onChanged={load} onError={setError} />
      )}
    </div>
  )
}

type TabProps = { projectId: number; canEdit: boolean; onChanged: () => Promise<void>; onError: (m: string) => void }

function TasksTab({
  projectId, tasks, employees, canEdit, userId, onChanged, onError,
}: TabProps & { tasks: Task[]; employees: Employee[]; userId: number }) {
  const [title, setTitle] = useState("")
  const [assigneeId, setAssigneeId] = useState("")
  const [dueDate, setDueDate] = useState("")

  const addTask = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await api.post(`/projects/${projectId}/tasks`, {
        title, dueDate, assigneeId: assigneeId ? Number(assigneeId) : null,
      })
      setTitle(""); setAssigneeId(""); setDueDate("")
      await onChanged()
    } catch (err) {
      onError(errorMessage(err))
    }
  }

  return (
    <div className="space-y-4">
      {canEdit && (
        <Card>
          <form onSubmit={addTask} className="grid gap-3 md:grid-cols-4">
            <Field label="New task">
              <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} required />
            </Field>
            <Field label="Assignee">
              <select className={inputClass} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                <option value="">Unassigned</option>
                {employees.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Due date">
              <input className={inputClass} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
            </Field>
            <div className="flex items-end"><Btn type="submit">Add task</Btn></div>
          </form>
        </Card>
      )}
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-4 py-3">Task</th>
              <th className="px-4 py-3">Assignee</th>
              <th className="px-4 py-3">Due</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">% complete</th>
              <th className="px-4 py-3">Flag</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 && (
              <tr><td className="px-4 py-6 text-slate-500" colSpan={7}>No tasks yet.</td></tr>
            )}
            {tasks.map((t) => (
              <TaskRow
                key={`${t.id}-${t.status}-${t.percentComplete}`}
                task={t}
                editable={canEdit || t.assigneeId === userId}
                onChanged={onChanged}
                onError={onError}
              />
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

function TaskRow({
  task, editable, onChanged, onError,
}: { task: Task; editable: boolean; onChanged: () => Promise<void>; onError: (m: string) => void }) {
  const [status, setStatus] = useState<TaskStatus>(task.status)
  const [percent, setPercent] = useState(String(task.percentComplete))
  const [saving, setSaving] = useState(false)
  const changed = status !== task.status || Number(percent) !== task.percentComplete

  const save = async () => {
    setSaving(true)
    try {
      await api.patch(`/tasks/${task.id}`, { status, percentComplete: Number(percent) })
      await onChanged()
    } catch (err) {
      onError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <tr className="border-b border-slate-100">
      <td className="px-4 py-3 font-medium">{task.title}</td>
      <td className="px-4 py-3">{task.assignee?.name ?? "Unassigned"}</td>
      <td className="px-4 py-3">{formatDate(task.dueDate)}</td>
      <td className="px-4 py-3">
        {editable ? (
          <select
            className={`${inputClass} w-36`}
            value={status}
            onChange={(e) => {
              const s = e.target.value as TaskStatus
              setStatus(s)
              if (s === "DONE") setPercent("100")
            }}
          >
            {(Object.keys(taskStatusLabel) as TaskStatus[]).map((s) => (
              <option key={s} value={s}>{taskStatusLabel[s]}</option>
            ))}
          </select>
        ) : (
          <Badge>{taskStatusLabel[task.status]}</Badge>
        )}
      </td>
      <td className="px-4 py-3">
        {editable ? (
          <input
            className={`${inputClass} w-24`}
            type="number" min="0" max="100"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
          />
        ) : (
          `${task.percentComplete}%`
        )}
      </td>
      <td className="px-4 py-3">{isOverdue(task.dueDate, task.status) && <Flag>Overdue</Flag>}</td>
      <td className="px-4 py-3 text-right">
        {editable && <Btn disabled={!changed || saving} onClick={save}>{saving ? "Saving..." : "Save"}</Btn>}
      </td>
    </tr>
  )
}

function MilestonesTab({
  projectId, milestones, canEdit, onChanged, onError,
}: TabProps & { milestones: Milestone[] }) {
  const [name, setName] = useState("")
  const [targetDate, setTargetDate] = useState(todayIso())

  const addMilestone = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await api.post(`/projects/${projectId}/milestones`, { name, targetDate })
      setName("")
      await onChanged()
    } catch (err) {
      onError(errorMessage(err))
    }
  }

  const markAchieved = async (id: number) => {
    try {
      await api.patch(`/milestones/${id}`, { status: "ACHIEVED" })
      await onChanged()
    } catch (err) {
      onError(errorMessage(err))
    }
  }

  return (
    <div className="space-y-4">
      {canEdit && (
        <Card>
          <form onSubmit={addMilestone} className="grid gap-3 md:grid-cols-3">
            <Field label="New milestone">
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required />
            </Field>
            <Field label="Target date">
              <input className={inputClass} type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} required />
            </Field>
            <div className="flex items-end"><Btn type="submit">Add milestone</Btn></div>
          </form>
        </Card>
      )}
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-4 py-3">Milestone</th>
              <th className="px-4 py-3">Target date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Achieved on</th>
              <th className="px-4 py-3">Flag</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {milestones.length === 0 && (
              <tr><td className="px-4 py-6 text-slate-500" colSpan={6}>No milestones yet.</td></tr>
            )}
            {milestones.map((m) => {
              const flag = milestoneFlag(m.targetDate, m.status)
              return (
                <tr key={m.id} className="border-b border-slate-100">
                  <td className="px-4 py-3 font-medium">{m.name}</td>
                  <td className="px-4 py-3">{formatDate(m.targetDate)}</td>
                  <td className="px-4 py-3"><Badge>{m.status === "ACHIEVED" ? "Achieved" : "Pending"}</Badge></td>
                  <td className="px-4 py-3">{formatDate(m.achievedDate)}</td>
                  <td className="px-4 py-3">{flag && <Flag>{flag}</Flag>}</td>
                  <td className="px-4 py-3 text-right">
                    {canEdit && m.status === "PENDING" && (
                      <Btn variant="secondary" onClick={() => markAchieved(m.id)}>Mark achieved</Btn>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

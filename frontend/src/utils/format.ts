import type { MilestoneStatus, ProjectStatus, Role, TaskStatus } from "@/types"

export const formatDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
    : "-"

export const formatMoney = (value: string | number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value))

export const todayIso = () => new Date().toISOString().slice(0, 10)

const dayDiff = (isoDate: string) =>
  Math.round((new Date(isoDate.slice(0, 10)).getTime() - new Date(todayIso()).getTime()) / 86_400_000)

// Same definitions as the PRD: overdue = due date passed and not done.
export const isOverdue = (dueDate: string, status: TaskStatus) => status !== "DONE" && dayDiff(dueDate) < 0

// Missed = target date passed and not achieved. Upcoming = target within the next 30 days and not achieved.
export const milestoneFlag = (targetDate: string, status: MilestoneStatus): "Missed" | "Upcoming" | null => {
  if (status === "ACHIEVED") return null
  const d = dayDiff(targetDate)
  if (d < 0) return "Missed"
  return d <= 30 ? "Upcoming" : null
}

export const roleLabel: Record<Role, string> = {
  ADMIN: "Admin",
  PROGRAM_MANAGER: "Program Manager",
  PROJECT_MANAGER: "Project Manager",
  TEAM_MEMBER: "Team Member",
}
export const projectStatusLabel: Record<ProjectStatus, string> = {
  PLANNED: "Planned", ACTIVE: "Active", ON_HOLD: "On hold", COMPLETED: "Completed",
}
export const taskStatusLabel: Record<TaskStatus, string> = {
  TODO: "To do", IN_PROGRESS: "In progress", DONE: "Done",
}

export const formatPct = (value: number | null | undefined, digits = 1) =>
  value === null || value === undefined ? "-" : `${value.toFixed(digits)}%`

// Shows a sign so a gap to plan is easy to read: +3.2 or -12.5
export const formatSigned = (value: number | null | undefined, digits = 1) =>
  value === null || value === undefined ? "-" : `${value > 0 ? "+" : ""}${value.toFixed(digits)}`

export const formatCompactMoney = (value: number) =>
  new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(value)

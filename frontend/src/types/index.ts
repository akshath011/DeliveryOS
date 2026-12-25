export type Role = "ADMIN" | "PROGRAM_MANAGER" | "PROJECT_MANAGER" | "TEAM_MEMBER"
export type ProjectStatus = "PLANNED" | "ACTIVE" | "ON_HOLD" | "COMPLETED"
export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE"
export type MilestoneStatus = "PENDING" | "ACHIEVED"

export type User = { id: number; name: string; email: string; role: Role }
export type Person = { id: number; name: string }
export type Employee = { id: number; name: string; role: Role; jobTitle: string | null }
export type Program = { id: number; name: string }

export type Task = {
  id: number
  projectId: number
  title: string
  assigneeId: number | null
  assignee?: Person | null
  status: TaskStatus
  percentComplete: number
  startDate: string | null
  dueDate: string
  completedDate: string | null
}

export type Milestone = {
  id: number
  projectId: number
  name: string
  targetDate: string
  achievedDate: string | null
  status: MilestoneStatus
}

export type Project = {
  id: number
  name: string
  description: string | null
  status: ProjectStatus
  startDate: string
  plannedEndDate: string
  actualEndDate: string | null
  plannedBudget: string
  program: Program
  manager: Person
  tasks?: Task[]
  milestones?: Milestone[]
}

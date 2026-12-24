import { Router } from "express";
import { prisma } from "../db";
import { canEdit, requireAuth } from "../middleware/auth";
import { normalizeProgress } from "../services/taskService";
import { utcToday } from "../utils/dates";
import { parseId, sendInvalid } from "../utils/http";
import { createMilestoneSchema } from "../validators/milestone";
import { createProjectSchema, updateProjectSchema } from "../validators/project";
import { createTaskSchema } from "../validators/task";

const router = Router();
router.use(requireAuth);

const people = { select: { id: true, name: true } };

router.get("/", async (_req, res) => {
  const projects = await prisma.project.findMany({
    orderBy: { id: "asc" },
    include: { program: people, manager: people },
  });
  res.json({ projects });
});

router.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid project id" }); return; }
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      program: people,
      manager: people,
      tasks: { orderBy: { dueDate: "asc" }, include: { assignee: people } },
      milestones: { orderBy: { targetDate: "asc" } },
    },
  });
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  res.json({ project });
});

router.post("/", canEdit, async (req, res) => {
  const parsed = createProjectSchema.safeParse(req.body);
  if (!parsed.success) { sendInvalid(res, parsed.error); return; }
  const d = parsed.data;
  const [program, manager] = await Promise.all([
    prisma.program.findUnique({ where: { id: d.programId } }),
    prisma.employee.findUnique({ where: { id: d.managerId } }),
  ]);
  if (!program) { res.status(400).json({ error: "Unknown programId" }); return; }
  if (!manager) { res.status(400).json({ error: "Unknown managerId" }); return; }
  const project = await prisma.project.create({ data: d });
  res.status(201).json({ project });
});

router.patch("/:id", canEdit, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid project id" }); return; }
  const parsed = updateProjectSchema.safeParse(req.body);
  if (!parsed.success) { sendInvalid(res, parsed.error); return; }
  const d = parsed.data;
  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) { res.status(404).json({ error: "Project not found" }); return; }

  const start = d.startDate ?? existing.startDate;
  const end = d.plannedEndDate ?? existing.plannedEndDate;
  if (end < start) { res.status(400).json({ error: "plannedEndDate must be on or after startDate" }); return; }
  if (d.programId && !(await prisma.program.findUnique({ where: { id: d.programId } }))) {
    res.status(400).json({ error: "Unknown programId" }); return;
  }
  if (d.managerId && !(await prisma.employee.findUnique({ where: { id: d.managerId } }))) {
    res.status(400).json({ error: "Unknown managerId" }); return;
  }

  // Completing a project records today as the actual end date, unless one was given.
  const actualEndDate =
    d.status === "COMPLETED" && existing.actualEndDate == null && d.actualEndDate === undefined
      ? utcToday()
      : d.actualEndDate;
  const project = await prisma.project.update({ where: { id }, data: { ...d, actualEndDate } });
  res.json({ project });
});

router.get("/:id/tasks", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid project id" }); return; }
  const tasks = await prisma.task.findMany({ where: { projectId: id }, orderBy: { dueDate: "asc" }, include: { assignee: people } });
  res.json({ tasks });
});

router.post("/:id/tasks", canEdit, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid project id" }); return; }
  const parsed = createTaskSchema.safeParse(req.body);
  if (!parsed.success) { sendInvalid(res, parsed.error); return; }
  const d = parsed.data;
  if (!(await prisma.project.findUnique({ where: { id } }))) { res.status(404).json({ error: "Project not found" }); return; }
  if (d.assigneeId && !(await prisma.employee.findUnique({ where: { id: d.assigneeId } }))) {
    res.status(400).json({ error: "Unknown assigneeId" }); return;
  }
  if (d.startDate && d.dueDate < d.startDate) { res.status(400).json({ error: "dueDate must be on or after startDate" }); return; }
  const progress = normalizeProgress({ status: "TODO", percentComplete: 0, completedDate: null }, d);
  const task = await prisma.task.create({ data: { ...d, ...progress, projectId: id } });
  res.status(201).json({ task });
});

router.get("/:id/milestones", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid project id" }); return; }
  const milestones = await prisma.milestone.findMany({ where: { projectId: id }, orderBy: { targetDate: "asc" } });
  res.json({ milestones });
});

router.post("/:id/milestones", canEdit, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid project id" }); return; }
  const parsed = createMilestoneSchema.safeParse(req.body);
  if (!parsed.success) { sendInvalid(res, parsed.error); return; }
  if (!(await prisma.project.findUnique({ where: { id } }))) { res.status(404).json({ error: "Project not found" }); return; }
  const milestone = await prisma.milestone.create({ data: { ...parsed.data, projectId: id } });
  res.status(201).json({ milestone });
});

export default router;

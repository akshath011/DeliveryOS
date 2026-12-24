import { Router } from "express";
import { prisma } from "../db";
import { EDIT_ROLES, requireAuth } from "../middleware/auth";
import { normalizeProgress } from "../services/taskService";
import { parseId, sendInvalid } from "../utils/http";
import { progressSchema, updateTaskSchema } from "../validators/task";

const router = Router();
router.use(requireAuth);

router.patch("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid task id" }); return; }
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) { res.status(404).json({ error: "Task not found" }); return; }
  const user = req.user!;

  if (EDIT_ROLES.includes(user.role)) {
    const parsed = updateTaskSchema.safeParse(req.body);
    if (!parsed.success) { sendInvalid(res, parsed.error); return; }
    const { status, percentComplete, ...rest } = parsed.data;
    if (rest.assigneeId && !(await prisma.employee.findUnique({ where: { id: rest.assigneeId } }))) {
      res.status(400).json({ error: "Unknown assigneeId" }); return;
    }
    const start = rest.startDate === undefined ? task.startDate : rest.startDate;
    const due = rest.dueDate ?? task.dueDate;
    if (start && due < start) { res.status(400).json({ error: "dueDate must be on or after startDate" }); return; }
    const updated = await prisma.task.update({ where: { id }, data: { ...rest, ...normalizeProgress(task, { status, percentComplete }) } });
    res.json({ task: updated });
    return;
  }

  // Rule 2: a Team Member can only update progress on their own tasks.
  if (task.assigneeId !== user.id) { res.status(403).json({ error: "You can only update your own tasks" }); return; }
  const parsed = progressSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Team members can only change status and percentComplete" }); return; }
  const updated = await prisma.task.update({ where: { id }, data: normalizeProgress(task, parsed.data) });
  res.json({ task: updated });
});

export default router;

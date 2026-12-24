import { Router } from "express";
import { prisma } from "../db";
import { canEdit, requireAuth } from "../middleware/auth";
import { utcToday } from "../utils/dates";
import { parseId, sendInvalid } from "../utils/http";
import { updateMilestoneSchema } from "../validators/milestone";

const router = Router();
router.use(requireAuth);

router.patch("/:id", canEdit, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid milestone id" }); return; }
  const parsed = updateMilestoneSchema.safeParse(req.body);
  if (!parsed.success) { sendInvalid(res, parsed.error); return; }
  const existing = await prisma.milestone.findUnique({ where: { id } });
  if (!existing) { res.status(404).json({ error: "Milestone not found" }); return; }
  const d = parsed.data;

  // Achieved needs an achieved date (today if none given); pending clears it.
  let achievedDate = d.achievedDate;
  if (d.status === "ACHIEVED" && achievedDate === undefined) achievedDate = existing.achievedDate ?? utcToday();
  if (d.status === "PENDING") achievedDate = null;
  const milestone = await prisma.milestone.update({ where: { id }, data: { ...d, achievedDate } });
  res.json({ milestone });
});

export default router;

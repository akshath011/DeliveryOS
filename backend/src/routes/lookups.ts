import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../middleware/auth";

// Small lists used by dropdowns on the screens.
const router = Router();

router.get("/programs", requireAuth, async (_req, res) => {
  const programs = await prisma.program.findMany({ orderBy: { id: "asc" }, select: { id: true, name: true } });
  res.json({ programs });
});

router.get("/employees", requireAuth, async (_req, res) => {
  const employees = await prisma.employee.findMany({
    orderBy: { id: "asc" },
    select: { id: true, name: true, role: true, jobTitle: true },
  });
  res.json({ employees });
});

export default router;

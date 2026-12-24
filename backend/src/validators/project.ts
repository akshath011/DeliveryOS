import { z } from "zod";
import { dateString } from "./common";

const projectBase = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().optional(),
  programId: z.number().int().positive(),
  managerId: z.number().int().positive(),
  status: z.enum(["PLANNED", "ACTIVE", "ON_HOLD", "COMPLETED"]).optional(),
  startDate: dateString,
  plannedEndDate: dateString,
  plannedBudget: z.number().nonnegative(),
});

export const createProjectSchema = projectBase.refine((p) => p.plannedEndDate >= p.startDate, {
  message: "plannedEndDate must be on or after startDate",
  path: ["plannedEndDate"],
});

export const updateProjectSchema = projectBase
  .partial()
  .extend({ actualEndDate: dateString.nullable().optional() });

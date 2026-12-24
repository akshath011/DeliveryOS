import { z } from "zod";
import { dateString } from "./common";

export const createMilestoneSchema = z.object({
  name: z.string().trim().min(1),
  targetDate: dateString,
});

export const updateMilestoneSchema = z.object({
  name: z.string().trim().min(1).optional(),
  targetDate: dateString.optional(),
  status: z.enum(["PENDING", "ACHIEVED"]).optional(),
  achievedDate: dateString.nullable().optional(),
});

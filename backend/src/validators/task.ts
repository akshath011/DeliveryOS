import { z } from "zod";
import { dateString } from "./common";

export const taskStatus = z.enum(["TODO", "IN_PROGRESS", "DONE"]);
const percent = z.number().int().min(0).max(100);

const taskBase = z.object({
  title: z.string().trim().min(1),
  assigneeId: z.number().int().positive().nullable(),
  status: taskStatus,
  percentComplete: percent,
  startDate: dateString.nullable(),
  dueDate: dateString,
});

export const createTaskSchema = taskBase.partial({
  assigneeId: true, status: true, percentComplete: true, startDate: true,
});
export const updateTaskSchema = taskBase.partial();

// What a Team Member may change on their own task. Any other field is rejected.
export const progressSchema = z.object({ status: taskStatus.optional(), percentComplete: percent.optional() }).strict();

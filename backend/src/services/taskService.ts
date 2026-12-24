import { utcToday } from "../utils/dates";

type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
type Progress = { status: TaskStatus; percentComplete: number; completedDate: Date | null };

// Keeps status, percent complete and completed date consistent with each other:
// - Done always means 100% and has a completed date (set once, to today).
// - Reaching 100% marks the task Done.
// - Moving back from Done clears the completed date.
export function normalizeProgress(
  existing: Progress,
  input: { status?: TaskStatus; percentComplete?: number },
): Progress {
  let status = input.status ?? existing.status;
  let percent = input.percentComplete ?? existing.percentComplete;

  if (input.status === "DONE" && input.percentComplete === undefined) percent = 100;
  if (input.status === undefined && percent === 100) status = "DONE";
  if (status === "DONE") percent = 100;

  const completedDate = status === "DONE" ? existing.completedDate ?? utcToday() : null;
  return { status, percentComplete: percent, completedDate };
}

import { z } from "zod";

// Accepts "2026-12-31" and turns it into a Date at 00:00 UTC.
export const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD")
  .transform((s) => new Date(`${s}T00:00:00.000Z`));

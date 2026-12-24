import type { Response } from "express";
import type { ZodError } from "zod";

// Turns "12" into 12. Returns null for anything that is not a positive whole number.
export function parseId(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function sendInvalid(res: Response, err: ZodError) {
  res.status(400).json({
    error: "Invalid input",
    details: err.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`),
  });
}

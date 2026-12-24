import type { NextFunction, Request, Response } from "express";
import { COOKIE_NAME, findUserById, readToken, type RoleName } from "../services/authService";

// Rule 0: you must be logged in.
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE_NAME];
  const userId = token ? readToken(token) : null;
  const user = userId ? await findUserById(userId) : null;
  if (!user) {
    res.status(401).json({ error: "Please log in" });
    return;
  }
  req.user = user;
  next();
}

export function requireRole(...roles: RoleName[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: "Your role is not allowed to do this" });
      return;
    }
    next();
  };
}

// Rule 1: Admin, Program Manager and Project Manager can create and edit records.
export const EDIT_ROLES: RoleName[] = ["ADMIN", "PROGRAM_MANAGER", "PROJECT_MANAGER"];
export const canEdit = requireRole(...EDIT_ROLES);

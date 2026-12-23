import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../db";

export type RoleName = "ADMIN" | "PROGRAM_MANAGER" | "PROJECT_MANAGER" | "TEAM_MEMBER";
export type AuthUser = { id: number; name: string; email: string; role: RoleName };

export const COOKIE_NAME = "deliveryos_token";

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not set in the environment");
  return s;
}

// Checks the email and password. Returns the user, or null if they do not match.
export async function verifyLogin(email: string, password: string): Promise<AuthUser | null> {
  const employee = await prisma.employee.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!employee) return null;
  const ok = await bcrypt.compare(password, employee.passwordHash);
  if (!ok) return null;
  return { id: employee.id, name: employee.name, email: employee.email, role: employee.role };
}

// The token only carries the user id. The role is always read fresh from the database.
export function signToken(userId: number): string {
  return jwt.sign({ id: userId }, secret(), { expiresIn: "8h" });
}

export function readToken(token: string): number | null {
  try {
    const payload = jwt.verify(token, secret()) as { id?: number };
    return typeof payload.id === "number" ? payload.id : null;
  } catch {
    return null;
  }
}

export async function findUserById(id: number): Promise<AuthUser | null> {
  const e = await prisma.employee.findUnique({ where: { id } });
  return e ? { id: e.id, name: e.name, email: e.email, role: e.role } : null;
}

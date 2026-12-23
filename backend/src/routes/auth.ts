import { Router } from "express";
import { canEdit, requireAuth } from "../middleware/auth";
import { COOKIE_NAME, signToken, verifyLogin } from "../services/authService";
import { loginSchema } from "../validators/auth";

const router = Router();

const cookieOptions = {
  httpOnly: true, // JavaScript in the browser cannot read this cookie
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: 8 * 60 * 60 * 1000,
};

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a valid email and password" });
    return;
  }
  const user = await verifyLogin(parsed.data.email, parsed.data.password);
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  res.cookie(COOKIE_NAME, signToken(user.id), cookieOptions);
  res.json({ user });
});

router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: "lax", secure: cookieOptions.secure });
  res.json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Lets us (and later the screens) check Rule 1 without changing any data.
router.get("/can-edit", requireAuth, canEdit, (_req, res) => {
  res.json({ canEdit: true });
});

export default router;

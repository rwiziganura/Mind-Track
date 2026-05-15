import { Router, type IRouter, type Request, type Response } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb, pingDb } from "../db";
import { usersTable } from "../schema";
import { badRequest, serviceUnavailable } from "../lib/http-errors";
import { signToken } from "../auth/jwt";
import { requireAuth } from "../auth/middleware";

const router: IRouter = Router();

const RegisterBody = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(200),
});

const LoginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
});

async function handleRegister(req: Request, res: Response) {
  try {
    const parsed = RegisterBody.safeParse(req.body);
    if (!parsed.success) {
      const err = badRequest(parsed.error.message);
      res.status(err.status).json(err.body);
      return;
    }

    const db = getDb();
    if (!db) {
      const err = serviceUnavailable("Database is not configured (set DATABASE_URL).");
      res.status(err.status).json(err.body);
      return;
    }
    if (!(await pingDb())) {
      const err = serviceUnavailable(
        "Database is unreachable. Make sure XAMPP MySQL is running and DATABASE_URL is correct.",
      );
      res.status(err.status).json(err.body);
      return;
    }

    const { email, password } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 10);

    const [user] = await db
      .insert(usersTable)
      .values({ email, passwordHash })
      .$returningId();

    const userId = (user as any)?.id ?? (user as any);
    const token = signToken({ sub: String(userId), email });
    res.json({ token, user: { id: userId, email } });
  } catch (e: any) {
    // MySQL duplicate key
    if (String(e?.code) === "ER_DUP_ENTRY") {
      res.status(409).json({ error: "Email is already registered" });
      return;
    }
    req.log.error({ err: e }, "Register failed");
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
}

router.post("/auth/register", handleRegister);

// Back-compat alias (requested): /api/register
router.post("/register", handleRegister);

router.post("/auth/login", async (req, res) => {
  try {
    const parsed = LoginBody.safeParse(req.body);
    if (!parsed.success) {
      const err = badRequest(parsed.error.message);
      res.status(err.status).json(err.body);
      return;
    }

    const db = getDb();
    if (!db) {
      const err = serviceUnavailable("Database is not configured (set DATABASE_URL).");
      res.status(err.status).json(err.body);
      return;
    }
    if (!(await pingDb())) {
      const err = serviceUnavailable(
        "Database is unreachable. Make sure XAMPP MySQL is running and DATABASE_URL is correct.",
      );
      res.status(err.status).json(err.body);
      return;
    }

    const { email, password } = parsed.data;
    const user = await db.query.usersTable.findFirst({
      where: eq(usersTable.email, email),
    });

    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const token = signToken({ sub: String(user.id), email: user.email });
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (e: any) {
    req.log.error({ err: e }, "Login failed");
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

router.get("/auth/me", requireAuth, async (req, res) => {
  res.json({ user: { id: req.user!.id, email: req.user!.email } });
});

export default router;


import { Router, type IRouter } from "express";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { requireAuth } from "../auth/middleware";
import { getDb } from "../db";
import { journalEntriesTable } from "../schema";
import { badRequest, serviceUnavailable } from "../lib/http-errors";
import { getAIResponse } from "../services/aiRouter";

const router: IRouter = Router();
router.use(requireAuth);

const PostMessageBody = z
  .object({
    content: z.string().min(1).max(4000).optional(),
    message: z.string().min(1).max(4000).optional(),
  })
  .refine((v) => (v.content ?? v.message)?.trim(), {
    message: "Message is required",
  });

router.get("/journal", async (req, res) => {
  try {
    const db = getDb();
    if (!db) {
      const err = serviceUnavailable("Database is not configured (set DATABASE_URL).");
      res.status(err.status).json(err.body);
      return;
    }

    const rows = await db
      .select()
      .from(journalEntriesTable)
      .where(eq(journalEntriesTable.userId, req.user!.id))
      .orderBy(desc(journalEntriesTable.createdAt))
      .limit(100);

    res.json(
      rows
        .reverse()
        .map((r) => ({
          id: r.id,
          role: r.role,
          content: r.content,
          createdAt:
            r.createdAt instanceof Date
              ? r.createdAt.toISOString()
              : new Date(r.createdAt).toISOString(),
        })),
    );
  } catch (e: any) {
    req.log.error({ err: e }, "Failed to fetch journal entries");
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

async function handleJournalMessage(req: any, res: any) {
  try {
    const parsed = PostMessageBody.safeParse(req.body);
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

    const raw = (parsed.data.content ?? parsed.data.message ?? "").trim();
    if (!raw) {
      const err = badRequest("Message is required");
      res.status(err.status).json(err.body);
      return;
    }
    const userMessage = raw;
    const recentRows = await db
      .select()
      .from(journalEntriesTable)
      .where(eq(journalEntriesTable.userId, req.user!.id))
      .orderBy(desc(journalEntriesTable.createdAt))
      .limit(5);

    const recentMessages = recentRows
      .reverse()
      .map((r) => ({
        role: (r.role as "user" | "system") ?? "user",
        content: r.content,
      }));

    // The AI Router handles fallbacks internally now.
    const systemMessage = await getAIResponse({ userMessage, recentMessages });

    await db.insert(journalEntriesTable).values({
      userId: req.user!.id,
      role: "user",
      content: userMessage,
    });
    
    const [systemRow] = await db
      .insert(journalEntriesTable)
      .values({
        userId: req.user!.id,
        role: "system",
        content: systemMessage,
      })
      .$returningId();

    res.json({
      reply: systemMessage,
      id: (systemRow as any)?.id ?? (systemRow as any) ?? null,
    });
  } catch (e: any) {
    req.log.error({ err: e }, "Failed to handle journal message");
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
}

// Existing endpoint (used by current frontend)
router.post("/journal/message", handleJournalMessage);

// Requested endpoint: POST /api/journal
router.post("/journal", handleJournalMessage);

router.delete("/journal", async (req, res) => {
  try {
    const db = getDb();
    if (!db) {
      const err = serviceUnavailable("Database is not configured (set DATABASE_URL).");
      res.status(err.status).json(err.body);
      return;
    }

    await db
      .delete(journalEntriesTable)
      .where(eq(journalEntriesTable.userId, req.user!.id));

    res.json({ success: true });
  } catch (e: any) {
    req.log.error({ err: e }, "Failed to clear journal");
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

export default router;


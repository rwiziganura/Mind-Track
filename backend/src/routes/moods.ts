import { Router, type IRouter } from "express";
import { eq, desc, sql, and, gte } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db";
import { moodsTable } from "../schema";
import { requireAuth } from "../auth/middleware";
import { badRequest, serviceUnavailable } from "../lib/http-errors";

const router: IRouter = Router();

router.use(requireAuth);

type MoodType = "Happy" | "Calm" | "Neutral" | "Sad" | "Stressed";
const ALL_MOODS: MoodType[] = ["Happy", "Calm", "Neutral", "Sad", "Stressed"];

const MOOD_SCORES: Record<MoodType, number> = {
  Happy: 5,
  Calm: 4,
  Neutral: 3,
  Sad: 2,
  Stressed: 1,
};

const CreateMoodBody = z.object({
  mood: z.enum(["Happy", "Calm", "Neutral", "Sad", "Stressed"]),
  note: z.string().max(2000).nullable().optional(),
});

const GetMoodTimelineQueryParams = z.object({
  days: z.coerce.number().int().min(1).max(365).default(14),
});

function serializeMood(row: typeof moodsTable.$inferSelect) {
  return {
    id: row.id,
    userId: row.userId,
    mood: row.mood,
    note: row.note,
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : new Date(row.createdAt).toISOString(),
  };
}

function startOfLocalDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

router.get("/moods/stats", async (req, res): Promise<void> => {
  // If authenticated, show only the current user's stats; otherwise allow anon read (empty).
  const db = getDb();
  if (!db) {
    const err = serviceUnavailable("Database is not configured (set DATABASE_URL).");
    res.status(err.status).json(err.body);
    return;
  }

  const userId = req.user?.id;
  const where = userId ? eq(moodsTable.userId, userId) : undefined;
  const rows = userId
    ? await db
        .select()
        .from(moodsTable)
        .where(where as any)
        .orderBy(desc(moodsTable.createdAt))
    : [];

  const totalEntries = rows.length;

  const counts: Record<MoodType, number> = {
    Happy: 0,
    Calm: 0,
    Neutral: 0,
    Sad: 0,
    Stressed: 0,
  };
  for (const r of rows) {
    if ((ALL_MOODS as string[]).includes(r.mood)) {
      counts[r.mood as MoodType]++;
    }
  }

  const countByMood = ALL_MOODS.map((mood) => ({ mood, count: counts[mood] }));

  let mostCommonMood: MoodType | null = null;
  let maxCount = 0;
  for (const m of ALL_MOODS) {
    if (counts[m] > maxCount) {
      maxCount = counts[m];
      mostCommonMood = m;
    }
  }

  // Current streak: consecutive most-recent entries with the same mood
  let streakMood: MoodType | null = null;
  let streakDays = 0;
  if (rows.length > 0) {
    streakMood = rows[0]!.mood as MoodType;
    const seenDays = new Set<string>();
    for (const r of rows) {
      if ((r.mood as MoodType) !== streakMood) break;
      const day = startOfLocalDay(r.createdAt);
      seenDays.add(day);
    }
    streakDays = seenDays.size;
  }

  const recentEntries = rows.slice(0, 8).map(serializeMood);

  // Average mood score
  const totalScore = rows.reduce(
    (sum, r) => sum + (MOOD_SCORES[r.mood as MoodType] ?? 3),
    0,
  );
  const averageMoodScore =
    totalEntries > 0 ? Number((totalScore / totalEntries).toFixed(2)) : 0;

  // Smart insights
  const insights: { type: string; title: string; message: string }[] = [];

  if (totalEntries === 0) {
    insights.push({
      type: "info",
      title: "Welcome to MindTrack",
      message:
        "Log your first mood to start understanding your emotional patterns.",
    });
  } else {
    // Last 3 entries stressed in a row
    const last3 = rows.slice(0, 3);
    if (last3.length === 3 && last3.every((r) => r.mood === "Stressed")) {
      insights.push({
        type: "warning",
        title: "You seem stressed recently",
        message:
          "Consider taking a break — a short walk, deep breaths, or a chat with a friend can help reset.",
      });
    }

    // Last 3 entries sad in a row
    if (last3.length === 3 && last3.every((r) => r.mood === "Sad")) {
      insights.push({
        type: "warning",
        title: "A few low days in a row",
        message:
          "It's okay to feel this way. Reach out to someone you trust, or try something that usually brings you joy.",
      });
    }

    // Frequent happiness (>= 50% of recent 7 are Happy)
    const last7 = rows.slice(0, Math.min(7, rows.length));
    const happyCount = last7.filter((r) => r.mood === "Happy").length;
    if (last7.length >= 3 && happyCount / last7.length >= 0.5) {
      insights.push({
        type: "positive",
        title: "You're doing great",
        message:
          "You've been maintaining a positive mood lately. Keep doing what's working for you.",
      });
    }

    // Calm streak
    const calmCount = last7.filter((r) => r.mood === "Calm").length;
    if (last7.length >= 3 && calmCount / last7.length >= 0.5) {
      insights.push({
        type: "positive",
        title: "A steady, peaceful rhythm",
        message:
          "You've been finding calm consistently. That's a real skill — protect it.",
      });
    }

    // Mood instability: many distinct moods in last 5 entries
    const last5 = rows.slice(0, Math.min(5, rows.length));
    const distinctMoods = new Set(last5.map((r) => r.mood));
    if (last5.length >= 4 && distinctMoods.size >= 4) {
      insights.push({
        type: "info",
        title: "Your mood has been shifting",
        message:
          "Try building a small daily routine — sleep, movement, and a quiet moment can steady the waves.",
      });
    }

    // Encouragement when entries are sparse
    if (totalEntries < 5) {
      insights.push({
        type: "encouragement",
        title: "Keep showing up",
        message:
          "A few more entries and patterns will start to emerge. Small, consistent check-ins matter.",
      });
    }
  }

  // Stability assessment based on last 7 entries
  const last7 = rows.slice(0, Math.min(7, rows.length));
  let stability: { level: "stable" | "mostlyStable" | "unstable" | "unknown"; message: string; score: number };
  if (last7.length < 3) {
    stability = {
      level: "unknown",
      message: "Log a few more check-ins to see your stability pattern.",
      score: 0,
    };
  } else {
    const distinctCount = new Set(last7.map((r) => r.mood)).size;
    const stabilityScore = Number(
      (1 - (distinctCount - 1) / (last7.length - 1)).toFixed(2),
    );
    if (distinctCount <= 2) {
      stability = {
        level: "stable",
        message: "Your mood is mostly stable.",
        score: stabilityScore,
      };
    } else if (distinctCount === 3) {
      stability = {
        level: "mostlyStable",
        message: "Your mood is fairly steady with some natural variation.",
        score: stabilityScore,
      };
    } else {
      stability = {
        level: "unstable",
        message:
          "Your mood changes frequently. Try maintaining a routine — sleep, movement, and a quiet moment can steady the waves.",
        score: stabilityScore,
      };
    }
  }

  // Risk alert: last 3 entries all Sad or Stressed
  const last3 = rows.slice(0, 3);
  const lowMoods = new Set(["Sad", "Stressed"]);
  const riskTriggered =
    last3.length === 3 && last3.every((r) => lowMoods.has(r.mood));
  const riskAlert = riskTriggered
    ? {
        triggered: true,
        title: "You've been feeling down for a few days",
        message:
          "Consider talking to someone you trust — a friend, family member, or counselor. You don't have to go through this alone.",
      }
    : {
        triggered: false,
        title: "",
        message: "",
      };

  const response = {
    totalEntries,
    countByMood,
    mostCommonMood,
    currentStreak: { mood: streakMood, days: streakDays },
    recentEntries,
    insights,
    averageMoodScore,
    stability,
    riskAlert,
  };

  res.json(response);
});

router.get("/moods/timeline", async (req, res): Promise<void> => {
  const params = GetMoodTimelineQueryParams.safeParse(req.query);
  if (!params.success) {
    const err = badRequest(params.error.message);
    res.status(err.status).json(err.body);
    return;
  }
  const { days } = params.data;

  const db = getDb();
  if (!db) {
    const err = serviceUnavailable("Database is not configured (set DATABASE_URL).");
    res.status(err.status).json(err.body);
    return;
  }

  const userId = req.user?.id;
  if (!userId) {
    res.json([]);
    return;
  }

  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  since.setHours(0, 0, 0, 0);

  const conditions = [gte(moodsTable.createdAt, since), eq(moodsTable.userId, userId)];

  const rows = await db
    .select()
    .from(moodsTable)
    .where(and(...conditions))
    .orderBy(moodsTable.createdAt);

  // Bucket by local day
  const buckets = new Map<
    string,
    { scores: number[]; counts: Record<MoodType, number> }
  >();

  // Initialize buckets for full range
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    const key = startOfLocalDay(d);
    buckets.set(key, {
      scores: [],
      counts: { Happy: 0, Calm: 0, Neutral: 0, Sad: 0, Stressed: 0 },
    });
  }

  for (const r of rows) {
    const key = startOfLocalDay(r.createdAt);
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        scores: [],
        counts: { Happy: 0, Calm: 0, Neutral: 0, Sad: 0, Stressed: 0 },
      };
      buckets.set(key, bucket);
    }
    const m = r.mood as MoodType;
    bucket.scores.push(MOOD_SCORES[m] ?? 3);
    if ((ALL_MOODS as string[]).includes(m)) bucket.counts[m]++;
  }

  const sortedKeys = Array.from(buckets.keys()).sort();
  const timeline = sortedKeys.map((date) => {
    const b = buckets.get(date)!;
    const entryCount = b.scores.length;
    const averageScore =
      entryCount > 0
        ? Number(
            (b.scores.reduce((a, c) => a + c, 0) / entryCount).toFixed(2),
          )
        : 0;

    let dominantMood: MoodType | null = null;
    let max = 0;
    for (const m of ALL_MOODS) {
      if (b.counts[m] > max) {
        max = b.counts[m];
        dominantMood = m;
      }
    }

    return { date, averageScore, entryCount, dominantMood };
  });

  res.json(timeline);
});

const MOTIVATIONAL_QUOTES: { message: string; author: string | null }[] = [
  { message: "You don't have to see the whole staircase, just take the first step.", author: "Martin Luther King Jr." },
  { message: "Almost everything will work again if you unplug it for a few minutes — including you.", author: "Anne Lamott" },
  { message: "Be gentle with yourself. You are doing the best you can.", author: null },
  { message: "Feelings are visitors. Let them come and go.", author: "Mooji" },
  { message: "You are allowed to be both a masterpiece and a work in progress.", author: "Sophia Bush" },
  { message: "Rest is productive too.", author: null },
  { message: "Small steps every day add up to big change.", author: null },
  { message: "Your only obligation in any lifetime is to be true to yourself.", author: "Richard Bach" },
  { message: "The mountain in front of you is smaller than the one inside you.", author: null },
  { message: "Healing is not linear. Be patient with the process.", author: null },
  { message: "You are stronger than you think and braver than you feel.", author: null },
  { message: "Breathe. You're doing better than you think.", author: null },
];

router.get("/moods/motivation", async (req, res): Promise<void> => {
  // Deterministic per day so the message stays consistent throughout the day
  const today = new Date();
  const dayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  const seedStr = `${req.user?.id ?? "anon"}-${dayKey}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const quote = MOTIVATIONAL_QUOTES[hash % MOTIVATIONAL_QUOTES.length]!;

  res.json(quote);
});

router.get("/moods", async (req, res): Promise<void> => {
  const db = getDb();
  if (!db) {
    const err = serviceUnavailable("Database is not configured (set DATABASE_URL).");
    res.status(err.status).json(err.body);
    return;
  }

  const userId = req.user?.id;
  if (!userId) {
    res.json([]);
    return;
  }

  const rows = await db
    .select()
    .from(moodsTable)
    .where(eq(moodsTable.userId, userId))
    .orderBy(desc(moodsTable.createdAt));

  res.json(rows.map(serializeMood));
});

router.post("/moods", async (req, res): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: "You must be logged in to log moods" });
      return;
    }

    const parsed = CreateMoodBody.safeParse(req.body);
    if (!parsed.success) {
      req.log.warn({ errors: parsed.error.message }, "Invalid create mood body");
      // Return user-friendly error messages instead of technical Zod errors
      if (!req.body || !req.body.mood) {
        res.status(400).json({ error: "Please select how you are feeling." });
        return;
      }
      if (!["Happy", "Calm", "Neutral", "Sad", "Stressed"].includes(req.body.mood)) {
        res.status(400).json({ error: "Invalid mood selection. Please choose a valid mood." });
        return;
      }
      if (req.body.note && typeof req.body.note !== "string") {
        res.status(400).json({ error: "Note must be text." });
        return;
      }
      if (req.body.note && req.body.note.length > 2000) {
        res.status(400).json({ error: "Note is too long. Please keep it under 2000 characters." });
        return;
      }
      res.status(400).json({ error: "Invalid request. Please try again." });
      return;
    }

    const db = getDb();
    if (!db) {
      const err = serviceUnavailable("Database is not configured (set DATABASE_URL).");
      res.status(err.status).json(err.body);
      return;
    }

    const [row] = await db
      .insert(moodsTable)
      .values({
        userId: req.user.id,
        mood: parsed.data.mood,
        note: parsed.data.note ?? null,
      })
      .$returningId();

    const createdAt = new Date().toISOString();
    res.json({
      id: (row as any).id ?? (row as any),
      userId: req.user.id,
      mood: parsed.data.mood,
      note: parsed.data.note ?? null,
      createdAt,
    });
  } catch (e: any) {
    req.log.error({ err: e }, "Failed to create mood");
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

router.delete("/moods/:id", async (req, res): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "You must be logged in to delete moods" });
      return;
    }

    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      const err = badRequest("Invalid mood id");
      res.status(err.status).json(err.body);
      return;
    }

    const db = getDb();
    if (!db) {
      const err = serviceUnavailable("Database is not configured (set DATABASE_URL).");
      res.status(err.status).json(err.body);
      return;
    }

    const result = await db
      .delete(moodsTable)
      .where(and(eq(moodsTable.id, id), eq(moodsTable.userId, userId)))
      .execute();

    const affected = Number((result as any)?.rowsAffected ?? (result as any)?.affectedRows ?? 0);
    if (!affected) {
      res.status(404).json({ error: "Mood entry not found" });
      return;
    }

    res.json({ success: true });
  } catch (e: any) {
    req.log.error({ err: e }, "Failed to delete mood");
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

export default router;

// Suppress unused import warning when sql isn't used directly
void sql;

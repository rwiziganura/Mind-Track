import { Router, type IRouter, type Request, type Response } from "express";
import { z } from "zod";
import { eq, and, desc, or } from "drizzle-orm";
import { getDb } from "../db";
import { userProfilesTable, chatRoomsTable, chatMessagesTable, moodsTable } from "../schema";
import { requireAuth } from "../auth/middleware";
import { badRequest, serviceUnavailable } from "../lib/http-errors";
import { findMatches, updateLastActive, type MatchCandidate } from "../services/matching";
import { checkMessageSafety, SUPPORT_RESOURCES } from "../services/safety";

const router: IRouter = Router();

router.use(requireAuth);

const ADJECTIVES = [
  "Calm", "Gentle", "Brave", "Hope", "Quiet", "Sunny", "Kind", "Wise", 
  "Soft", "Bright", "Steady", "Open", "Peaceful", "Warm", "Light"
];

const NOUNS = [
  "Soul", "Moon", "Star", "Wave", "Heart", "Spirit", "Cloud", "Echo", 
  "River", "Sky", "Harbor", "Ember", "Dawn", "Breeze", "Forest"
];

function generateAnonymousUsername(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(Math.random() * 900) + 100;
  return `${adj}${noun}_${num}`;
}

const CompleteOnboardingBody = z.object({
  mood: z.enum(["Happy", "Calm", "Neutral", "Sad", "Stressed"]),
  conditions: z.array(z.string()).default([]),
  matchPreference: z.enum(["same", "support"]),
});

const ALLOWED_CONDITIONS = [
  "stress", "anxiety", "sleep issues", "depression", "loneliness", "burnout"
];

router.post("/onboarding/complete", async (req: Request, res: Response) => {
  const parsed = CompleteOnboardingBody.safeParse(req.body);
  if (!parsed.success) {
    const err = badRequest(parsed.error.message);
    res.status(err.status).json(err.body);
    return;
  }

  const db = getDb();
  if (!db) {
    const err = serviceUnavailable("Database is not configured");
    res.status(err.status).json(err.body);
    return;
  }

  const { mood, conditions, matchPreference } = parsed.data;

  // Validate conditions
  const invalidConditions = conditions.filter(c => !ALLOWED_CONDITIONS.includes(c));
  if (invalidConditions.length > 0) {
    res.status(400).json({ 
      error: `Invalid conditions: ${invalidConditions.join(", ")}`,
      allowed: ALLOWED_CONDITIONS
    });
    return;
  }

  const userId = req.user!.id;

  try {
    // Check if profile already exists
    const existingProfile = await db.query.userProfilesTable.findFirst({
      where: eq(userProfilesTable.userId, userId),
    });

    if (existingProfile) {
      // Update existing profile
      await db
        .update(userProfilesTable)
        .set({
          conditions: JSON.stringify(conditions),
          matchPreference,
          onboardingCompleted: new Date(),
          lastActive: new Date(),
        })
        .where(eq(userProfilesTable.userId, userId));
    } else {
      // Create new profile
      const anonymousUsername = generateAnonymousUsername();
      await db.insert(userProfilesTable).values({
        userId,
        anonymousUsername,
        conditions: JSON.stringify(conditions),
        matchPreference,
        onboardingCompleted: new Date(),
        lastActive: new Date(),
      });
    }

    // Log the mood
    await db.insert(moodsTable).values({
      userId,
      mood,
      note: null,
    });

    res.json({ success: true });
  } catch (e: any) {
    req.log.error({ err: e }, "Onboarding failed");
    res.status(500).json({ error: "Onboarding failed" });
  }
});

router.get("/onboarding/status", async (req: Request, res: Response) => {
  const db = getDb();
  if (!db) {
    const err = serviceUnavailable("Database is not configured");
    res.status(err.status).json(err.body);
    return;
  }

  const userId = req.user!.id;
  const profile = await db.query.userProfilesTable.findFirst({
    where: eq(userProfilesTable.userId, userId),
  });

  res.json({ 
    completed: !!profile?.onboardingCompleted,
    username: profile?.anonymousUsername || null,
  });
});

router.get("/profile", async (req: Request, res: Response) => {
  const db = getDb();
  if (!db) {
    const err = serviceUnavailable("Database is not configured");
    res.status(err.status).json(err.body);
    return;
  }

  const userId = req.user!.id;
  const profile = await db.query.userProfilesTable.findFirst({
    where: eq(userProfilesTable.userId, userId),
  });

  if (!profile) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  const latestMood = await db.query.moodsTable.findFirst({
    where: eq(moodsTable.userId, userId),
    orderBy: [desc(moodsTable.createdAt)],
  });

  res.json({
    username: profile.anonymousUsername,
    conditions: profile.conditions ? JSON.parse(profile.conditions) : [],
    matchPreference: profile.matchPreference,
    currentMood: latestMood?.mood || null,
  });
});

router.post("/heartbeat", async (req: Request, res: Response) => {
  await updateLastActive(req.user!.id);
  res.json({ ok: true });
});

router.get("/matches", async (req: Request, res: Response) => {
  const matches = await findMatches(req.user!.id);
  res.json({ matches });
});

router.post("/chat/start", async (req: Request, res: Response) => {
  const { targetUserId } = req.body || {};
  
  if (!targetUserId || typeof targetUserId !== "number") {
    res.status(400).json({ error: "targetUserId is required" });
    return;
  }

  if (targetUserId === req.user!.id) {
    res.status(400).json({ error: "Cannot chat with yourself" });
    return;
  }

  const db = getDb();
  if (!db) {
    const err = serviceUnavailable("Database is not configured");
    res.status(err.status).json(err.body);
    return;
  }

  try {
    // Check if room already exists
    const existingRoom = await db.query.chatRoomsTable.findFirst({
      where: or(
        and(
          eq(chatRoomsTable.user1Id, req.user!.id),
          eq(chatRoomsTable.user2Id, targetUserId)
        ),
        and(
          eq(chatRoomsTable.user1Id, targetUserId),
          eq(chatRoomsTable.user2Id, req.user!.id)
        )
      ),
    });

    let room;
    if (existingRoom) {
      room = existingRoom;
    } else {
      // Create new room
      const [newRoom] = await db
        .insert(chatRoomsTable)
        .values({
          user1Id: req.user!.id,
          user2Id: targetUserId,
          status: "active",
        })
        .$returningId();
      room = await db.query.chatRoomsTable.findFirst({
        where: eq(chatRoomsTable.id, (newRoom as any).id),
      });
    }

    // Get target user's profile
    const targetProfile = await db.query.userProfilesTable.findFirst({
      where: eq(userProfilesTable.userId, targetUserId),
    });

    if (!targetProfile) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const targetLatestMood = await db.query.moodsTable.findFirst({
      where: eq(moodsTable.userId, targetUserId),
      orderBy: [desc(moodsTable.createdAt)],
    });

    res.json({
      roomId: room!.id,
      peer: {
        id: targetUserId,
        username: targetProfile.anonymousUsername,
        mood: targetLatestMood?.mood || "Unknown",
        online: Date.now() - new Date(targetProfile.lastActive).getTime() < 60000,
      },
    });
  } catch (e: any) {
    req.log.error({ err: e }, "Failed to start chat");
    res.status(500).json({ error: "Failed to start chat" });
  }
});

router.get("/chat/:roomId", async (req: Request, res: Response) => {
  const roomId = Number(req.params.roomId);
  if (!Number.isFinite(roomId) || roomId <= 0) {
    res.status(400).json({ error: "Invalid room ID" });
    return;
  }

  const db = getDb();
  if (!db) {
    const err = serviceUnavailable("Database is not configured");
    res.status(err.status).json(err.body);
    return;
  }

  const room = await db.query.chatRoomsTable.findFirst({
    where: eq(chatRoomsTable.id, roomId),
  });

  if (!room || (room.user1Id !== req.user!.id && room.user2Id !== req.user!.id)) {
    res.status(404).json({ error: "Room not found" });
    return;
  }

  const peerId = room.user1Id === req.user!.id ? room.user2Id : room.user1Id;
  const peerProfile = await db.query.userProfilesTable.findFirst({
    where: eq(userProfilesTable.userId, peerId),
  });

  const peerLatestMood = await db.query.moodsTable.findFirst({
    where: eq(moodsTable.userId, peerId),
    orderBy: [desc(moodsTable.createdAt)],
  });

  res.json({
    roomId: room.id,
    status: room.status,
    peer: peerProfile ? {
      id: peerId,
      username: peerProfile.anonymousUsername,
      mood: peerLatestMood?.mood || "Unknown",
      online: Date.now() - new Date(peerProfile.lastActive).getTime() < 60000,
    } : null,
  });
});

router.get("/chat/:roomId/messages", async (req: Request, res: Response) => {
  const roomId = Number(req.params.roomId);
  const since = Number(req.query.since) || 0;

  if (!Number.isFinite(roomId) || roomId <= 0) {
    res.status(400).json({ error: "Invalid room ID" });
    return;
  }

  const db = getDb();
  if (!db) {
    const err = serviceUnavailable("Database is not configured");
    res.status(err.status).json(err.body);
    return;
  }

  const room = await db.query.chatRoomsTable.findFirst({
    where: eq(chatRoomsTable.id, roomId),
  });

  if (!room || (room.user1Id !== req.user!.id && room.user2Id !== req.user!.id)) {
    res.status(404).json({ error: "Room not found" });
    return;
  }

  const messages = await db.query.chatMessagesTable.findMany({
    where: eq(chatMessagesTable.roomId, roomId),
    orderBy: [desc(chatMessagesTable.createdAt)],
  });

  const filteredMessages = messages
    .filter(m => new Date(m.createdAt).getTime() > since)
    .reverse()
    .map(m => ({
      id: m.id,
      roomId: m.roomId,
      userId: m.userId,
      content: m.content,
      isFlagged: m.isFlagged === 1,
      createdAt: m.createdAt instanceof Date ? m.createdAt.toISOString() : new Date(m.createdAt).toISOString(),
    }));

  const peerId = room.user1Id === req.user!.id ? room.user2Id : room.user1Id;
  const peerProfile = await db.query.userProfilesTable.findFirst({
    where: eq(userProfilesTable.userId, peerId),
  });

  const peerLatestMood = await db.query.moodsTable.findFirst({
    where: eq(moodsTable.userId, peerId),
    orderBy: [desc(moodsTable.createdAt)],
  });

  res.json({
    messages: filteredMessages,
    peer: peerProfile ? {
      id: peerId,
      username: peerProfile.anonymousUsername,
      mood: peerLatestMood?.mood || "Unknown",
      online: Date.now() - new Date(peerProfile.lastActive).getTime() < 60000,
    } : null,
    now: Date.now(),
  });
});

router.post("/chat/:roomId/messages", async (req: Request, res: Response) => {
  const roomId = Number(req.params.roomId);
  const { text } = req.body || {};

  if (!Number.isFinite(roomId) || roomId <= 0) {
    res.status(400).json({ error: "Invalid room ID" });
    return;
  }

  if (!text || typeof text !== "string" || !text.trim()) {
    res.status(400).json({ error: "text is required" });
    return;
  }

  if (text.length > 2000) {
    res.status(400).json({ error: "Message too long (max 2000 characters)" });
    return;
  }

  const db = getDb();
  if (!db) {
    const err = serviceUnavailable("Database is not configured");
    res.status(err.status).json(err.body);
    return;
  }

  const room = await db.query.chatRoomsTable.findFirst({
    where: eq(chatRoomsTable.id, roomId),
  });

  if (!room || (room.user1Id !== req.user!.id && room.user2Id !== req.user!.id)) {
    res.status(404).json({ error: "Room not found" });
    return;
  }

  // Safety check
  const safetyCheck = checkMessageSafety(text);
  if (safetyCheck.isHarmful) {
    // Insert a system warning message
    await db.insert(chatMessagesTable).values({
      roomId,
      userId: req.user!.id,
      content: `[SYSTEM: ${safetyCheck.warning} ${safetyCheck.linkLabel}]`,
      isFlagged: 1,
    });

    // Flag the room
    await db
      .update(chatRoomsTable)
      .set({ status: "flagged" })
      .where(eq(chatRoomsTable.id, roomId));

    return res.json({
      ok: false,
      blocked: true,
      warning: safetyCheck.warning,
      link: safetyCheck.link,
      linkLabel: safetyCheck.linkLabel,
    });
  }

  try {
    const [message] = await db
      .insert(chatMessagesTable)
      .values({
        roomId,
        userId: req.user!.id,
        content: text.trim(),
        isFlagged: 0,
      })
      .$returningId();

    res.json({
      ok: true,
      message: {
        id: (message as any).id,
        roomId,
        userId: req.user!.id,
        content: text.trim(),
        isFlagged: false,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (e: any) {
    req.log.error({ err: e }, "Failed to send message");
    res.status(500).json({ error: "Failed to send message" });
  }
});

export default router;

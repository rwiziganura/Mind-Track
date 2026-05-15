import { eq, and, desc } from "drizzle-orm";
import { getDb } from "../db";
import { userProfilesTable, moodsTable, type DbUserProfile, type DbMood } from "../schema";

const ONLINE_WINDOW_MS = 60 * 1000; // 1 minute

const MOOD_OPPOSITES: Record<string, string[]> = {
  happy: ["sad"],
  sad: ["happy"],
  stressed: ["calm"],
  calm: ["stressed"],
  tired: ["happy"],
  confused: ["calm"],
  neutral: [],
};

export interface MatchScore {
  score: number;
  reasons: string[];
  sharedConditions: string[];
}

export interface MatchCandidate {
  id: number;
  username: string;
  mood: string;
  conditions: string[];
  matchPreference: string;
  online: boolean;
  score: number;
  strength: "High" | "Medium" | "Low";
  reasons: string[];
  sharedConditions: string[];
}

export interface UserProfileWithMood extends DbUserProfile {
  currentMood?: string;
}

function isOnline(lastActive: Date | string): boolean {
  const last = lastActive instanceof Date ? lastActive : new Date(lastActive);
  return Date.now() - last.getTime() < ONLINE_WINDOW_MS;
}

function strengthLabel(score: number): "High" | "Medium" | "Low" {
  if (score >= 50) return "High";
  if (score >= 20) return "Medium";
  return "Low";
}

export function calculateMatchScore(
  myProfile: UserProfileWithMood,
  otherProfile: UserProfileWithMood
): MatchScore {
  let score = 0;
  const reasons: string[] = [];
  const myConditions = myProfile.conditions ? JSON.parse(myProfile.conditions) : [];
  const otherConditions = otherProfile.conditions ? JSON.parse(otherProfile.conditions) : [];
  
  const sharedConditions = myConditions.filter((c: string) => 
    otherConditions.includes(c)
  );

  // Same mood: +50 points
  if (myProfile.currentMood && otherProfile.currentMood && 
      myProfile.currentMood === otherProfile.currentMood) {
    score += 50;
    reasons.push("same mood");
  }

  // Shared conditions: +30 points per shared condition
  if (sharedConditions.length > 0) {
    score += 30 * sharedConditions.length;
    reasons.push(`${sharedConditions.length} shared condition${sharedConditions.length > 1 ? "s" : ""}`);
  }

  // Support pairing (opposite moods): +10 points
  const wantsSupport = myProfile.matchPreference === "support" || 
                       otherProfile.matchPreference === "support";
  if (wantsSupport && myProfile.currentMood && otherProfile.currentMood) {
    const opposites = MOOD_OPPOSITES[myProfile.currentMood.toLowerCase()] || [];
    if (opposites.includes(otherProfile.currentMood.toLowerCase())) {
      score += 10;
      reasons.push("supportive opposite mood");
    }
  }

  return { score, reasons, sharedConditions };
}

export async function findMatches(userId: number): Promise<MatchCandidate[]> {
  const db = getDb();
  if (!db) return [];

  // Get current user's profile and latest mood
  const myProfile = await db.query.userProfilesTable.findFirst({
    where: eq(userProfilesTable.userId, userId),
  });

  if (!myProfile) return [];

  const myLatestMood = await db.query.moodsTable.findFirst({
    where: eq(moodsTable.userId, userId),
    orderBy: [desc(moodsTable.createdAt)],
  });

  const myProfileWithMood: UserProfileWithMood = {
    ...myProfile,
    currentMood: myLatestMood?.mood,
  };

  // Get all other users with profiles
  const allProfiles = await db.query.userProfilesTable.findMany();
  
  const candidates: MatchCandidate[] = [];

  for (const profile of allProfiles) {
    if (profile.userId === userId) continue;

    // Get their latest mood
    const theirLatestMood = await db.query.moodsTable.findFirst({
      where: eq(moodsTable.userId, profile.userId),
      orderBy: [desc(moodsTable.createdAt)],
    });

    const theirProfileWithMood: UserProfileWithMood = {
      ...profile,
      currentMood: theirLatestMood?.mood,
    };

    const { score, reasons, sharedConditions } = calculateMatchScore(
      myProfileWithMood,
      theirProfileWithMood
    );

    if (score <= 0) continue;

    candidates.push({
      id: profile.userId,
      username: profile.anonymousUsername,
      mood: theirLatestMood?.mood || "Unknown",
      conditions: profile.conditions ? JSON.parse(profile.conditions) : [],
      matchPreference: profile.matchPreference,
      online: isOnline(profile.lastActive),
      score,
      strength: strengthLabel(score),
      reasons,
      sharedConditions,
    });
  }

  // Sort by online status first, then by score
  candidates.sort((a, b) => {
    if (b.online !== a.online) return b.online ? 1 : -1;
    return b.score - a.score;
  });

  return candidates;
}

export async function updateLastActive(userId: number): Promise<void> {
  const db = getDb();
  if (!db) return;

  await db
    .update(userProfilesTable)
    .set({ lastActive: new Date() })
    .where(eq(userProfilesTable.userId, userId));
}

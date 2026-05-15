import {
  mysqlTable,
  int,
  varchar,
  text,
  timestamp,
  index,
  uniqueIndex,
  tinyint,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

export const usersTable = mysqlTable(
  "users",
  {
    id: int("id").primaryKey().autoincrement(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => ({
    emailUq: uniqueIndex("users_email_uq").on(t.email),
  }),
);

export const moodsTable = mysqlTable(
  "moods",
  {
    id: int("id").primaryKey().autoincrement(),
    userId: int("user_id").notNull(),
    mood: varchar("mood", { length: 20 }).notNull(),
    note: text("note"),
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => ({
    userIdIdx: index("moods_user_id_idx").on(t.userId),
    createdAtIdx: index("moods_created_at_idx").on(t.createdAt),
  }),
);

export const journalEntriesTable = mysqlTable(
  "journal_entries",
  {
    id: int("id").primaryKey().autoincrement(),
    userId: int("user_id").notNull(),
    role: varchar("role", { length: 20 }).notNull(), // "user" | "system"
    content: text("content").notNull(),
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => ({
    userIdIdx: index("journal_user_id_idx").on(t.userId),
    createdAtIdx: index("journal_created_at_idx").on(t.createdAt),
  }),
);

export const userProfilesTable = mysqlTable(
  "user_profiles",
  {
    id: int("id").primaryKey().autoincrement(),
    userId: int("user_id").notNull().unique(),
    anonymousUsername: varchar("anonymous_username", { length: 50 }).notNull(),
    conditions: text("conditions"), // JSON array of condition strings
    matchPreference: varchar("match_preference", { length: 20 }).notNull(), // "same" | "support"
    onboardingCompleted: timestamp("onboarding_completed"),
    lastActive: timestamp("last_active").notNull().default(sql`CURRENT_TIMESTAMP`),
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => ({
    userIdUq: uniqueIndex("user_profiles_user_id_uq").on(t.userId),
    lastActiveIdx: index("user_profiles_last_active_idx").on(t.lastActive),
  }),
);

export const chatRoomsTable = mysqlTable(
  "chat_rooms",
  {
    id: int("id").primaryKey().autoincrement(),
    user1Id: int("user1_id").notNull(),
    user2Id: int("user2_id").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("active"), // "active" | "flagged" | "closed"
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => ({
    user1Idx: index("chat_rooms_user1_idx").on(t.user1Id),
    user2Idx: index("chat_rooms_user2_idx").on(t.user2Id),
    usersIdx: index("chat_rooms_users_idx").on(t.user1Id, t.user2Id),
  }),
);

export const chatMessagesTable = mysqlTable(
  "chat_messages",
  {
    id: int("id").primaryKey().autoincrement(),
    roomId: int("room_id").notNull(),
    userId: int("user_id").notNull(),
    content: text("content").notNull(),
    isFlagged: tinyint("is_flagged").notNull().default(0), // 0 = false, 1 = true
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => ({
    roomIdIdx: index("chat_messages_room_id_idx").on(t.roomId),
    createdAtIdx: index("chat_messages_created_at_idx").on(t.createdAt),
  }),
);

export type DbUser = typeof usersTable.$inferSelect;
export type DbMood = typeof moodsTable.$inferSelect;
export type DbJournalEntry = typeof journalEntriesTable.$inferSelect;
export type DbUserProfile = typeof userProfilesTable.$inferSelect;
export type DbChatRoom = typeof chatRoomsTable.$inferSelect;
export type DbChatMessage = typeof chatMessagesTable.$inferSelect;


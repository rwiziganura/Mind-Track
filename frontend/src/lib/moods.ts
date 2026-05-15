import type { MoodType } from "@/lib/api";

export const moodConfig: Record<MoodType, { label: string; color: string; emoji: string; score: number }> = {
  Happy: { label: "Happy", color: "var(--chart-1)", emoji: "😄", score: 5 },
  Calm: { label: "Calm", color: "var(--chart-2)", emoji: "😌", score: 4 },
  Neutral: { label: "Neutral", color: "var(--chart-3)", emoji: "😐", score: 3 },
  Sad: { label: "Sad", color: "var(--chart-4)", emoji: "😢", score: 2 },
  Stressed: { label: "Stressed", color: "var(--chart-5)", emoji: "😤", score: 1 },
};

export const moodColors: Record<MoodType, string> = {
  Happy: "hsl(var(--chart-1))",
  Calm: "hsl(var(--chart-2))",
  Neutral: "hsl(var(--chart-3))",
  Sad: "hsl(var(--chart-4))",
  Stressed: "hsl(var(--chart-5))",
};

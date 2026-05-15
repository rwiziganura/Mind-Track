import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/auth-context";

export type MoodType = "Happy" | "Calm" | "Neutral" | "Sad" | "Stressed";

export type MoodRow = {
  id: number;
  userId: number;
  mood: MoodType;
  note: string | null;
  createdAt: string;
};

export type MoodStats = {
  totalEntries: number;
  countByMood: { mood: MoodType; count: number }[];
  mostCommonMood: MoodType | null;
  currentStreak: { mood: MoodType | null; days: number };
  recentEntries: MoodRow[];
  insights: { type: string; title: string; message: string }[];
  averageMoodScore: number;
  stability: {
    level: "stable" | "mostlyStable" | "unstable" | "unknown";
    message: string;
    score: number;
  };
  riskAlert: { triggered: boolean; title: string; message: string };
};

export type MoodTimelinePoint = {
  date: string;
  averageScore: number;
  entryCount: number;
  dominantMood: MoodType | null;
};

export type JournalEntry = {
  id: number;
  role: "user" | "system";
  content: string;
  createdAt: string;
};

function getApiBaseUrl() {
  return (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:3001/api";
}

async function apiFetch<T>(path: string, opts: RequestInit & { token?: string | null } = {}): Promise<T> {
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...opts,
    headers: {
      ...(opts.headers ?? {}),
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error ?? "Request failed");
  return data as T;
}

export function useMoods() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["moods"],
    queryFn: () => apiFetch<MoodRow[]>("/moods", { token }),
    enabled: Boolean(token),
  });
}

export function useMoodStats() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["moods", "stats"],
    queryFn: () => apiFetch<MoodStats>("/moods/stats", { token }),
    enabled: Boolean(token),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useMoodTimeline(days: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["moods", "timeline", days],
    queryFn: () => apiFetch<MoodTimelinePoint[]>(`/moods/timeline?days=${days}`, { token }),
    enabled: Boolean(token),
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useMotivation() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["moods", "motivation"],
    queryFn: () => apiFetch<{ message: string; author: string | null }>("/moods/motivation", { token }),
    enabled: Boolean(token),
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useCreateMood() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (args: { mood: MoodType; note?: string | null }) =>
      apiFetch<MoodRow>("/moods", {
        method: "POST",
        token,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(args),
      }),
  });
}

export function useDeleteMood() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch<{ success: boolean }>(`/moods/${id}`, {
        method: "DELETE",
        token,
      }),
  });
}

export function useJournal() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["journal"],
    queryFn: () => apiFetch<JournalEntry[]>("/journal", { token }),
    enabled: Boolean(token),
  });
}

export function useJournalSendMessage() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (content: string) =>
      apiFetch<{ reply: string; id: number | null }>("/journal/message", {
        method: "POST",
        token,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      }),
  });
}

export function useJournalClear() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ success: boolean }>("/journal", {
        method: "DELETE",
        token,
      }),
  });
}

// Matching & Chat API types
export type MatchCandidate = {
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
};

export type ChatMessage = {
  id: number;
  roomId: number;
  userId: number;
  content: string;
  isFlagged: boolean;
  createdAt: string;
};

export type ChatPeer = {
  id: number;
  username: string;
  mood: string;
  online: boolean;
};

export type UserProfile = {
  username: string;
  conditions: string[];
  matchPreference: string;
  currentMood: string | null;
};

// Onboarding
export function useCompleteOnboarding() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (data: { mood: MoodType; conditions: string[]; matchPreference: "same" | "support" }) =>
      apiFetch<{ success: boolean }>("/onboarding/complete", {
        method: "POST",
        token,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      }),
  });
}

export function useOnboardingStatus() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["onboarding", "status"],
    queryFn: () => apiFetch<{ completed: boolean; username: string | null }>("/onboarding/status", { token }),
    enabled: Boolean(token),
  });
}

// Profile
export function useUserProfile() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["profile"],
    queryFn: () => apiFetch<UserProfile>("/profile", { token }),
    enabled: Boolean(token),
  });
}

// Heartbeat
export function useSendHeartbeat() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ ok: boolean }>("/heartbeat", {
        method: "POST",
        token,
      }),
  });
}

// Matches
export function useMatches() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["matches"],
    queryFn: () => apiFetch<{ matches: MatchCandidate[] }>("/matches", { token }),
    enabled: Boolean(token),
    refetchInterval: 8000,
  });
}

// Chat
export function useStartChat() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (targetUserId: number) =>
      apiFetch<{ roomId: number; peer: ChatPeer }>("/chat/start", {
        method: "POST",
        token,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetUserId }),
      }),
  });
}

export function useChatRoom(roomId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["chat", "room", roomId],
    queryFn: () => apiFetch<{ roomId: number; status: string; peer: ChatPeer | null }>(`/chat/${roomId}`, { token }),
    enabled: Boolean(token) && roomId > 0,
  });
}

export function useChatMessages(roomId: number, since: number = 0) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["chat", "messages", roomId, since],
    queryFn: () => apiFetch<{ messages: ChatMessage[]; peer: ChatPeer | null; now: number }>(`/chat/${roomId}/messages?since=${since}`, { token }),
    enabled: Boolean(token) && roomId > 0,
    refetchInterval: 1500,
  });
}

export function useSendMessage() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: ({ roomId, text }: { roomId: number; text: string }) =>
      apiFetch<{ ok: boolean; blocked?: boolean; warning?: string; link?: string; linkLabel?: string; message?: ChatMessage }>(`/chat/${roomId}/messages`, {
        method: "POST",
        token,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      }),
  });
}

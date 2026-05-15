import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

type AuthUser = { id: number; email: string };
type AuthState = {
  token: string | null;
  user: AuthUser | null;
  isReady: boolean;
  login: (args: { email: string; password: string }) => Promise<void>;
  register: (args: { email: string; password: string }) => Promise<void>;
  logout: () => void;
  userId: number | null;
};

const AuthContext = createContext<AuthState | null>(null);

const TOKEN_KEY = "mindtrack_token";

function getApiBaseUrl() {
  return (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:3001/api";
}

async function authRequest<T>(
  path: string,
  body: unknown,
): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error ?? "Request failed");
  return data;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadMe() {
      if (!token) {
        setIsReady(true);
        return;
      }
      try {
        const res = await fetch(`${getApiBaseUrl()}/auth/me`, {
          headers: { authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error("Not authenticated");
        if (!cancelled) setUser(data.user ?? null);
      } catch {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setIsReady(true);
      }
    }
    loadMe();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const value = useMemo<AuthState>(
    () => ({
      token,
      user,
      isReady,
      userId: user?.id ?? null,
      async login({ email, password }) {
        const data = await authRequest("/auth/login", { email, password });
        localStorage.setItem(TOKEN_KEY, data.token);
        setToken(data.token);
        setUser(data.user);
      },
      async register({ email, password }) {
        const data = await authRequest("/auth/register", { email, password });
        localStorage.setItem(TOKEN_KEY, data.token);
        setToken(data.token);
        setUser(data.user);
      },
      logout() {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      },
    }),
    [token, user, isReady],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}


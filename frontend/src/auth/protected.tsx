import React, { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "./auth-context";
import { useOnboardingStatus } from "@/lib/api";

export function Protected({ children }: { children: React.ReactNode }) {
  const { user, isReady, token } = useAuth();
  const [, setLocation] = useLocation();
  const { data: onboardingStatus } = useOnboardingStatus();

  useEffect(() => {
    if (isReady && !user) {
      setLocation("/login");
    }
  }, [isReady, user, setLocation]);

  useEffect(() => {
    if (isReady && user && token && onboardingStatus && !onboardingStatus.completed) {
      // Don't redirect if already on onboarding page
      const currentPath = window.location.pathname;
      if (currentPath !== "/onboarding") {
        setLocation("/onboarding");
      }
    }
  }, [isReady, user, token, onboardingStatus, setLocation]);

  if (!isReady) return null;
  if (!user) return null;
  // Allow the onboarding page itself to render even when incomplete
  const currentPath = window.location.pathname.replace(import.meta.env.BASE_URL.replace(/\/$/, ""), "") || "/";
  if (onboardingStatus && !onboardingStatus.completed && currentPath !== "/onboarding") return null;
  return <>{children}</>;
}


import { Link, useLocation } from "wouter";
import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/auth/auth-context";

export function Nav() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  if (location === "/") return null;

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-primary transition-colors hover:text-primary/80">
          <Activity className="h-5 w-5" />
          <span>MindTrack</span>
        </Link>
        <nav className="flex items-center gap-4 sm:gap-6">
          {user ? (
            <>
              <Link
                href="/track"
                className={`text-sm font-medium transition-colors hover:text-primary ${location === "/track" ? "text-primary" : "text-muted-foreground"}`}
              >
                Track Mood
              </Link>
              <Link
                href="/dashboard"
                className={`text-sm font-medium transition-colors hover:text-primary ${location === "/dashboard" ? "text-primary" : "text-muted-foreground"}`}
              >
                Dashboard
              </Link>
              <Link
                href="/calm"
                className={`text-sm font-medium transition-colors hover:text-primary ${location === "/calm" ? "text-primary" : "text-muted-foreground"}`}
              >
                Calm
              </Link>
              <Link
                href="/journal"
                className={`text-sm font-medium transition-colors hover:text-primary ${location === "/journal" ? "text-primary" : "text-muted-foreground"}`}
              >
                Journal
              </Link>
              <Link
                href="/support"
                className={`text-sm font-medium transition-colors hover:text-primary ${location === "/support" ? "text-primary" : "text-muted-foreground"}`}
              >
                Support
              </Link>
              <div className="hidden md:flex items-center gap-2 border-l pl-6 text-sm text-muted-foreground">
                <span>{user.email}</span>
                <Button variant="ghost" size="sm" onClick={logout}>
                  Logout
                </Button>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={`text-sm font-medium transition-colors hover:text-primary ${location === "/login" ? "text-primary" : "text-muted-foreground"}`}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={`text-sm font-medium transition-colors hover:text-primary ${location === "/register" ? "text-primary" : "text-muted-foreground"}`}
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

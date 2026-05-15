import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Activity, Smile, TrendingUp, Sparkles } from "lucide-react";
import { useAuth } from "@/auth/auth-context";

export function Landing() {
  const { user } = useAuth();
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] p-4 overflow-hidden relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--color-primary)_0%,transparent_50%)] opacity-10 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,var(--color-secondary)_0%,transparent_50%)] opacity-10 pointer-events-none" />
      
      <motion.div 
        className="max-w-3xl text-center space-y-8 relative z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary mb-4">
          <Activity className="w-4 h-4" />
          <span className="text-sm font-medium">MindTrack</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-foreground font-serif">
          Track Your Mood.<br />
          <span className="text-primary italic">Understand Yourself.</span>
        </h1>
        
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          A simple, intentional space to pause and reflect. Log your daily emotions and discover the patterns that shape your well-being.
        </p>

        <div className="pt-4 pb-8 flex flex-col sm:flex-row items-center justify-center gap-8">
          <div className="flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-full bg-chart-1/20 text-chart-1 flex items-center justify-center">
              <Smile className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-foreground">1. Check In</p>
              <p className="text-sm text-muted-foreground">Pick a mood</p>
            </div>
          </div>
          <div className="hidden sm:block w-8 h-px bg-border" />
          <div className="flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-full bg-chart-3/20 text-chart-3 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-foreground">2. Reflect</p>
              <p className="text-sm text-muted-foreground">Add a quick note</p>
            </div>
          </div>
          <div className="hidden sm:block w-8 h-px bg-border" />
          <div className="flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-full bg-chart-2/20 text-chart-2 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-foreground">3. Learn</p>
              <p className="text-sm text-muted-foreground">View your insights</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-center justify-center pt-2">
          {user ? (
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
              <Button
                asChild
                size="lg"
                className="rounded-full px-8 text-lg h-14 shadow-lg hover:shadow-xl transition-all"
              >
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
            </motion.div>
          ) : (
            <>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-8 text-lg h-14 shadow-lg hover:shadow-xl transition-all"
                >
                  <Link href="/login">Login</Link>
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Button asChild size="lg" variant="outline" className="rounded-full px-8 text-lg h-14">
                  <Link href="/register">Register</Link>
                </Button>
              </motion.div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}

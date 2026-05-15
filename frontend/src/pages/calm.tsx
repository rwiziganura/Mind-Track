import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Wind, Pause, Play, RotateCcw, Check } from "lucide-react";

const PHASES = [
  { label: "Inhale", duration: 4000, scale: 1.5, opacity: 0.8 },
  { label: "Hold", duration: 4000, scale: 1.5, opacity: 0.6 },
  { label: "Exhale", duration: 4000, scale: 1, opacity: 0.8 },
  { label: "Rest", duration: 2000, scale: 1, opacity: 0.6 },
];

const MESSAGES = [
  "Notice the breath, not the thoughts.",
  "You are exactly where you need to be.",
  "Soften your shoulders.",
  "Inhale calm, exhale tension."
];

export function Calm() {
  const [, setLocation] = useLocation();
  const [isActive, setIsActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutes
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      setIsDone(true);
    }
    return () => clearInterval(timer);
  }, [isActive, timeLeft]);

  useEffect(() => {
    let phaseTimer: NodeJS.Timeout;
    if (isActive) {
      const currentPhase = PHASES[phaseIndex];
      phaseTimer = setTimeout(() => {
        setPhaseIndex((prev) => (prev + 1) % PHASES.length);
        if (phaseIndex === PHASES.length - 1) {
          setMessageIndex((prev) => (prev + 1) % MESSAGES.length);
        }
      }, currentPhase.duration);
    } else {
      setPhaseIndex(0);
    }
    return () => clearTimeout(phaseTimer);
  }, [isActive, phaseIndex]);

  const toggleTimer = () => setIsActive(!isActive);
  
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(120);
    setPhaseIndex(0);
    setIsDone(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const currentPhase = PHASES[phaseIndex];

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] p-4 bg-background">
      <div className="max-w-md w-full text-center space-y-12">
        <div className="space-y-2">
          <h1 className="text-3xl font-serif text-foreground">Calm Zone</h1>
          <p className="text-muted-foreground">Take 2 minutes to reset.</p>
        </div>

        {isDone ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center space-y-6 py-12"
          >
            <div className="w-20 h-20 bg-secondary/20 text-secondary-foreground rounded-full flex items-center justify-center">
              <Check className="w-10 h-10" />
            </div>
            <p className="text-lg font-medium">You've completed your breathing exercise.</p>
            <Button size="lg" className="rounded-full px-8" onClick={() => setLocation("/dashboard")}>
              Done
            </Button>
          </motion.div>
        ) : (
          <>
            <div className="text-4xl font-mono tracking-wider font-light text-foreground/80">
              {formatTime(timeLeft)}
            </div>

            <div className="relative h-64 w-full flex items-center justify-center">
              <motion.div
                className="absolute w-32 h-32 rounded-full bg-secondary/30"
                animate={isActive ? {
                  scale: currentPhase.scale,
                  opacity: currentPhase.opacity,
                } : { scale: 1, opacity: 0.5 }}
                transition={{ duration: isActive ? currentPhase.duration / 1000 : 1, ease: "easeInOut" }}
              />
              <motion.div
                className="absolute w-24 h-24 rounded-full bg-secondary/50 flex items-center justify-center shadow-lg"
                animate={isActive ? {
                  scale: currentPhase.scale * 0.9,
                } : { scale: 1 }}
                transition={{ duration: isActive ? currentPhase.duration / 1000 : 1, ease: "easeInOut" }}
              >
                <span className="text-secondary-foreground font-medium tracking-wide">
                  {isActive ? currentPhase.label : "Ready"}
                </span>
              </motion.div>
            </div>

            <div className="h-8">
              <AnimatePresence mode="wait">
                <motion.p
                  key={messageIndex}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="text-muted-foreground italic text-sm"
                >
                  {MESSAGES[messageIndex]}
                </motion.p>
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-center gap-4">
              <Button
                variant="outline"
                size="icon"
                className="w-12 h-12 rounded-full border-muted-foreground/20 text-muted-foreground"
                onClick={resetTimer}
              >
                <RotateCcw className="w-5 h-5" />
              </Button>
              <Button
                size="icon"
                className="w-16 h-16 rounded-full shadow-md"
                onClick={toggleTimer}
              >
                {isActive ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

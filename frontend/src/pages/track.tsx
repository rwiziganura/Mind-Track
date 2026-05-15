import { useState } from "react";
import { useLocation, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { moodConfig } from "@/lib/moods";
import { useCreateMood, type MoodType } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, ArrowRight, Heart, Wind, LayoutDashboard } from "lucide-react";

export function Track() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);
  const [note, setNote] = useState("");
  const [submittedMood, setSubmittedMood] = useState<MoodType | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const createMood = useCreateMood();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    // Validate mood selection
    if (!selectedMood) {
      setError("Please select how you are feeling today.");
      return;
    }

    // Validate mood is one of the allowed values
    const validMoods = Object.keys(moodConfig) as MoodType[];
    if (!validMoods.includes(selectedMood)) {
      setError("Invalid mood selection. Please select a valid mood.");
      return;
    }

    // Only proceed with API call if all validations pass
    createMood.mutate(
      { mood: selectedMood, note: note.trim() || null },
      {
        onSuccess: () => {
          toast({
            title: "Mood logged",
            description: "Your check-in has been saved successfully.",
          });
          
          // Force immediate refetch so dashboard shows fresh data without a page reload
          queryClient.invalidateQueries({ queryKey: ["moods"], refetchType: "all" });
          queryClient.invalidateQueries({ queryKey: ["moods", "stats"], refetchType: "all" });
          queryClient.invalidateQueries({ queryKey: ["moods", "timeline", 30], refetchType: "all" });
          queryClient.invalidateQueries({ queryKey: ["moods", "motivation"], refetchType: "all" });
          // Mood also affects peer matching, refresh those too
          queryClient.invalidateQueries({ queryKey: ["profile"], refetchType: "all" });
          queryClient.invalidateQueries({ queryKey: ["matches"], refetchType: "all" });
          
          setSubmittedMood(selectedMood);
          setSelectedMood(null);
          setNote("");
        },
        onError: (err: any) => {
          // Extract user-friendly error message from response
          let msg = "Something went wrong. Please try again.";
          if (err?.message) {
            msg = err.message;
          } else if (err?.response?.data?.error) {
            msg = err.response.data.error;
          } else if (typeof err === 'string') {
            msg = err;
          }
          
          // Clean up any technical details from the error message
          msg = msg.replace(/^[^{]*{/g, '').replace(/}[^}]*$/g, '').trim();
          if (msg.startsWith('"') && msg.endsWith('"')) {
            msg = msg.slice(1, -1);
          }
          
          setError(msg);
          toast({
            title: "Failed to save",
            description: msg,
            variant: "destructive",
          });
        }
      }
    );
  };

  const getSupportiveMessage = (mood: MoodType) => {
    switch (mood) {
      case "Sad":
        return {
          message: "I'm here for you. Want to write about what happened?",
          buttonText: "Open Journal",
          href: "/journal",
          icon: <Heart className="w-4 h-4 mr-2" />
        };
      case "Stressed":
        return {
          message: "Try taking a short break or a breathing exercise.",
          buttonText: "Go to Calm Zone",
          href: "/calm",
          icon: <Wind className="w-4 h-4 mr-2" />
        };
      case "Happy":
        return {
          message: "That's great! Keep doing what makes you feel good.",
          buttonText: "View your dashboard",
          href: "/dashboard",
          icon: <LayoutDashboard className="w-4 h-4 mr-2" />
        };
      case "Calm":
        return {
          message: "Nice, you're in a balanced state. Keep it up.",
          buttonText: "View your dashboard",
          href: "/dashboard",
          icon: <LayoutDashboard className="w-4 h-4 mr-2" />
        };
      case "Neutral":
      default:
        return {
          message: "Thanks for checking in. Every entry helps you understand yourself better.",
          buttonText: "View your dashboard",
          href: "/dashboard",
          icon: <LayoutDashboard className="w-4 h-4 mr-2" />
        };
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 py-8 md:py-12 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="border-none shadow-xl bg-card/50 backdrop-blur">
          <CardHeader className="text-center pb-8">
            <CardTitle className="text-3xl font-serif">How are you feeling?</CardTitle>
            <CardDescription className="text-base">Select how you feel today. You can update this anytime.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">
              {error && (
                <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                  {error}
                </div>
              )}
              
              <div className="space-y-4 pt-4">
                <Label className="text-muted-foreground">Select your mood</Label>
                <div className="grid grid-cols-5 gap-2 sm:gap-4">
                  {(Object.entries(moodConfig) as [MoodType, typeof moodConfig[MoodType]][]).map(([type, config]) => {
                    const isSelected = selectedMood === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedMood(type)}
                        className={`
                          relative flex flex-col items-center justify-center p-3 sm:p-6 rounded-2xl sm:rounded-3xl transition-all duration-300
                          ${isSelected ? "bg-background shadow-md scale-110 z-10 ring-2 ring-primary/20" : "hover:bg-muted/50 hover:scale-105 opacity-70 hover:opacity-100"}
                        `}
                      >
                        <span className="text-4xl sm:text-6xl mb-2 drop-shadow-sm">{config.emoji}</span>
                        <span className={`text-xs sm:text-sm font-medium ${isSelected ? "text-foreground" : "text-muted-foreground"}`}>
                          {config.label}
                        </span>
                        {isSelected && (
                          <motion.div
                            layoutId="mood-indicator"
                            className="absolute -bottom-2 w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: config.color }}
                            initial={false}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence>
                {selectedMood && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-3 overflow-hidden pt-4"
                  >
                    <Label htmlFor="note" className="text-muted-foreground">Any thoughts? (Optional) — Your data is private and safe.</Label>
                    <Textarea
                      id="note"
                      placeholder="What's making you feel this way?"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="resize-none h-32 bg-background/50"
                      maxLength={500}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="pt-4 flex justify-end">
                <Button 
                  type="submit" 
                  size="lg" 
                  disabled={!selectedMood || createMood.isPending}
                  className="rounded-full px-8"
                >
                  {createMood.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <>
                      Save Check-in <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>

            </form>
          </CardContent>
        </Card>
      </motion.div>

      <AnimatePresence>
        {submittedMood && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <Card className="border border-secondary/20 bg-secondary/5 shadow-sm overflow-hidden relative">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-secondary/40" />
              <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
                <div className="flex-1 space-y-1">
                  <p className="text-foreground font-medium text-lg">
                    {getSupportiveMessage(submittedMood).message}
                  </p>
                </div>
                <div className="shrink-0">
                  <Button asChild variant="secondary" className="rounded-full shadow-sm">
                    <Link href={getSupportiveMessage(submittedMood).href}>
                      {getSupportiveMessage(submittedMood).icon}
                      {getSupportiveMessage(submittedMood).buttonText}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

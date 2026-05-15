import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useCompleteOnboarding, type MoodType } from "@/lib/api";
import { moodConfig } from "@/lib/moods";
import { Heart, Users, Sparkles, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

const MOODS: MoodType[] = ["Happy", "Calm", "Neutral", "Sad", "Stressed"];
const CONDITIONS = [
  "stress", "anxiety", "sleep issues", "depression", "loneliness", "burnout"
];

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const completeOnboarding = useCompleteOnboarding();
  
  const [step, setStep] = useState(1);
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);
  const [selectedConditions, setSelectedConditions] = useState<Set<string>>(new Set());
  const [matchPreference, setMatchPreference] = useState<"same" | "support">("same");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleCondition = (condition: string) => {
    const newSet = new Set(selectedConditions);
    if (newSet.has(condition)) {
      newSet.delete(condition);
    } else {
      newSet.add(condition);
    }
    setSelectedConditions(newSet);
  };

  const handleNext = () => {
    if (step === 1 && selectedMood) {
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const handleComplete = async () => {
    if (!selectedMood) return;
    
    setIsSubmitting(true);
    try {
      await completeOnboarding.mutateAsync({
        mood: selectedMood,
        conditions: Array.from(selectedConditions),
        matchPreference,
      });
      toast({ description: "Welcome to MindTrack!" });
      setLocation("/dashboard");
    } catch (error: any) {
      toast({ 
        description: error?.message || "Failed to complete onboarding",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-teal-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-2 rounded-full transition-all duration-300 ${
                s <= step ? "bg-primary w-8" : "bg-primary/20 w-2"
              }`}
            />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="border-none shadow-xl bg-white/80 backdrop-blur">
            <CardHeader className="text-center pb-6">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center mx-auto mb-4">
                {step === 1 && <Heart className="w-8 h-8 text-white" />}
                {step === 2 && <Users className="w-8 h-8 text-white" />}
                {step === 3 && <Sparkles className="w-8 h-8 text-white" />}
              </div>
              <CardTitle className="text-2xl font-serif">
                {step === 1 && "How are you feeling?"}
                {step === 2 && "What are you working through?"}
                {step === 3 && "Who would you like to connect with?"}
              </CardTitle>
              <p className="text-muted-foreground mt-2">
                {step === 1 && "Select your current mood to help us understand you better."}
                {step === 2 && "Optional: Select any conditions you'd like to share."}
                {step === 3 && "Choose how you'd like to be matched with others."}
              </p>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Step 1: Mood Selection */}
              {step === 1 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {MOODS.map((mood) => (
                    <button
                      key={mood}
                      onClick={() => setSelectedMood(mood)}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        selectedMood === mood
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50 bg-background"
                      }`}
                    >
                      <div className="text-3xl mb-2">{moodConfig[mood].emoji}</div>
                      <div className="font-medium text-sm">{moodConfig[mood].label}</div>
                    </button>
                  ))}
                </div>
              )}

              {/* Step 2: Conditions */}
              {step === 2 && (
                <div className="flex flex-wrap gap-2">
                  {CONDITIONS.map((condition) => (
                    <button
                      key={condition}
                      onClick={() => toggleCondition(condition)}
                      className={`px-4 py-2 rounded-full border-2 transition-all flex items-center gap-2 ${
                        selectedConditions.has(condition)
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      {selectedConditions.has(condition) && (
                        <Check className="w-4 h-4" />
                      )}
                      <span className="capitalize">{condition}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Step 3: Match Preference */}
              {step === 3 && (
                <RadioGroup value={matchPreference} onValueChange={(v) => setMatchPreference(v as "same" | "support")}>
                  <div className="space-y-3">
                    <Label
                      htmlFor="same"
                      className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        matchPreference === "same"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <RadioGroupItem value="same" id="same" />
                      <div className="flex-1">
                        <div className="font-medium">Someone like me</div>
                        <div className="text-sm text-muted-foreground">
                          Match with people who have similar moods or conditions
                        </div>
                      </div>
                    </Label>

                    <Label
                      htmlFor="support"
                      className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        matchPreference === "support"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <RadioGroupItem value="support" id="support" />
                      <div className="flex-1">
                        <div className="font-medium">Someone who can support me</div>
                        <div className="text-sm text-muted-foreground">
                          Include supportive opposite-mood pairings too
                        </div>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>
              )}

              {/* Navigation */}
              <div className="flex justify-between pt-4">
                {step > 1 ? (
                  <Button
                    variant="outline"
                    onClick={() => setStep(step - 1)}
                    disabled={isSubmitting}
                  >
                    Back
                  </Button>
                ) : (
                  <div />
                )}

                {step < 3 ? (
                  <Button
                    onClick={handleNext}
                    disabled={(step === 1 && !selectedMood) || isSubmitting}
                    className="gap-2"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleComplete}
                    disabled={isSubmitting}
                    className="gap-2"
                  >
                    {isSubmitting ? "Completing..." : "Get Started"}
                    <Sparkles className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          You'll receive an anonymous username. Your real identity is never shared.
        </p>
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  useMoodStats,
  useMoodTimeline,
  useMotivation,
  useDeleteMood,
  useMatches,
  useUserProfile,
  useSendHeartbeat,
  useStartChat,
  type MoodType,
  type MatchCandidate,
} from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { moodConfig, moodColors } from "@/lib/moods";
import { formatDistanceToNow, parseISO, format } from "date-fns";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, 
  AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid 
} from "recharts";
import { 
  Activity, Flame, Calendar, Target, Sparkles, 
  Trash2, AlertCircle, Info, ThumbsUp, Loader2,
  TrendingUp, HeartHandshake, Waves, HelpCircle, Users, RefreshCw, MessageCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

type InsightType = "positive" | "warning" | "encouragement" | "info";

const asInsightType = (value: string): InsightType => {
  switch (value) {
    case "positive":
    case "warning":
    case "encouragement":
    case "info":
      return value;
    default:
      return "info";
  }
};

const InsightIcon = ({ type }: { type: InsightType }) => {
  switch (type) {
    case "positive": return <ThumbsUp className="w-5 h-5 text-chart-2" />;
    case "warning": return <AlertCircle className="w-5 h-5 text-chart-5" />;
    case "encouragement": return <Sparkles className="w-5 h-5 text-chart-4" />;
    case "info": default: return <Info className="w-5 h-5 text-chart-3" />;
  }
};

const InsightColorClass = (type: InsightType) => {
  switch (type) {
    case "positive": return "bg-chart-2/10 border-chart-2/20 text-chart-2";
    case "warning": return "bg-chart-5/10 border-chart-5/20 text-chart-5";
    case "encouragement": return "bg-chart-4/10 border-chart-4/20 text-chart-4";
    case "info": default: return "bg-chart-3/10 border-chart-3/20 text-chart-3";
  }
};

const StabilityIcon = ({ level }: { level: string }) => {
  switch (level) {
    case "stable":
    case "mostlyStable":
      return <HeartHandshake className="w-5 h-5 text-primary" />;
    case "unstable":
      return <Waves className="w-5 h-5 text-primary" />;
    case "unknown":
    default:
      return <HelpCircle className="w-5 h-5 text-primary" />;
  }
};

export function Dashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading } = useMoodStats();
  const { data: timeline, isLoading: timelineLoading } = useMoodTimeline(30);
  const { data: motivation, isLoading: motivationLoading } = useMotivation();
  const { data: matches, isLoading: matchesLoading } = useMatches();
  const { data: profile } = useUserProfile();
  const sendHeartbeat = useSendHeartbeat();
  const startChat = useStartChat();

  const deleteMood = useDeleteMood();

  // Send heartbeat every 15 seconds to maintain online status
  useEffect(() => {
    const interval = setInterval(() => {
      sendHeartbeat.mutate();
    }, 15000);
    return () => clearInterval(interval);
  }, [sendHeartbeat]);

  const handleDelete = (id: number) => {
    if (!confirm("Are you sure you want to delete this entry?")) return;
    
    deleteMood.mutate(id, {
      onSuccess: () => {
        toast({ description: "Entry deleted" });
        queryClient.invalidateQueries({ queryKey: ["moods", "stats"] });
        queryClient.invalidateQueries({ queryKey: ["moods", "timeline", 30] });
        queryClient.invalidateQueries({ queryKey: ["moods", "motivation"] });
        queryClient.invalidateQueries({ queryKey: ["moods"] });
      }
    });
  };

  const isLoading = statsLoading || timelineLoading || motivationLoading || matchesLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <Loader2 className="w-8 h-8 animate-spin text-primary/50" />
      </div>
    );
  }

  if (stats?.totalEntries === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] p-4 space-y-6 text-center">
        <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <Activity className="w-12 h-12" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold font-serif">No data yet</h2>
          <p className="text-muted-foreground max-w-sm mx-auto">
            Start by logging your mood to see your dashboard come to life. Your data is private and safe.
          </p>
        </div>
        <Button onClick={() => setLocation("/track")} size="lg" className="rounded-full">
          Log your first mood
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 py-8 space-y-8">
      
      <AnimatePresence>
        {stats?.riskAlert?.triggered && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border border-chart-5/30 bg-chart-5/5 shadow-sm">
              <CardContent className="p-6 sm:px-8 flex flex-col sm:flex-row items-center gap-6">
                <div className="p-3 bg-chart-5/10 rounded-full text-chart-5 shrink-0">
                  <HeartHandshake className="w-8 h-8" />
                </div>
                <div className="flex-1 space-y-2 text-center sm:text-left">
                  <h3 className="font-serif text-xl font-medium text-foreground">{stats.riskAlert.title}</h3>
                  <p className="text-muted-foreground">{stats.riskAlert.message}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Button asChild variant="outline" className="rounded-full bg-background/50 border-chart-5/20 text-foreground hover:bg-chart-5/10">
                    <Link href="/calm">Try Calm Zone</Link>
                  </Button>
                  <Button asChild className="rounded-full bg-chart-5 text-white hover:bg-chart-5/90">
                    <Link href="/support">Visit Support</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid md:grid-cols-2 gap-4">
        {motivation && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="h-full">
            <Card className="bg-primary/5 border-primary/20 shadow-none h-full">
              <CardContent className="p-6 h-full flex flex-col sm:flex-row items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-full text-primary shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div className="flex-1 space-y-1 text-center sm:text-left">
                  <p className="text-lg font-serif italic text-foreground/90">"{motivation.message}"</p>
                  {motivation.author && <p className="text-sm text-muted-foreground">— {motivation.author}</p>}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
        
        {stats?.stability && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="h-full">
            <Card className="bg-card border-none shadow-sm h-full">
              <CardContent className="p-6 h-full flex flex-col justify-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 rounded-full shrink-0">
                    <StabilityIcon level={stats.stability.level} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-foreground text-lg mb-1 capitalize">
                      {stats.stability.level.replace(/([A-Z])/g, ' $1').trim()}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {stats.stability.message}
                    </p>
                  </div>
                </div>
                {stats.stability.score !== undefined && (
                  <div className="space-y-1.5 mt-2">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Variable</span>
                      <span>Stable</span>
                    </div>
                    <Progress value={stats.stability.score * 100} className="h-1.5 bg-primary/10" />
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-none shadow-sm bg-card/50 backdrop-blur">
          <CardContent className="p-6 flex flex-col items-center text-center space-y-2">
            <Calendar className="w-5 h-5 text-muted-foreground" />
            <div className="text-3xl font-bold">{stats?.totalEntries || 0}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Total Entries</div>
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-sm bg-card/50 backdrop-blur">
          <CardContent className="p-6 flex flex-col items-center text-center space-y-2">
            <Flame className="w-5 h-5 text-chart-5" />
            <div className="text-3xl font-bold">{stats?.currentStreak?.days || 0}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Day Streak</div>
            {stats?.currentStreak?.mood && (
              <div className="text-[10px] text-muted-foreground mt-1">
                Mostly {moodConfig[stats.currentStreak.mood].label}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-card/50 backdrop-blur">
          <CardContent className="p-6 flex flex-col items-center text-center space-y-2">
            {stats?.mostCommonMood ? (
              <span className="text-2xl h-5 w-5 flex items-center justify-center" style={{ marginTop: '-4px' }}>
                {moodConfig[stats.mostCommonMood].emoji}
              </span>
            ) : (
              <Activity className="w-5 h-5 text-muted-foreground" />
            )}
            <div className="text-3xl font-bold">
              {stats?.mostCommonMood ? moodConfig[stats.mostCommonMood].label : "-"}
            </div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Common Mood</div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-card/50 backdrop-blur">
          <CardContent className="p-6 flex flex-col items-center text-center space-y-2">
            <Target className="w-5 h-5 text-primary" />
            <div className="text-3xl font-bold">{stats?.averageMoodScore?.toFixed(1) || "-"}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Avg Score</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        
        <div className="md:col-span-2 space-y-8">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-medium">Mood Over Time</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                {timeline && timeline.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => format(parseISO(val), 'MMM d')}
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        dy={10}
                      />
                      <YAxis 
                        domain={[1, 5]} 
                        ticks={[1,2,3,4,5]}
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <RechartsTooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        labelFormatter={(val) => format(parseISO(val as string), 'MMMM d, yyyy')}
                        formatter={(value: number) => [value.toFixed(1), 'Avg Score']}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="averageScore" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorScore)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                    Not enough data for timeline
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h3 className="text-lg font-medium">Recent Check-ins</h3>
            <div className="space-y-3">
              {stats?.recentEntries?.map((entry) => (
                <Card key={entry.id} className="border-none shadow-sm bg-card/50 overflow-hidden group">
                  <div className="flex flex-col sm:flex-row sm:items-center p-4 gap-4">
                    <div className="flex items-center gap-4 min-w-[140px]">
                      <div className="text-3xl bg-background w-12 h-12 rounded-xl flex items-center justify-center shadow-sm">
                        {moodConfig[entry.mood].emoji}
                      </div>
                      <div>
                        <div className="font-medium" style={{ color: moodColors[entry.mood] }}>
                          {moodConfig[entry.mood].label}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatDistanceToNow(parseISO(entry.createdAt), { addSuffix: true })}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex-1 text-sm text-foreground/80">
                      {entry.note ? entry.note : <span className="text-muted-foreground italic">No note added.</span>}
                    </div>

                    <div className="shrink-0 flex justify-end">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleDelete(entry.id)}
                        className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-medium">Mood Distribution</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <div className="h-[250px] w-full">
                {stats?.countByMood && stats.countByMood.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.countByMood}
                        dataKey="count"
                        nameKey="mood"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                      >
                        {stats.countByMood.map((entry) => (
                          <Cell key={`cell-${entry.mood}`} fill={moodColors[entry.mood]} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        formatter={(value: number, name: MoodType) => [value, moodConfig[name].label]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                    No data available
                  </div>
                )}
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                {stats?.countByMood?.map(entry => (
                  <div key={entry.mood} className="flex items-center gap-1.5 text-xs">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: moodColors[entry.mood] }} />
                    <span className="text-muted-foreground">{moodConfig[entry.mood].label}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {stats?.insights && stats.insights.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Insights</h3>
              <div className="space-y-3">
                {stats.insights.map((insight, idx) => (
                  <Card
                    key={idx}
                    className={`border border-l-4 shadow-sm ${InsightColorClass(asInsightType(insight.type))} bg-card text-card-foreground`}
                  >
                    <CardContent className="p-4 flex gap-3">
                      <div className="shrink-0 mt-0.5">
                        <InsightIcon type={asInsightType(insight.type)} />
                      </div>
                      <div className="space-y-1">
                        <div className="font-medium text-sm text-foreground">{insight.title}</div>
                        <div className="text-sm text-muted-foreground">{insight.message}</div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* People Available to Talk */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium flex items-center gap-2">
              <Users className="w-5 h-5" />
              People available to talk
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => queryClient.invalidateQueries({ queryKey: ["matches"] })}
              className="gap-1"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
          </div>

          {profile && (
            <Card className="border-none shadow-sm bg-primary/5">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                  {profile.username.charAt(0)}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm">{profile.username}</div>
                  <div className="text-xs text-muted-foreground">
                    Feeling {profile.currentMood || "Unknown"} · {profile.matchPreference === "support" ? "support pairing" : "similar people"}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            {matches && matches.matches.length > 0 ? (
              matches.matches.map((match) => (
                <Card key={match.id} className="border-none shadow-sm bg-card/50 hover:bg-card/80 transition-colors">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-background flex items-center justify-center text-2xl shadow-sm">
                      {moodConfig[match.mood as MoodType]?.emoji || "💬"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="font-medium truncate">{match.username}</div>
                        <div className={`w-2 h-2 rounded-full ${match.online ? "bg-green-500" : "bg-gray-400"}`} title={match.online ? "Online" : "Offline"} />
                      </div>
                      <div className="text-sm text-muted-foreground truncate">
                        {moodConfig[match.mood as MoodType]?.label || match.mood} · {match.reasons.join(" · ")}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        match.strength === "High" ? "bg-green-100 text-green-700" :
                        match.strength === "Medium" ? "bg-yellow-100 text-yellow-700" :
                        "bg-gray-100 text-gray-700"
                      }`}>
                        {match.strength} match
                      </span>
                      <Button
                        size="sm"
                        onClick={async () => {
                          try {
                            const res = await startChat.mutateAsync(match.id);
                            setLocation(`/chat/${res.roomId}`);
                          } catch (e: any) {
                            toast({ description: e?.message || "Failed to start chat", variant: "destructive" });
                          }
                        }}
                        disabled={!match.online || startChat.isPending}
                        className="gap-1"
                      >
                        {startChat.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" />}
                        Talk
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="border-none shadow-sm bg-card/50">
                <CardContent className="p-8 text-center">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <div className="text-muted-foreground">
                    No other people are around right now. Hang tight, or open this page in another browser/tab to test the matching.
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}

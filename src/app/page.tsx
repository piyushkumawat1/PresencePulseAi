"use client";

import { usePresence } from "@/context/PresenceContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  Smartphone,
  Clock,
  Zap,
  BellRing,
  TrendingUp,
  TrendingDown,
  Info,
  Sparkles,
  RefreshCw,
  Activity,
} from "lucide-react";
import { AIReflectionCard } from "@/components/AIReflectionCard";
import { BluetoothCard } from "@/components/BluetoothCard";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

function DistractionScoreRing({ score, color, label }: { score: number; color: string; label: string }) {
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const [animatedOffset, setAnimatedOffset] = useState(circumference);

  useEffect(() => {
    const timeout = setTimeout(() => setAnimatedOffset(offset), 100);
    return () => clearTimeout(timeout);
  }, [offset]);

  const ringColor = score < 35 ? "#22c55e" : score < 65 ? "#f59e0b" : "#ef4444";

  return (
    <div className="relative flex items-center justify-center w-44 h-44 mx-auto">
      {/* Background glow */}
      <div
        className="absolute inset-4 rounded-full opacity-20 blur-xl"
        style={{ backgroundColor: ringColor }}
      />
      <svg width="176" height="176" viewBox="0 0 176 176" className="absolute inset-0 -rotate-90">
        {/* Track */}
        <circle
          cx="88" cy="88" r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="10"
        />
        {/* Score arc */}
        <circle
          cx="88" cy="88" r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={animatedOffset}
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.5s ease" }}
        />
      </svg>
      {/* Center content */}
      <div className="text-center z-10">
        <div className="text-4xl font-bold" style={{ color: ringColor }}>{score}</div>
        <div className="text-xs text-zinc-400 mt-0.5">out of 100</div>
        <div className="text-sm font-semibold mt-1" style={{ color: ringColor }}>{label}</div>
      </div>
    </div>
  );
}

function StatCard({
  title, value, subtitle, icon: Icon, trend, color = "violet",
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  trend?: "up" | "down" | "neutral";
  color?: string;
}) {
  const colorMap: Record<string, string> = {
    violet: "bg-violet-500/10 text-violet-400",
    green: "bg-green-500/10 text-green-400",
    amber: "bg-amber-500/10 text-amber-400",
    red: "bg-red-500/10 text-red-400",
    blue: "bg-blue-500/10 text-blue-400",
  };

  return (
    <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center", colorMap[color])}>
            <Icon className="w-4.5 h-4.5" />
          </div>
          {trend && (
            <div className={cn("flex items-center gap-0.5 text-xs", trend === "up" ? "text-red-400" : trend === "down" ? "text-green-400" : "text-zinc-500")}>
              {trend === "up" ? <TrendingUp className="w-3 h-3" /> : trend === "down" ? <TrendingDown className="w-3 h-3" /> : null}
            </div>
          )}
        </div>
        <div className="text-2xl font-bold text-white">{value}</div>
        <div className="text-sm text-zinc-400 mt-1">{title}</div>
        {subtitle && <div className="text-xs text-zinc-600 mt-0.5">{subtitle}</div>}
      </CardContent>
    </Card>
  );
}

function NotificationBanner({ level, message, time }: { level: string; message: string; time: Date }) {
  const levelMap: Record<string, { cn: string; dot: string }> = {
    HIGH: { cn: "border-red-500/30 bg-red-500/5", dot: "bg-red-400" },
    MEDIUM: { cn: "border-amber-500/30 bg-amber-500/5", dot: "bg-amber-400" },
    LOW: { cn: "border-blue-500/30 bg-blue-500/5", dot: "bg-blue-400" },
  };
  const style = levelMap[level] ?? levelMap.LOW;

  return (
    <div className={cn("flex items-start gap-3 p-3 rounded-lg border", style.cn)}>
      <div className={cn("w-2 h-2 rounded-full mt-1.5 shrink-0", style.dot)} />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-zinc-200">{message}</p>
        <p className="text-xs text-zinc-500 mt-0.5">
          {time.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const {
    unlockCount, distractionScore, distractionLevel, distractionColor, distractionLabel,
    focusScore, totalScreenTime, appUsage, notifications, addUnlock, resetData, isResetting, peakHour,
  } = usePresence();

  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const handleReset = async () => {
    setShowResetConfirm(false);
    await resetData();
    setLastRefresh(new Date());
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  };

  const formatHour = (h: number) => {
    const s = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${s}${h < 12 ? "am" : "pm"}`;
  };

  const topApps = appUsage.slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · Live monitoring
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="border-zinc-700 text-zinc-400 hover:text-white gap-1.5"
            onClick={addUnlock}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Simulate Unlock
          </Button>

          {/* Reset Statistics button */}
          {resetDone ? (
            <span className="text-xs text-green-400 flex items-center gap-1 px-2">
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
              Reset complete
            </span>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={isResetting}
              className="border-zinc-700 text-zinc-400 hover:text-red-400 hover:border-red-500/30 gap-1.5"
              onClick={() => setShowResetConfirm(true)}
            >
              {isResetting
                ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                : <RefreshCw className="w-3.5 h-3.5" />}
              {isResetting ? "Resetting…" : "Reset Stats"}
            </Button>
          )}
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* --- Left: Distraction Score Ring --- */}
        <Card className="lg:col-span-1 bg-zinc-900/60 border-zinc-800/50 backdrop-blur glow-purple">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Distraction Score</CardTitle>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-3.5 h-3.5 text-zinc-500" />
                </TooltipTrigger>
                <TooltipContent className="max-w-48">
                  Score = (unlock freq × 0.5) + (short sessions × 0.3) + (app switches × 0.2), normalized 0–100
                </TooltipContent>
              </Tooltip>
            </div>
            <CardDescription>Real-time distraction index</CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <DistractionScoreRing score={distractionScore} color={distractionColor} label={distractionLabel} />
            <Separator className="my-4 bg-zinc-800/50" />
            <div className="grid grid-cols-2 gap-3 text-center">
              <div>
                <div className="text-xl font-bold text-green-400">{focusScore}</div>
                <div className="text-xs text-zinc-500">Focus Score</div>
              </div>
              <div>
                <div className="text-xl font-bold text-violet-400">{unlockCount}</div>
                <div className="text-xs text-zinc-500">Unlocks Today</div>
              </div>
            </div>
            <div className="mt-4">
              <Badge
                className={cn(
                  "w-full justify-center py-1 text-sm font-medium border",
                  distractionLevel === "LOW" ? "bg-green-500/10 text-green-400 border-green-500/20" :
                    distractionLevel === "MEDIUM" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                      "bg-red-500/10 text-red-400 border-red-500/20"
                )}
              >
                {distractionLevel === "LOW" ? "🎯 Focused Mode" : distractionLevel === "MEDIUM" ? "⚡ Moderate" : "🔴 High Distraction"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* --- Center: Stats grid + Notifications --- */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-4">
            <StatCard title="Screen Unlocks" value={unlockCount} icon={Smartphone} trend="up" color="violet" />
            <StatCard title="Screen Time" value={`${totalScreenTime}m`} icon={Clock} trend="up" color="amber" subtitle="today" />
            <StatCard title="Focus Score" value={focusScore} icon={Activity} color="green" subtitle={`${100 - focusScore} below perfect`} />
            <StatCard title="Peak Hour" value={formatHour(peakHour)} icon={Zap} color="blue" subtitle="most distractions" />
          </div>

          {/* App usage table */}
          <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Top Time-Sink Apps</CardTitle>
                <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400">Today</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-zinc-800/50">
                {topApps.map((app, i) => {
                  const pct = Math.round((app.totalTime / topApps[0].totalTime) * 100);
                  return (
                    <div key={app.packageName} className="flex items-center gap-3 px-5 py-3 hover:bg-zinc-800/30 transition-colors">
                      <span className="text-zinc-600 text-xs w-4">{i + 1}</span>
                      <span className="text-lg">{app.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-zinc-200">{app.appName}</span>
                          <span className="text-xs text-zinc-400">{app.totalTime}m</span>
                        </div>
                        <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${pct}%`, backgroundColor: app.color + "90" }}
                          />
                        </div>
                      </div>
                      <Badge
                        className={cn(
                          "text-[10px] border",
                          app.category === "social" || app.category === "entertainment"
                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                            : "bg-zinc-800 text-zinc-400 border-zinc-700"
                        )}
                      >
                        {app.opens} opens
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Row 2: Notifications + AI Reflection + Bluetooth */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notifications */}
        <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-violet-400" />
              <CardTitle className="text-base font-semibold">Awareness Nudges</CardTitle>
              {notifications.length > 0 && (
                <Badge className="ml-auto bg-red-500/15 text-red-400 border-red-500/20 text-xs">
                  {notifications.length} new
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {notifications.length === 0 ? (
              <div className="text-center py-8 text-zinc-500">
                <BellRing className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No nudges yet. Keep being focused! 🧘</p>
              </div>
            ) : (
              <ScrollArea className="h-52">
                <div className="space-y-2 pr-3">
                  {notifications.map((n) => (
                    <NotificationBanner key={n.id} level={n.level} message={n.message} time={n.time} />
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* AI Reflection */}
        <AIReflectionCard />

        {/* Bluetooth Social Context */}
        <BluetoothCard />
      </div>

      {/* Unlock Timeline */}
      <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4 text-violet-400" />
            Unlock Timeline — Last 8 Hours
          </CardTitle>
        </CardHeader>
        <CardContent>
          <UnlockTimeline />
        </CardContent>
      </Card>

      {/* Reset confirmation dialog */}
      <Dialog open={showResetConfirm} onOpenChange={setShowResetConfirm}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <RefreshCw className="w-4 h-4" />
              Reset all statistics?
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-sm">
              This will clear your unlock count, all notifications, and regenerate fresh analytics data.
              Supabase session and notification records will also be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="ghost"
              className="text-zinc-400 hover:text-white"
              onClick={() => setShowResetConfirm(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={isResetting}
              className="gap-1.5"
              onClick={handleReset}
            >
              {isResetting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              {isResetting ? "Resetting…" : "Reset Stats"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>

  );
}

function UnlockTimeline() {
  const { unlockTimeline } = usePresence();

  if (!unlockTimeline.length) {
    return <p className="text-xs text-zinc-500 text-center py-4">No timeline data yet</p>;
  }

  return (
    <ScrollArea className="h-48">
      <div className="space-y-0 relative">
        <div className="absolute left-4 top-0 bottom-0 w-px bg-zinc-800" />
        {unlockTimeline.slice(-20).reverse().map((ev) => {
          const isShort = ev.duration < 30;
          return (
            <div key={ev.timestamp} className="flex items-center gap-4 pl-10 pr-2 py-2 hover:bg-zinc-800/20 rounded relative">
              <div className={cn(
                "absolute left-3.5 w-2 h-2 rounded-full border-2 border-zinc-950",
                isShort ? "bg-red-400" : "bg-green-400"
              )} />
              <div className="flex-1 flex items-center justify-between">
                <div>
                  <span className="text-sm text-zinc-300">{ev.appOpened}</span>
                  <span className={cn("ml-2 text-xs", isShort ? "text-red-400" : "text-zinc-500")}>
                    {ev.duration}s {isShort ? "· short" : ""}
                  </span>
                </div>
                <span className="text-xs text-zinc-600">
                  {new Date(ev.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}
"use client";

import { usePresence } from "@/context/PresenceContext";
import {
    AreaChart, Area, BarChart, Bar, LineChart, Line,
    XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip, ResponsiveContainer, Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, Zap, TrendingUp, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

const CHART_THEME = {
    grid: "rgba(255,255,255,0.04)",
    text: "#71717a",
    violet: "#a78bfa",
    green: "#22c55e",
    amber: "#f59e0b",
    red: "#ef4444",
    blue: "#60a5fa",
};

const CustomTooltipStyle = {
    backgroundColor: "#18181b",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "8px",
    color: "#fafafa",
    fontSize: "12px",
};

function HourlyUnlockChart() {
    const { hourlyStats } = usePresence();
    const currentHour = new Date().getHours();
    const data = hourlyStats.map((h) => ({
        hour: h.hour === 0 ? "12am" : h.hour < 12 ? `${h.hour}am` : h.hour === 12 ? "12pm" : `${h.hour - 12}pm`,
        unlocks: h.unlocks,
        score: h.distractionScore,
        active: h.hour <= currentHour,
    }));

    return (
        <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Hourly Unlock Activity</CardTitle>
                <CardDescription>Screen unlocks per hour — today</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                        <defs>
                            <linearGradient id="unlockGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={CHART_THEME.violet} stopOpacity={0.3} />
                                <stop offset="95%" stopColor={CHART_THEME.violet} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME.grid} />
                        <XAxis dataKey="hour" tick={{ fill: CHART_THEME.text, fontSize: 10 }} tickLine={false} axisLine={false} interval={3} />
                        <YAxis tick={{ fill: CHART_THEME.text, fontSize: 10 }} tickLine={false} axisLine={false} />
                        <ReTooltip contentStyle={CustomTooltipStyle} />
                        <Area
                            type="monotone" dataKey="unlocks" name="Unlocks"
                            stroke={CHART_THEME.violet} fill="url(#unlockGrad)"
                            strokeWidth={2} dot={false} activeDot={{ r: 4, fill: CHART_THEME.violet }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}

function DistractionTrendChart() {
    const { dailyStats } = usePresence();
    return (
        <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">7-Day Distraction Trend</CardTitle>
                <CardDescription>Distraction vs Focus score daily</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={dailyStats} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME.grid} />
                        <XAxis dataKey="date" tick={{ fill: CHART_THEME.text, fontSize: 10 }} tickLine={false} axisLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fill: CHART_THEME.text, fontSize: 10 }} tickLine={false} axisLine={false} />
                        <ReTooltip contentStyle={CustomTooltipStyle} />
                        <Legend
                            formatter={(v) => <span style={{ color: "#a1a1aa", fontSize: 11 }}>{v}</span>}
                        />
                        <Line
                            type="monotone" dataKey="distractionScore" name="Distraction"
                            stroke={CHART_THEME.red} strokeWidth={2}
                            dot={{ fill: CHART_THEME.red, r: 3, strokeWidth: 0 }}
                            activeDot={{ r: 5 }}
                        />
                        <Line
                            type="monotone" dataKey="focusScore" name="Focus"
                            stroke={CHART_THEME.green} strokeWidth={2}
                            dot={{ fill: CHART_THEME.green, r: 3, strokeWidth: 0 }}
                            activeDot={{ r: 5 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}

function AppUsageChart() {
    const { appUsage } = usePresence();
    const data = appUsage.slice(0, 8).map((a) => ({
        name: a.appName.split("/")[0].split(" ")[0], // shorten names
        time: a.totalTime,
        opens: a.opens,
        fill: a.color,
    }));

    return (
        <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">App Usage by Time (min)</CardTitle>
                <CardDescription>Minutes spent per app today</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME.grid} />
                        <XAxis dataKey="name" tick={{ fill: CHART_THEME.text, fontSize: 10 }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fill: CHART_THEME.text, fontSize: 10 }} tickLine={false} axisLine={false} />
                        <ReTooltip contentStyle={CustomTooltipStyle} />
                        <Bar dataKey="time" name="Minutes" radius={[4, 4, 0, 0]}>
                            {data.map((entry, index) => (
                                <rect key={`cell-${index}`} fill={entry.fill + "cc"} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}

function WeeklyHeatmap() {
    const { dailyStats, hourlyStats } = usePresence();

    // Build 7×24 grid (simplified: use daily + hourly approximation)
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const days = dailyStats.slice(-7);

    const getIntensity = (dayScore: number, hour: number) => {
        const hourLambda = [0.1, 0.1, 0.05, 0.05, 0.1, 0.3, 0.5, 0.7, 0.9, 1, 0.9, 0.8, 1, 0.9, 0.7, 0.6, 0.7, 0.8, 1, 0.9, 0.8, 0.7, 0.5, 0.3][hour] ?? 0.5;
        return Math.min(1, (dayScore / 100) * hourLambda);
    };

    const getColor = (intensity: number) => {
        if (intensity < 0.1) return "rgba(255,255,255,0.03)";
        if (intensity < 0.3) return "rgba(167,139,250,0.2)";
        if (intensity < 0.5) return "rgba(167,139,250,0.4)";
        if (intensity < 0.7) return "rgba(245,158,11,0.5)";
        return "rgba(239,68,68,0.7)";
    };

    return (
        <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Weekly Distraction Heatmap</CardTitle>
                <CardDescription>Distraction intensity by hour across last 7 days</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto">
                    <div className="min-w-max">
                        {/* Hour labels */}
                        <div className="flex gap-0.5 mb-1 ml-12">
                            {hours.filter((h) => h % 3 === 0).map((h) => (
                                <div key={h} className="w-[30px] text-[9px] text-zinc-600 text-center">
                                    {h === 0 ? "12a" : h < 12 ? `${h}a` : h === 12 ? "12p" : `${h - 12}p`}
                                </div>
                            ))}
                        </div>
                        {days.map((day, di) => (
                            <div key={day.date} className="flex items-center gap-0.5 mb-0.5">
                                <div className="w-11 text-[10px] text-zinc-500 pr-1 truncate">{day.date.split(",")[0]}</div>
                                {hours.map((h) => {
                                    const intensity = getIntensity(day.distractionScore, h);
                                    return (
                                        <div
                                            key={h}
                                            className="w-[10px] h-[10px] rounded-[2px] transition-colors"
                                            style={{ backgroundColor: getColor(intensity) }}
                                            title={`${day.date}, ${h}:00 — Score: ${Math.round(intensity * 100)}`}
                                        />
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                    {/* Legend */}
                    <div className="flex items-center gap-2 mt-3 text-[10px] text-zinc-500">
                        <span>Less</span>
                        {["rgba(255,255,255,0.03)", "rgba(167,139,250,0.2)", "rgba(167,139,250,0.4)", "rgba(245,158,11,0.5)", "rgba(239,68,68,0.7)"].map((c, i) => (
                            <div key={i} className="w-3 h-3 rounded-sm" style={{ backgroundColor: c }} />
                        ))}
                        <span>More</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function SummaryCards() {
    const { dailyStats, peakHour, unlockCount, totalScreenTime } = usePresence();
    const avgFocus = dailyStats.length
        ? Math.round(dailyStats.reduce((s, d) => s + d.focusScore, 0) / dailyStats.length)
        : 0;
    const bestDay = dailyStats.reduce((best, d) => d.focusScore > best.focusScore ? d : best, dailyStats[0] ?? { date: "–", focusScore: 0 });
    const formatHour = (h: number) => `${h === 0 ? 12 : h > 12 ? h - 12 : h}${h < 12 ? "am" : "pm"}`;

    const cards = [
        { label: "7-Day Avg Focus", value: `${avgFocus}`, sub: "out of 100", icon: TrendingUp, color: "text-green-400" },
        { label: "Best Day", value: bestDay.date.split(",")[0], sub: `${bestDay.focusScore} focus score`, icon: Calendar, color: "text-violet-400" },
        { label: "Peak Distraction", value: formatHour(peakHour), sub: "most unlocks", icon: Zap, color: "text-amber-400" },
        { label: "Today Screen Time", value: `${totalScreenTime}m`, sub: `${unlockCount} unlocks`, icon: Clock, color: "text-blue-400" },
    ];

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {cards.map((c) => (
                <Card key={c.label} className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
                    <CardContent className="p-4">
                        <c.icon className={cn("w-4 h-4 mb-2", c.color)} />
                        <div className={cn("text-xl font-bold", c.color)}>{c.value}</div>
                        <div className="text-xs text-zinc-400 mt-0.5">{c.label}</div>
                        <div className="text-[11px] text-zinc-600">{c.sub}</div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

export default function StatsPage() {
    return (
        <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-white">Analytics</h1>
                <p className="text-sm text-zinc-400 mt-0.5">Deep dive into your distraction patterns</p>
            </div>

            <SummaryCards />

            <Tabs defaultValue="daily" className="space-y-4">
                <TabsList className="bg-zinc-900 border border-zinc-800">
                    <TabsTrigger value="daily" className="data-[state=active]:bg-violet-500/20 data-[state=active]:text-violet-300">
                        Today
                    </TabsTrigger>
                    <TabsTrigger value="weekly" className="data-[state=active]:bg-violet-500/20 data-[state=active]:text-violet-300">
                        7-Day Trend
                    </TabsTrigger>
                    <TabsTrigger value="heatmap" className="data-[state=active]:bg-violet-500/20 data-[state=active]:text-violet-300">
                        Heatmap
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="daily" className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <HourlyUnlockChart />
                        <AppUsageChart />
                    </div>
                </TabsContent>

                <TabsContent value="weekly" className="space-y-4">
                    <DistractionTrendChart />
                    <WeeklyStats />
                </TabsContent>

                <TabsContent value="heatmap">
                    <WeeklyHeatmap />
                </TabsContent>
            </Tabs>
        </div>
    );
}

function WeeklyStats() {
    const { dailyStats } = usePresence();
    return (
        <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
            <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Daily Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
                <div className="divide-y divide-zinc-800/50">
                    {dailyStats.map((d) => (
                        <div key={d.date} className="flex items-center gap-4 px-5 py-3">
                            <div className="w-20 text-xs text-zinc-400">{d.date}</div>
                            <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs text-zinc-500">Distraction</span>
                                    <span className="text-xs font-medium" style={{
                                        color: d.distractionScore < 35 ? "#22c55e" : d.distractionScore < 65 ? "#f59e0b" : "#ef4444"
                                    }}>{d.distractionScore}</span>
                                </div>
                                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                    <div
                                        className="h-full rounded-full"
                                        style={{
                                            width: `${d.distractionScore}%`,
                                            backgroundColor: d.distractionScore < 35 ? "#22c55e" : d.distractionScore < 65 ? "#f59e0b" : "#ef4444"
                                        }}
                                    />
                                </div>
                            </div>
                            <div className="text-xs text-zinc-500 w-20 text-right">{d.totalUnlocks} unlocks</div>
                            <Badge className={cn(
                                "text-[10px] border",
                                d.focusScore >= 70 ? "bg-green-500/10 text-green-400 border-green-500/20" :
                                    d.focusScore >= 40 ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                                        "bg-red-500/10 text-red-400 border-red-500/20"
                            )}>
                                {d.focusScore >= 70 ? "Good" : d.focusScore >= 40 ? "OK" : "Poor"}
                            </Badge>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

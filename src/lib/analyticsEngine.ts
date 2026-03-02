/**
 * PresencePulse — Phase 9: Dashboard & Analytics System
 *
 * Converts raw database rows into aggregated datasets suitable
 * for the dashboard's Recharts components (hourly, daily trends).
 */

import { supabase } from "./supabase";
import { HourlyStats, DailyStats, AppUsageEntry, UnlockEvent } from "./mockDataEngine";
import { fetchSessions, SessionRow } from "./db";

export class AnalyticsEngine {
    /**
     * Fetch all sessions from the last N days
     */
    static async fetchRecentSessions(daysBack = 7): Promise<SessionRow[]> {
        const since = new Date(Date.now() - daysBack * 24 * 3600 * 1000).toISOString();
        const { data, error } = await supabase
            .from("sessions")
            .select("*")
            .gte("created_at", since)
            .order("created_at", { ascending: true });

        if (error) {
            console.warn("[Analytics] fetchRecentSessions error:", error.message);
            return [];
        }
        return (data || []) as SessionRow[];
    }

    /**
     * Compute HourlyStats for the current day
     */
    static getTodayHourlyStats(sessions: SessionRow[]): HourlyStats[] {
        const todayStr = new Date().toDateString();
        const todaySessions = sessions.filter(s => new Date(s.created_at || "").toDateString() === todayStr);

        const hourly: HourlyStats[] = [];

        for (let h = 0; h < 24; h++) {
            const hourSessions = todaySessions.filter(s => new Date(s.created_at || "").getHours() === h);

            const unlocks = hourSessions.reduce((sum, s) => sum + s.unlocks, 0);
            const totalScore = hourSessions.reduce((sum, s) => sum + s.score, 0);
            const avgScore = hourSessions.length > 0 ? Math.round(totalScore / hourSessions.length) : 0;
            const totalTime = hourSessions.reduce((sum, s) => sum + s.app_time, 0);
            const avgSessionDuration = unlocks > 0 ? Math.round((totalTime * 60) / unlocks) : 0; // seconds

            hourly.push({
                hour: h,
                unlocks,
                distractionScore: avgScore,
                avgSessionDuration
            });
        }

        return hourly;
    }

    /**
     * Compute DailyStats for the last 7 days
     */
    static getWeeklyDailyStats(sessions: SessionRow[], daysBack = 7): DailyStats[] {
        const daily: DailyStats[] = [];
        const now = new Date();

        for (let i = daysBack - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(now.getDate() - i);
            const dateStr = date.toDateString();

            const daySessions = sessions.filter(s => new Date(s.created_at || "").toDateString() === dateStr);

            const totalUnlocks = daySessions.reduce((sum, s) => sum + s.unlocks, 0);
            const totalScore = daySessions.reduce((sum, s) => sum + s.score, 0);
            const avgScore = daySessions.length > 0 ? Math.round(totalScore / daySessions.length) : 0;
            const totalScreenTime = daySessions.reduce((sum, s) => sum + s.app_time, 0);

            // Peak hour calculation
            const hourCounts = new Array(24).fill(0);
            daySessions.forEach(s => {
                const h = new Date(s.created_at || "").getHours();
                hourCounts[h] += s.unlocks;
            });
            let peakHour = 12; // default
            let maxVal = -1;
            hourCounts.forEach((val, idx) => {
                if (val > maxVal) { maxVal = val; peakHour = idx; }
            });

            daily.push({
                date: date.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" }),
                totalUnlocks,
                distractionScore: avgScore,
                focusScore: 100 - avgScore,
                totalScreenTime,
                peakHour
            });
        }

        return daily;
    }

    /**
     * Fallback mock app usage since iOS/Android don't provide this to PWAs
     */
    static getAppUsageFallback(): AppUsageEntry[] {
        // App usages must remain simulated for Web PWAs 
        const { generateAppUsage } = require("./mockDataEngine");
        return generateAppUsage();
    }

    /**
     * Unlock timeline using real session timestamps when an unlock occurred
     */
    static getUnlockTimeline(sessions: SessionRow[]): UnlockEvent[] {
        // Find sessions with unlocks > 0
        const unlockSessions = sessions.filter(s => s.unlocks > 0).slice(-40);

        return unlockSessions.map(s => {
            // Predict app opened randomly for aesthetic, use real duration
            const apps = ["Instagram", "Twitter/X", "WhatsApp", "YouTube", "Chrome"];
            const app = apps[Math.floor(Math.random() * apps.length)];
            const durationSec = s.unlocks > 0 ? Math.round((s.app_time * 60) / s.unlocks) : 15;

            return {
                timestamp: new Date(s.created_at || "").getTime(),
                appOpened: app,
                duration: durationSec
            };
        });
    }
}

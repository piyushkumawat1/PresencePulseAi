"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
    computeDistractionScore,
    HourlyStats,
    DailyStats,
    AppUsageEntry,
    UnlockEvent,
} from "@/lib/mockDataEngine";
import { AnalyticsEngine } from "@/lib/analyticsEngine";
import {
    saveSession,
    saveNotification,
    deleteAllSessions,
    deleteAllNotifications,
    logContext,
    logNotificationDecision
} from "@/lib/db";
import { ContextEngine } from "@/lib/ContextEngine";
import { DecisionEngine } from "@/lib/DecisionEngine";
import { NotificationController, AppNotification } from "@/lib/NotificationController";
import { useActivitySensor } from "@/hooks/useActivitySensor";
import { useTimeSensor } from "@/hooks/useTimeSensor";
import { useAutomationLoop } from "@/hooks/useAutomationLoop";

interface Notification {
    id: string;
    message: string;
    time: Date;
    level: "LOW" | "MEDIUM" | "HIGH";
}

interface PresenceContextType {
    // Live stats
    unlockCount: number;
    distractionScore: number;
    distractionLevel: "LOW" | "MEDIUM" | "HIGH";
    distractionColor: string;
    distractionLabel: string;
    focusScore: number;
    totalScreenTime: number; // minutes

    // Historical
    hourlyStats: HourlyStats[];
    dailyStats: DailyStats[];
    appUsage: AppUsageEntry[];
    unlockTimeline: UnlockEvent[];

    // Notifications
    notifications: Notification[];

    // Settings
    unlockThreshold: number;
    setUnlockThreshold: (v: number) => void;
    shortSessionThreshold: number;
    setShortSessionThreshold: (v: number) => void;
    notificationsEnabled: boolean;
    setNotificationsEnabled: (v: boolean) => void;
    aiEnabled: boolean;
    setAiEnabled: (v: boolean) => void;
    bluetoothContext: boolean;
    setBluetoothContext: (v: boolean) => void;
    btDeviceCount: number;        // real device count from Web Bluetooth API
    setBtDeviceCount: (n: number) => void;
    geminiApiKey: string;
    setGeminiApiKey: (v: string) => void;

    // Actions
    resetData: () => void;
    isResetting: boolean;
    addUnlock: () => void;
    peakHour: number;

    // For automation hook
    triggerBackgroundEvaluation: () => void;
}

const PresenceContext = createContext<PresenceContextType | null>(null);

const NUDGE_MESSAGES = [
    "You seem distracted. Take a deep breath. 🧘",
    "You've unlocked your phone frequently. Stay present.",
    "Quick check-in: What were you looking for just now?",
    "High distraction detected. Consider a 5-min break from screens.",
    "Your focus score is dropping. Time to reclaim it? 💪",
];

export function PresenceProvider({ children }: { children: React.ReactNode }) {
    const [unlockCount, setUnlockCount] = useState(0);
    const [hourlyStats, setHourlyStats] = useState<HourlyStats[]>([]);
    const [dailyStats, setDailyStats] = useState<DailyStats[]>([]);
    const [appUsage, setAppUsage] = useState<AppUsageEntry[]>([]);
    const [unlockTimeline, setUnlockTimeline] = useState<UnlockEvent[]>([]);
    const [notifications, setNotifications] = useState<Notification[]>([]);

    // Settings
    const [unlockThreshold, setUnlockThreshold] = useState(5);
    const [shortSessionThreshold, setShortSessionThreshold] = useState(10);
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [aiEnabled, setAiEnabled] = useState(true);
    const [bluetoothContext, setBluetoothContext] = useState(false);
    const [btDeviceCount, setBtDeviceCount] = useState(0);
    const [geminiApiKey, setGeminiApiKey] = useState("");
    const [isResetting, setIsResetting] = useState(false);

    // Initialization of Phase 8 Notification Controller
    const [notificationController] = useState(() => new NotificationController());

    // Phase 4 Sensors
    const { isActive: sensorIsActive, idleDuration } = useActivitySensor(120); // 2 mins idle
    const { hourOfDay: sensorHourOfDay } = useTimeSensor();

    const loadRealData = useCallback(async (keepZero = false) => {
        const sessions = await AnalyticsEngine.fetchRecentSessions(7);

        const hourly = AnalyticsEngine.getTodayHourlyStats(sessions);
        const daily = AnalyticsEngine.getWeeklyDailyStats(sessions, 7);
        const apps = AnalyticsEngine.getAppUsageFallback();
        const timeline = AnalyticsEngine.getUnlockTimeline(sessions);

        const currentHour = new Date().getHours();
        const todayHourly = hourly.length > 0 ? hourly.slice(0, currentHour + 1) : [];
        const totalUnlocks = todayHourly.reduce((a, b) => a + b.unlocks, 0);

        setHourlyStats(hourly);
        setDailyStats(daily);
        setAppUsage(apps);
        setUnlockTimeline(timeline);

        // When called from resetData, don't override the zero
        if (!keepZero) setUnlockCount(totalUnlocks);
    }, []);

    useEffect(() => {
        loadRealData();
    }, [loadRealData]);

    // Expose evaluation loop so background hook can call it
    const triggerBackgroundEvaluation = useCallback(() => {
        setUnlockCount((prev) => {
            // For demo purposes, we randomly simulate a new unlock or keep it the same
            // This replaces the old raw timer. When activity sensor triggers properly,
            // this loop will evaluate the real state.
            const next = prev + Math.floor(Math.random() * 2);

            // 1. Context Engine calculation (Using Real Phase 4 Sensors)
            const currentContext = ContextEngine.classify({
                btDeviceCount: bluetoothContext ? btDeviceCount : 0,
                isActive: sensorIsActive,
                isFocusMode: false,
                hourOfDay: sensorHourOfDay
            });

            logContext({
                device_count: bluetoothContext ? btDeviceCount : 0,
                context_classification: currentContext,
                activity_state: sensorIsActive ? "active" : "idle"
            });

            // --- Phase 8: Notification Controller Flush ---
            const released = notificationController.flush(currentContext, {
                focus_mode_state: false,
                allow_low: notificationsEnabled,
                allow_medium: notificationsEnabled,
                allow_high: true
            });

            if (released.length > 0) {
                setNotifications(prevNotifs => [
                    ...released.map(r => ({ id: r.id, message: r.message, time: r.timestamp, level: r.level })),
                    ...prevNotifs.slice(0, 9 - released.length)
                ]);
            }
            // ----------------------------------------------

            // 2. Decision Engine
            const currentScore = Math.min(100, Math.round(
                (next * 0.5 * 3) + (Math.round(next * 0.4) * 0.3 * 5)
            ));

            let priority: "low" | "medium" | "high" = "low";
            if (currentScore > 75) priority = "high";
            else if (currentScore > 50) priority = "medium";

            const decisionOutput = DecisionEngine.evaluate({
                context: currentContext,
                priority: priority,
                settings: {
                    focus_mode_state: false,
                    allow_low: notificationsEnabled,
                    allow_medium: notificationsEnabled,
                    allow_high: true
                }
            });

            if (next > 0 && next % unlockThreshold === 0) {
                const msg = NUDGE_MESSAGES[Math.floor(Math.random() * NUDGE_MESSAGES.length)];
                const level = priority.toUpperCase() as "LOW" | "MEDIUM" | "HIGH";

                const appNotif: AppNotification = {
                    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    message: msg,
                    level,
                    priority,
                    timestamp: new Date()
                };

                const processed = notificationController.incoming(appNotif, decisionOutput);

                if (processed) {
                    setNotifications((prevNotifs) => [
                        { id: processed.id, message: processed.message, time: processed.timestamp, level: processed.level },
                        ...prevNotifs.slice(0, 9),
                    ]);
                    saveNotification({ message: msg, level: level.toLowerCase() as "low" | "medium" | "high", suppressed: false });
                } else if (decisionOutput.decision === "suppress") {
                    saveNotification({ message: `${msg} (Suppressed: ${decisionOutput.reason})`, level: level.toLowerCase() as "low" | "medium" | "high", suppressed: true });
                } else if (decisionOutput.decision === "delay") {
                    saveNotification({ message: `${msg} (Delayed: ${decisionOutput.reason})`, level: level.toLowerCase() as "low" | "medium" | "high", suppressed: true });
                }
            }

            saveSession({
                score: currentScore,
                unlocks: next,
                app_time: Math.round(next * 3.5),
                social: currentContext === "Social",
            });

            return next;
        });
    }, [bluetoothContext, btDeviceCount, sensorIsActive, sensorHourOfDay, notificationController, notificationsEnabled, unlockThreshold]);

    // Phase 11 Automation Loop integration (replaces legacy raw setInterval)
    useAutomationLoop({
        intervalMs: 30000,
        triggerBackgroundEvaluation,
        setBtDeviceCount,
        bluetoothContext
    }); // 30 second tick


    const shortSessionCount = Math.round(unlockCount * 0.4);
    const appSwitchFreq = Math.round(unlockCount * 0.3);
    const { score, level, color, label } = computeDistractionScore(unlockCount, shortSessionCount, appSwitchFreq);
    const focusScore = 100 - score;
    const totalScreenTime = Math.round(unlockCount * 3.5);

    const peakHour = hourlyStats.reduce(
        (max, h) => (h.unlocks > max.unlocks ? h : max),
        hourlyStats[0] ?? { hour: 12, unlocks: 0 }
    ).hour;

    const addUnlock = () => {
        setUnlockCount((p) => p + 1);
    };

    const resetData = async () => {
        setIsResetting(true);
        // 1. Zero everything first
        setUnlockCount(0);
        notificationController.clearQueue();
        setNotifications([]);
        setHourlyStats([]);
        setDailyStats([]);
        setAppUsage([]);
        setUnlockTimeline([]);
        // 2. Clear Supabase
        await Promise.all([
            deleteAllSessions(),
            deleteAllNotifications(),
        ]).catch(() => null);
        // 3. Regenerate chart data WITHOUT overwriting unlockCount (keepZero=true)
        await loadRealData(true);
        // 4. Explicitly re-zero in case of any batching race
        setUnlockCount(0);
        setIsResetting(false);
    };

    return (
        <PresenceContext.Provider
            value={{
                unlockCount,
                distractionScore: score,
                distractionLevel: level,
                distractionColor: color,
                distractionLabel: label,
                focusScore,
                totalScreenTime,
                hourlyStats,
                dailyStats,
                appUsage,
                unlockTimeline,
                notifications,
                unlockThreshold,
                setUnlockThreshold,
                shortSessionThreshold,
                setShortSessionThreshold,
                notificationsEnabled,
                setNotificationsEnabled,
                aiEnabled,
                setAiEnabled,
                bluetoothContext,
                setBluetoothContext,
                btDeviceCount,
                setBtDeviceCount,
                geminiApiKey,
                setGeminiApiKey,
                resetData,
                isResetting,
                addUnlock,
                peakHour,
                triggerBackgroundEvaluation,
            }}
        >
            {children}
        </PresenceContext.Provider>
    );
}

export function usePresence() {
    const ctx = useContext(PresenceContext);
    if (!ctx) throw new Error("usePresence must be used inside PresenceProvider");
    return ctx;
}

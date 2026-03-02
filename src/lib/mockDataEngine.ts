// Mock Data Engine — simulates Android UsageStats/UsageEvents API
// Generates realistic distraction patterns throughout the day

export interface AppUsageEntry {
  packageName: string;
  appName: string;
  icon: string;
  totalTime: number; // minutes
  opens: number;
  category: "social" | "entertainment" | "productivity" | "communication" | "other";
  color: string;
}

export interface UnlockEvent {
  timestamp: number;
  appOpened: string;
  duration: number; // seconds
}

export interface HourlyStats {
  hour: number;
  unlocks: number;
  distractionScore: number;
  avgSessionDuration: number; // seconds
}

export interface DailyStats {
  date: string;
  totalUnlocks: number;
  distractionScore: number;
  focusScore: number;
  totalScreenTime: number; // minutes
  peakHour: number;
}

const APP_POOL: Omit<AppUsageEntry, "totalTime" | "opens">[] = [
  { packageName: "com.instagram.android", appName: "Instagram", icon: "📸", category: "social", color: "#E1306C" },
  { packageName: "com.twitter.android", appName: "Twitter/X", icon: "🐦", category: "social", color: "#1DA1F2" },
  { packageName: "com.whatsapp", appName: "WhatsApp", icon: "💬", category: "communication", color: "#25D366" },
  { packageName: "com.youtube.android", appName: "YouTube", icon: "▶️", category: "entertainment", color: "#FF0000" },
  { packageName: "com.tiktok.android", appName: "TikTok", icon: "🎵", category: "entertainment", color: "#69C9D0" },
  { packageName: "com.reddit.android", appName: "Reddit", icon: "🤖", category: "social", color: "#FF4500" },
  { packageName: "com.snapchat.android", appName: "Snapchat", icon: "👻", category: "social", color: "#FFFC00" },
  { packageName: "com.google.chrome", appName: "Chrome", icon: "🌐", category: "productivity", color: "#4285F4" },
  { packageName: "com.spotify.android", appName: "Spotify", icon: "🎧", category: "entertainment", color: "#1DB954" },
  { packageName: "com.netflix.android", appName: "Netflix", icon: "🎬", category: "entertainment", color: "#E50914" },
];

// Poisson-like random for realistic unlock distribution
function poissonRandom(lambda: number): number {
  let L = Math.exp(-lambda);
  let p = 1.0;
  let k = 0;
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

// Generate hourly unlocks - peak at 9am, lunch, evening
function getHourlyLambda(hour: number): number {
  if (hour >= 0 && hour < 6) return 0.3;
  if (hour >= 6 && hour < 9) return 2;
  if (hour >= 9 && hour < 12) return 4;
  if (hour >= 12 && hour < 14) return 5; // lunch peak
  if (hour >= 14 && hour < 18) return 3;
  if (hour >= 18 && hour < 22) return 6; // evening peak
  return 1.5;
}

export function generateHourlyStats(seed: number = Date.now()): HourlyStats[] {
  const stats: HourlyStats[] = [];
  const rng = (s: number) => ((Math.sin(s) * 10000) % 1 + 1) / 2;

  for (let hour = 0; hour < 24; hour++) {
    const lambda = getHourlyLambda(hour);
    const unlocks = Math.round(lambda * (0.7 + rng(seed + hour) * 0.6));
    const avgSessionDuration = 15 + rng(seed + hour + 100) * 85; // 15–100 seconds
    const shortSessions = unlocks > 0 ? Math.round(unlocks * (1 - avgSessionDuration / 100)) : 0;

    const distractionScore = Math.min(100, Math.round(
      (unlocks * 0.5 * 3) + (shortSessions * 0.3 * 5) + (rng(seed + hour + 200) * 15)
    ));

    stats.push({ hour, unlocks, distractionScore, avgSessionDuration });
  }
  return stats;
}

export function generateDailyStats(daysBack: number = 7): DailyStats[] {
  const stats: DailyStats[] = [];
  const now = new Date();

  for (let i = daysBack - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    const seed = date.getDate() * 1000 + date.getMonth() * 100;

    const hourly = generateHourlyStats(seed);
    const totalUnlocks = hourly.reduce((a, b) => a + b.unlocks, 0);
    const distractionScore = Math.round(hourly.reduce((a, b) => a + b.distractionScore, 0) / 24);
    const peakHour = hourly.reduce((max, h) => h.unlocks > max.unlocks ? h : max, hourly[0]).hour;
    const totalScreenTime = Math.round(totalUnlocks * 3 + Math.random() * 60);

    stats.push({
      date: date.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" }),
      totalUnlocks,
      distractionScore,
      focusScore: 100 - distractionScore,
      totalScreenTime,
      peakHour,
    });
  }
  return stats;
}

export function generateAppUsage(): AppUsageEntry[] {
  return APP_POOL.map((app) => {
    const isDistracting = ["social", "entertainment"].includes(app.category);
    const opens = Math.floor(Math.random() * 20) + (isDistracting ? 10 : 2);
    const totalTime = Math.floor(Math.random() * (isDistracting ? 90 : 30)) + (isDistracting ? 15 : 5);
    return { ...app, opens, totalTime };
  }).sort((a, b) => b.totalTime - a.totalTime);
}

export function generateUnlockTimeline(count: number = 40): UnlockEvent[] {
  const events: UnlockEvent[] = [];
  const now = Date.now();
  const hoursAgo = 8 * 60 * 60 * 1000;
  let t = now - hoursAgo;

  for (let i = 0; i < count; i++) {
    const gap = Math.random() * 20 * 60 * 1000 + 2 * 60 * 1000; // 2–22 min gap
    t += gap;
    if (t > now) break;
    const app = APP_POOL[Math.floor(Math.random() * APP_POOL.length)];
    events.push({
      timestamp: t,
      appOpened: app.appName,
      duration: Math.floor(Math.random() * 120) + 5,
    });
  }
  return events;
}

export function computeDistractionScore(
  unlockCount: number,
  shortSessionCount: number,
  appSwitchFrequency: number
): { score: number; level: "LOW" | "MEDIUM" | "HIGH"; color: string; label: string } {
  const raw = (unlockCount * 0.5) + (shortSessionCount * 0.3) + (appSwitchFrequency * 0.2);
  const score = Math.min(100, Math.round((raw / 15) * 100));

  if (score < 35) return { score, level: "LOW", color: "#22c55e", label: "Focused" };
  if (score < 65) return { score, level: "MEDIUM", color: "#f59e0b", label: "Moderate" };
  return { score, level: "HIGH", color: "#ef4444", label: "Distracted" };
}

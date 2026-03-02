/**
 * PresencePulse — Phase 10: AI Intelligence Layer
 *
 * Connects to OpenAI API to generate personalized insights based
 * on the user's Context History and Notification Logs.
 */

import { fetchSessions, fetchNotifications, SessionRow, NotificationRow } from "./db";

export class AIEngine {
    private static API_URL = "https://api.openai.com/v1/chat/completions";

    /**
     * Reads recent DB history and asks OpenAI for a 2-sentence reflection.
     */
    static async generateInsight(apiKey: string): Promise<string> {
        const key = apiKey || process.env.NEXT_PUBLIC_OPENAI_API_KEY;

        if (!key) return "Please add your OpenAI API Key in Settings to enable AI reflections.";

        try {
            // Fetch recent data natively from Supabase
            const recentSessions = await fetchSessions(12); // Last 6 hours roughly (if 30m each)
            const recentNudges = await fetchNotifications(10);

            const prompt = this.buildPrompt(recentSessions, recentNudges);

            // Call OpenAI
            const response = await fetch(this.API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${key}`,
                },
                body: JSON.stringify({
                    model: "gpt-4o-mini",
                    messages: [{ role: "user", content: prompt }],
                    temperature: 0.7,
                    max_tokens: 100,
                })
            });

            if (!response.ok) {
                const errText = await response.text();
                console.warn("[AI Engine] OpenAI API Error:", errText);

                // Provide a graceful fallback instead of an error message
                if (recentSessions.length > 0) {
                    const avgScore = Math.round(recentSessions.reduce((a, b) => a + b.score, 0) / recentSessions.length);
                    if (avgScore < 35) return "Great job today! Your focus is sharp and distraction is low. Keep up the mindful screen habits.";
                    if (avgScore < 70) return "You've had a balanced day with some scattered moments. Try taking a short break to reset your focus.";
                    return "Your distraction level is high today. It might be a good time to step away from the screen and take a deep breath.";
                }
                return "I'm still gathering data on your habits. In the meantime, remember to take mindful breaks!";
            }

            const data = await response.json();
            const text = data.choices?.[0]?.message?.content;

            return text ? text.trim() : "I'm still gathering data on your habits. In the meantime, remember to take mindful breaks!";

        } catch (err: any) {
            console.warn("[AI Engine] Error:", err.message);
            return "Take a moment to breathe. Even without AI, you can reflect on your digital habits today.";
        }
    }

    private static buildPrompt(sessions: SessionRow[], nudges: NotificationRow[]): string {
        const avgScore = sessions.length ? Math.round(sessions.reduce((a, b) => a + b.score, 0) / sessions.length) : 0;
        const totalUnlocks = sessions.reduce((a, b) => a + b.unlocks, 0);
        const socialCount = sessions.filter(s => s.social).length;

        const nudgeSummary = nudges.map(n => `[${n.level}] ${n.suppressed ? "(Suppressed)" : "(Shown)"}: ${n.message}`).join(" | ");

        return `
You are PresencePulse, a mindful digital wellbeing assistant.
Analyze the following recent user data (last few hours):
- Average Distraction Score (0 is perfect, 100 is terrible): ${avgScore}
- Total Unlocks: ${totalUnlocks}
- Time spent in Social Context (multiple bluetooth devices nearby): ${socialCount} sessions
- Recent Notification Nudges: ${nudgeSummary || "None"}

Write exactly 2 sentences of encouraging, personalized insight for the user based strictly on these numbers. Do not use generic phrases. Be somewhat witty. If their score is high, tell them to put the phone down gently. If they were in a social context a lot, mention how being present matters. Address the user directly ("You..."). Do not format with bolding or bullet points.
`;
    }
}

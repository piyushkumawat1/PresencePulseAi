// AI Reflection Module — OpenAI GPT integration with local fallback

const REFLECTIONS_LOW = [
    "Great job today! Your screen usage is well-controlled. You maintained long, purposeful sessions, which suggests strong focus. Keep this momentum going tomorrow.",
    "You demonstrated excellent digital discipline today. Your unlock frequency was low and your session durations were meaningful. Your mind is clearly in a great space.",
    "Your focus score is impressive. You're spending quality time on activities rather than mindlessly scrolling. Consider sharing this habit with someone you care about.",
];

const REFLECTIONS_MEDIUM = [
    "You had a mixed day — some focused periods followed by scattered ones. Your peak distraction was likely during the afternoon. Try the 20-20-20 rule: every 20 minutes, look at something 20 feet away for 20 seconds.",
    "Your phone usage spiked a few times today, particularly around social media. Consider turning on Do Not Disturb for 1-hour focus blocks. Small changes in habit compound over time.",
    "Today showed a moderate distraction pattern. You're making progress but there's room to grow. The evening hours seem to be your weakness — try leaving your phone in another room after 9 PM.",
];

const REFLECTIONS_HIGH = [
    "Today was a challenging day for focus. Your unlock frequency suggests you may be seeking stimulation every few minutes. This pattern, known as the 'phone checking loop', can be broken with awareness. Start by adding a 5-second pause before opening your phone.",
    "High distraction detected. Your phone became a coping mechanism today — and that's normal, it's designed that way. The first step to change is awareness, and you already have this app. Try identifying what triggers your reaching for the phone: boredom, anxiety, or habit?",
    "Your distraction score peaked today. Social media and short video apps consumed significant time. Consider a 24-hour experiment: uninstall one distracting app and notice how you feel. The urge fades within hours.",
];

export interface ReflectionInput {
    unlockCount: number;
    distractionScore: number;
    focusScore: number;
    topAppName: string;
    peakHour: number;
    totalScreenTime: number;
}

function getLocalReflection(score: number): string {
    if (score < 35) return REFLECTIONS_LOW[Math.floor(Math.random() * REFLECTIONS_LOW.length)];
    if (score < 65) return REFLECTIONS_MEDIUM[Math.floor(Math.random() * REFLECTIONS_MEDIUM.length)];
    return REFLECTIONS_HIGH[Math.floor(Math.random() * REFLECTIONS_HIGH.length)];
}

function formatHour(h: number): string {
    const suffix = h < 12 ? "AM" : "PM";
    const display = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${display} ${suffix}`;
}

export async function generateAIReflection(
    input: ReflectionInput,
    apiKey?: string
): Promise<string> {
    // Use env variable as default, then prop override
    const key = apiKey || process.env.NEXT_PUBLIC_OPENAI_API_KEY;

    if (!key) {
        await new Promise((r) => setTimeout(r, 600));
        return getLocalReflection(input.distractionScore);
    }

    const prompt = `You are a mindfulness and digital wellness AI coach. Analyze this user's phone usage data and write a warm, empathetic 3-sentence reflection summary. End with ONE actionable tip. Do NOT use bullet points or lists.

User data:
- Screen unlocks today: ${input.unlockCount}
- Distraction score: ${input.distractionScore}/100
- Focus score: ${input.focusScore}/100
- Most used app: ${input.topAppName}
- Peak distraction hour: ${formatHour(input.peakHour)}
- Total screen time: ${input.totalScreenTime} minutes`;

    try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${key}`,
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [{ role: "user", content: prompt }],
                max_tokens: 180,
                temperature: 0.8,
            }),
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            console.warn("OpenAI API error:", err);
            return getLocalReflection(input.distractionScore);
        }

        const data = await response.json();
        return (
            data.choices?.[0]?.message?.content?.trim() ??
            getLocalReflection(input.distractionScore)
        );
    } catch (e) {
        console.warn("OpenAI request failed, using fallback:", e);
        return getLocalReflection(input.distractionScore);
    }
}

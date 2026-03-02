/**
 * PresencePulse — Phase 6: Decision Engine
 *
 * Decides whether a notification should be allowed, suppressed, delayed,
 * or prioritized based on the Context Engine output and User Settings.
 */

import { ContextClassification } from "./ContextEngine";

export type NotificationPriority = "low" | "medium" | "high";

export interface DecisionInputs {
    context: ContextClassification;
    priority: NotificationPriority;
    settings: {
        focus_mode_state: boolean;
        allow_low: boolean;
        allow_medium: boolean;
        allow_high: boolean;
    };
}

export interface DecisionOutput {
    decision: "allow" | "suppress" | "delay" | "prioritize";
    reason: string;
}

export class DecisionEngine {
    /**
     * Evaluates a pending notification against the current context and settings.
     */
    static evaluate(inputs: DecisionInputs): DecisionOutput {
        const { context, priority, settings } = inputs;

        // 1. Global User Settings validation
        if (priority === "high" && !settings.allow_high) {
            return { decision: "suppress", reason: "User disabled high-priority notifications" };
        }
        if (priority === "medium" && !settings.allow_medium) {
            return { decision: "suppress", reason: "User disabled medium-priority notifications" };
        }
        if (priority === "low" && !settings.allow_low) {
            return { decision: "suppress", reason: "User disabled low-priority notifications" };
        }

        // 2. Prioritize High Priority immediately
        if (priority === "high") {
            return { decision: "prioritize", reason: "High priority alert" };
        }

        // 3. Context-based Routing
        switch (context) {
            case "Focused":
                return { decision: "suppress", reason: "Focus Mode is active" };

            case "Sleeping":
                return { decision: "delay", reason: "Do not disturb during sleep hours" };

            case "Social":
                if (priority === "low") {
                    return { decision: "suppress", reason: "Suppressing low-priority notification in Social context" };
                }
                if (priority === "medium") {
                    return { decision: "delay", reason: "Delaying medium-priority notification in Social context" };
                }
                break; // allow others if any

            case "Working":
                if (priority === "low") {
                    return { decision: "delay", reason: "Delaying low-priority notification during work hours" };
                }
                break; // allow others

            case "Idle":
            case "Alone":
            default:
                // Everything allowed by default here unless handled above
                return { decision: "allow", reason: `Allowed in ${context} context` };
        }

        // Saftey fallback
        return { decision: "allow", reason: "Default fallback allowed" };
    }
}

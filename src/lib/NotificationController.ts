/**
 * PresencePulse — Phase 8: Notification Control System
 *
 * Executes notification decisions and manages delay queues based on
 * Context Engine rules.
 */

import { ContextClassification } from "./ContextEngine";
import { DecisionEngine, DecisionOutput, NotificationPriority } from "./DecisionEngine";
import { logNotificationDecision } from "./db";

export interface AppNotification {
    id: string;
    message: string;
    level: "LOW" | "MEDIUM" | "HIGH";
    priority: NotificationPriority;
    timestamp: Date;
    originalDecision?: string;
}

interface QueuedNotification {
    notification: AppNotification;
    queuedAt: Date;
}

export class NotificationController {
    private queue: QueuedNotification[] = [];

    /**
     * Re-evaluates queued notifications against the *current* context.
     * If they are now allowed, they are released.
     */
    public flush(currentContext: ContextClassification, currentSettings: any): AppNotification[] {
        const released: AppNotification[] = [];
        const stillQueued: QueuedNotification[] = [];

        for (const item of this.queue) {
            const decisionOutput = DecisionEngine.evaluate({
                context: currentContext,
                priority: item.notification.priority,
                settings: currentSettings
            });

            if (decisionOutput.decision === "allow" || decisionOutput.decision === "prioritize") {
                // Allowed now, release it
                released.push(item.notification);

                logNotificationDecision({
                    notification_type: "nudge_released",
                    decision_taken: "allow",
                    reason: `Released from queue in ${currentContext} context. Originally: ${item.notification.originalDecision}`
                });
            } else if (decisionOutput.decision === "delay") {
                // Still delayed, keep in queue
                stillQueued.push(item);
            } else {
                // Suppressed now (context got stricter), drop from queue
                logNotificationDecision({
                    notification_type: "nudge_dropped",
                    decision_taken: "suppress",
                    reason: `Dropped from queue in ${currentContext} context`
                });
            }
        }

        this.queue = stillQueued;
        return released;
    }

    /**
     * Processes an incoming notification against the current context.
     * Returns the notification if it should be shown immediately, or null if delayed/suppressed.
     */
    public incoming(notification: AppNotification, decisionOutput: DecisionOutput): AppNotification | null {
        // Log universally
        logNotificationDecision({
            notification_type: "nudge",
            decision_taken: decisionOutput.decision,
            reason: decisionOutput.reason
        });

        if (decisionOutput.decision === "allow" || decisionOutput.decision === "prioritize") {
            return notification;
        }

        if (decisionOutput.decision === "delay") {
            notification.originalDecision = decisionOutput.reason;
            this.queue.push({
                notification,
                queuedAt: new Date()
            });
            return null;
        }

        // "suppress" simply drops it
        return null;
    }

    public getQueueSize(): number {
        return this.queue.length;
    }

    public clearQueue() {
        this.queue = [];
    }
}

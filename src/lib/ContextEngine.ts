/**
 * PresencePulse — Phase 5: Context Engine
 *
 * Converts raw sensor data (Bluetooth, Activity, Time, Manual Input)
 * into a meaningful semantic context.
 */

export type ContextClassification = "Alone" | "Social" | "Focused" | "Idle" | "Working" | "Sleeping";

export interface ContextInputs {
    btDeviceCount: number;
    isActive: boolean;       // Extracted from activity sensor
    isFocusMode: boolean;    // Manual override from settings
    hourOfDay: number;       // 0-23 (current time)
}

export class ContextEngine {
    /**
     * Synthesize all sensor inputs into a unified context classification.
     */
    static classify(inputs: ContextInputs): ContextClassification {
        const { btDeviceCount, isActive, isFocusMode, hourOfDay } = inputs;

        // 1. Manual Context Input takes highest precedence
        if (isFocusMode) {
            return "Focused";
        }

        // 2. Time Sensor: Sleep detection
        // Sleep hours assumed to be 11 PM (23) to 6 AM (6)
        if (hourOfDay >= 23 || hourOfDay < 6) {
            // If they are active during sleep hours, they aren't sleeping.
            if (!isActive) {
                return "Sleeping";
            }
        }

        // 3. Activity Sensor: Idle detection
        if (!isActive) {
            return "Idle"; // Inactive during the day
        }

        // 4. Time Sensor: Work hours detection
        // Work hours assumed to be 9 AM to 5 PM (17)
        const isWorkingHours = hourOfDay >= 9 && hourOfDay < 17;

        // 5. Bluetooth / Social Sensor
        if (btDeviceCount >= 2) {
            return "Social";
        }

        // Default to Working or Alone if active and < 2 devices
        if (isWorkingHours) {
            return "Working"; // Active, during work hours, alone or 1 device
        }

        // Default fallback
        return "Alone"; // Active, non-work hours, alone
    }
}

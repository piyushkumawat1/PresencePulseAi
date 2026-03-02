"use client";

import { useEffect, useRef } from "react";
import { getPairedDevices } from "@/lib/bluetoothService";

interface AutomationLoopParams {
    triggerBackgroundEvaluation: () => void;
    setBtDeviceCount: (count: number) => void;
    bluetoothContext: boolean;
    intervalMs?: number;
}

/**
 * PresencePulse — Phase 11: Automation & Background System
 * 
 * Provides an autonomous heartbeat loop that continually triggers
 * sensors, context evaluation, and decision making without user interaction.
 */
export function useAutomationLoop({
    triggerBackgroundEvaluation,
    setBtDeviceCount,
    bluetoothContext,
    intervalMs = 15000
}: AutomationLoopParams) {
    const isRunning = useRef(true);

    useEffect(() => {
        const heartbeat = setInterval(async () => {
            if (!isRunning.current) return;

            // 1. Trigger the main evaluation tick silently
            triggerBackgroundEvaluation();

            // 2. If Bluetooth tracking is allowed, do a background scan for connected devices
            if (bluetoothContext) {
                // In Chrome, this fetches previously granted devices seamlessly without a prompt
                const result = await getPairedDevices();

                if (!result.error && result.devices) {
                    const inRangeCount = result.devices.filter(d => d.inRange).length;
                    setBtDeviceCount(inRangeCount);
                }
            }

        }, intervalMs);

        return () => clearInterval(heartbeat);
    }, [triggerBackgroundEvaluation, bluetoothContext, setBtDeviceCount, intervalMs]);

    return {
        pause: () => { isRunning.current = false; },
        resume: () => { isRunning.current = true; }
    };
}

"use client";

import { useState, useEffect } from "react";

export function useActivitySensor(idleThresholdSeconds = 60) {
    const [isActive, setIsActive] = useState(true);
    const [idleDuration, setIdleDuration] = useState(0);

    useEffect(() => {
        let idleTimer: NodeJS.Timeout;
        let idleCounter: NodeJS.Timeout;

        const resetActivity = () => {
            setIsActive(true);
            setIdleDuration(0);

            clearTimeout(idleTimer);
            clearInterval(idleCounter);

            idleTimer = setTimeout(() => {
                setIsActive(false);
                // Start counting idle seconds once inactive
                idleCounter = setInterval(() => {
                    setIdleDuration(prev => prev + 1);
                }, 1000);
            }, idleThresholdSeconds * 1000);
        };

        // Attach event listeners to detect user activity
        const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
        events.forEach(event => window.addEventListener(event, resetActivity));

        // Initial setup
        resetActivity();

        return () => {
            events.forEach(event => window.removeEventListener(event, resetActivity));
            clearTimeout(idleTimer);
            clearInterval(idleCounter);
        };
    }, [idleThresholdSeconds]);

    return { isActive, idleDuration };
}

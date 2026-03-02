"use client";

import { useState, useEffect } from "react";

export function useTimeSensor() {
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        // Update time every minute
        const interval = setInterval(() => {
            setTime(new Date());
        }, 60000);

        return () => clearInterval(interval);
    }, []);

    const hourOfDay = time.getHours();

    // Configurable routines (would fetch from user settings normally)
    const isWorkingHours = hourOfDay >= 9 && hourOfDay < 17;
    const isSleepHours = hourOfDay >= 23 || hourOfDay < 6;

    return {
        time,
        hourOfDay,
        isWorkingHours,
        isSleepHours
    };
}

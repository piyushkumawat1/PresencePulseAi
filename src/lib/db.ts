import { supabase } from "./supabase";

// ── Types for Phase 7 Databases ───────────────────────────────────────────────

export interface DeviceRow {
    id: string;
    name: string;
    first_seen?: string;
    last_seen?: string;
    connection_history?: any;
}

export interface ContextHistoryRow {
    id?: string;
    timestamp?: string;
    device_count: number;
    context_classification: string;
    activity_state: string;
}

export interface NotificationLogRow {
    id?: string;
    timestamp?: string;
    notification_type: string;
    decision_taken: "allow" | "suppress" | "delay" | "prioritize";
    reason: string;
}

export interface UserSettingsRow {
    id?: string;
    user_id?: string;
    focus_mode_state: boolean;
    notification_preferences: {
        allow_low: boolean;
        allow_medium: boolean;
        allow_high: boolean;
        [key: string]: boolean;
    };
    bluetooth_preferences: {
        auto_scan: boolean;
        [key: string]: boolean;
    };
}

// ── Legacy Types (Keep for UI compatibility for now) ──────────────────────────

export interface SessionRow {
    id?: string;
    score: number;
    unlocks: number;
    app_time: number;
    social: boolean;
    created_at?: string;
}

export interface NotificationRow {
    id?: string;
    message: string;
    level: "low" | "medium" | "high";
    suppressed: boolean;
    created_at?: string;
}

export interface BTDeviceRow {
    id: string;
    name: string;
    last_seen?: string;
}


// ── 1. Device Database operations ─────────────────────────────────────────────

export async function upsertDevice(device: Omit<DeviceRow, "first_seen">) {
    const { data: existing } = await supabase.from("device_database").select("id").eq("id", device.id).single();

    if (!existing) {
        // Insert new
        const { error } = await supabase.from("device_database").insert({
            ...device,
            first_seen: new Date().toISOString(),
            last_seen: new Date().toISOString()
        });
        if (error) console.warn("[DB] insert device error:", error.message);
    } else {
        // Update existing
        const { error } = await supabase.from("device_database").update({
            name: device.name,
            last_seen: new Date().toISOString()
        }).eq("id", device.id);
        if (error) console.warn("[DB] update device error:", error.message);
    }
}

// ── 2. Context History operations ─────────────────────────────────────────────

export async function logContext(data: Omit<ContextHistoryRow, "id" | "timestamp">) {
    const { error } = await supabase.from("context_history").insert(data);
    if (error) console.warn("[DB] logContext error:", error.message);
}

// ── 3. Notification Log operations ────────────────────────────────────────────

export async function logNotificationDecision(data: Omit<NotificationLogRow, "id" | "timestamp">) {
    const { error } = await supabase.from("notification_logs").insert(data);
    if (error) console.warn("[DB] logNotificationDecision error:", error.message);
}

// ── 4. User Settings operations ───────────────────────────────────────────────

export async function getUserSettings(userId: string = "default_user"): Promise<UserSettingsRow | null> {
    const { data, error } = await supabase
        .from("user_settings")
        .select("*")
        .eq("user_id", userId)
        .single();

    if (error && error.code !== 'PGRST116') { // not found error
        console.warn("[DB] getUserSettings error:", error.message);
        return null;
    }
    return data as UserSettingsRow | null;
}

export async function updateUserSettings(settings: Partial<UserSettingsRow>, userId: string = "default_user") {
    // Check if exists
    const { data: existing } = await supabase.from("user_settings").select("id").eq("user_id", userId).single();

    if (!existing) {
        const { error } = await supabase.from("user_settings").insert({
            user_id: userId,
            ...settings
        });
        if (error) console.warn("[DB] insertUserSettings error:", error.message);
    } else {
        const { error } = await supabase.from("user_settings").update(settings).eq("user_id", userId);
        if (error) console.warn("[DB] updateUserSettings error:", error.message);
    }
}

// ── Legacy Operations (kept to not break existing UI temporarily) ─────────────

export async function saveSession(data: Omit<SessionRow, "id" | "created_at">) {
    const { error } = await supabase.from("sessions").insert(data);
    if (error) console.warn("[DB] saveSession error:", error.message);
}

export async function fetchSessions(limit = 50): Promise<SessionRow[]> {
    const { data, error } = await supabase
        .from("sessions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
    if (error) { console.warn("[DB] fetchSessions error:", error.message); return []; }
    return (data ?? []) as SessionRow[];
}

export async function saveNotification(data: Omit<NotificationRow, "id" | "created_at">) {
    const { error } = await supabase.from("notifications").insert(data);
    if (error) console.warn("[DB] saveNotification error:", error.message);
}

export async function fetchNotifications(limit = 20): Promise<NotificationRow[]> {
    const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
    if (error) { console.warn("[DB] fetchNotifications error:", error.message); return []; }
    return (data ?? []) as NotificationRow[];
}

export async function fetchAverageScore(hoursBack = 24): Promise<number> {
    const since = new Date(Date.now() - hoursBack * 3600 * 1000).toISOString();
    const { data, error } = await supabase
        .from("sessions")
        .select("score")
        .gte("created_at", since);
    if (error || !data?.length) return 0;
    return Math.round(data.reduce((s, r) => s + r.score, 0) / data.length);
}

export async function deleteAllSessions() {
    const { error } = await supabase
        .from("sessions")
        .delete()
        .gte("created_at", "2000-01-01");
    if (error) console.warn("[DB] deleteAllSessions error:", error.message);

    // Also delete context_history for complete reset
    await supabase.from("context_history").delete().gte("timestamp", "2000-01-01");
}

export async function deleteAllNotifications() {
    const { error } = await supabase
        .from("notifications")
        .delete()
        .gte("created_at", "2000-01-01");
    if (error) console.warn("[DB] deleteAllNotifications error:", error.message);

    // Also delete from notification_logs
    await supabase.from("notification_logs").delete().gte("timestamp", "2000-01-01");
}

export async function saveBTDevice(device: BTDeviceRow) {
    // Save to legacy
    const { error: err1 } = await supabase
        .from("bt_devices")
        .upsert({ ...device, last_seen: new Date().toISOString() }, { onConflict: "id" });
    if (err1) console.warn("[DB] saveBTDevice error:", err1.message);

    // Save to new device_database
    await upsertDevice({ id: device.id, name: device.name });
}

export async function fetchBTDevices(): Promise<BTDeviceRow[]> {
    const { data, error } = await supabase
        .from("bt_devices")
        .select("*")
        .order("last_seen", { ascending: false });
    if (error) { console.warn("[DB] fetchBTDevices error:", error.message); return []; }
    return (data ?? []) as BTDeviceRow[];
}

export async function deleteBTDevice(id: string) {
    const { error } = await supabase.from("bt_devices").delete().eq("id", id);
    if (error) console.warn("[DB] deleteBTDevice error:", error.message);

    // Delete from new device_database
    await supabase.from("device_database").delete().eq("id", id);
}

-- Phase 7: Database & Memory System for PresencePulse

-- 1. Device Database
CREATE TABLE IF NOT EXISTS device_database (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    first_seen TIMESTAMPTZ DEFAULT now(),
    last_seen TIMESTAMPTZ DEFAULT now(),
    connection_history JSONB DEFAULT '[]'::jsonb
);

-- 2. Context History Database
CREATE TABLE IF NOT EXISTS context_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timestamp TIMESTAMPTZ DEFAULT now(),
    device_count INT DEFAULT 0,
    context_classification TEXT NOT NULL,
    activity_state TEXT NOT NULL
);

-- 3. Notification Log Database
CREATE TABLE IF NOT EXISTS notification_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timestamp TIMESTAMPTZ DEFAULT now(),
    notification_type TEXT NOT NULL,
    decision_taken TEXT NOT NULL,
    reason TEXT NOT NULL
);

-- 4. User Settings Database
CREATE TABLE IF NOT EXISTS user_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT UNIQUE NOT NULL DEFAULT 'default_user',
    focus_mode_state BOOLEAN DEFAULT false,
    notification_preferences JSONB DEFAULT '{"allow_low": true, "allow_medium": true, "allow_high": true}'::jsonb,
    bluetooth_preferences JSONB DEFAULT '{"auto_scan": true}'::jsonb
);

-- Enable RLS (allowing anon access for demo purposes, restrict in production)
ALTER TABLE device_database ENABLE ROW LEVEL SECURITY;
ALTER TABLE context_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_all_device" ON device_database FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all_context" ON context_history FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all_notif" ON notification_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all_settings" ON user_settings FOR ALL USING (true) WITH CHECK (true);

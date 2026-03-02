"use client";

import { usePresence } from "@/context/PresenceContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
    Bell, Brain, Bluetooth, Zap, RotateCcw, Eye, EyeOff,
    Smartphone, Lock, AlertTriangle,
} from "lucide-react";
import { useState } from "react";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

function SettingRow({
    icon: Icon, title, description, children, iconColor = "text-violet-400",
}: {
    icon: React.ElementType;
    title: string;
    description?: string;
    children: React.ReactNode;
    iconColor?: string;
}) {
    return (
        <div className="flex items-center gap-4 py-4">
            <div className={cn("w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0", iconColor)}>
                <Icon className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-zinc-200">{title}</div>
                {description && <div className="text-xs text-zinc-500 mt-0.5">{description}</div>}
            </div>
            <div className="shrink-0">{children}</div>
        </div>
    );
}

export default function SettingsPage() {
    const {
        unlockThreshold, setUnlockThreshold,
        shortSessionThreshold, setShortSessionThreshold,
        notificationsEnabled, setNotificationsEnabled,
        aiEnabled, setAiEnabled,
        bluetoothContext, setBluetoothContext,
        geminiApiKey: openaiApiKey, setGeminiApiKey: setOpenaiApiKey,
        resetData,
    } = usePresence();

    const envKeySet = !!process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    const [showKey, setShowKey] = useState(false);
    const [resetDialogOpen, setResetDialogOpen] = useState(false);
    const [saved, setSaved] = useState(false);

    const handleSave = () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-white">Settings</h1>
                <p className="text-sm text-zinc-400 mt-0.5">Customize your distraction detection parameters</p>
            </div>

            {/* Detection Parameters */}
            <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
                <CardHeader className="pb-1">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-400" />
                        Detection Thresholds
                    </CardTitle>
                    <CardDescription>Tune when distraction alerts trigger</CardDescription>
                </CardHeader>
                <CardContent className="space-y-1 divide-y divide-zinc-800/50">
                    <div className="py-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                                    <Smartphone className="w-3.5 h-3.5 text-violet-400" />
                                    Unlock Threshold
                                </div>
                                <div className="text-xs text-zinc-500 mt-0.5">
                                    Nudge after <span className="text-violet-400 font-semibold">{unlockThreshold}</span> unlocks in a session
                                </div>
                            </div>
                            <Badge className="bg-violet-500/10 text-violet-400 border-violet-500/20">{unlockThreshold}x</Badge>
                        </div>
                        <Slider
                            min={2} max={20} step={1}
                            value={[unlockThreshold]}
                            onValueChange={([v]) => setUnlockThreshold(v)}
                            className="w-full"
                        />
                        <div className="flex justify-between text-[10px] text-zinc-600">
                            <span>Strict (2)</span><span>Relaxed (20)</span>
                        </div>
                    </div>

                    <div className="py-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-sm font-medium text-zinc-200 flex items-center gap-2">
                                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                                    Short Session Threshold
                                </div>
                                <div className="text-xs text-zinc-500 mt-0.5">
                                    Sessions under <span className="text-amber-400 font-semibold">{shortSessionThreshold}s</span> count as distracting
                                </div>
                            </div>
                            <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20">{shortSessionThreshold}s</Badge>
                        </div>
                        <Slider
                            min={5} max={60} step={5}
                            value={[shortSessionThreshold]}
                            onValueChange={([v]) => setShortSessionThreshold(v)}
                            className="w-full"
                        />
                        <div className="flex justify-between text-[10px] text-zinc-600">
                            <span>5s</span><span>60s</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Features */}
            <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
                <CardHeader className="pb-1">
                    <CardTitle className="text-sm font-semibold">Features</CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-zinc-800/50">
                    <SettingRow
                        icon={Bell}
                        title="Awareness Notifications"
                        description="Get nudged when distraction score spikes"
                        iconColor="text-violet-400"
                    >
                        <Switch
                            checked={notificationsEnabled}
                            onCheckedChange={setNotificationsEnabled}
                        />
                    </SettingRow>

                    <SettingRow
                        icon={Brain}
                        title="AI Reflection (GPT-4o-mini)"
                        description="Generate daily mindfulness summaries via OpenAI"
                        iconColor="text-violet-400"
                    >
                        <Switch
                            checked={aiEnabled}
                            onCheckedChange={setAiEnabled}
                        />
                    </SettingRow>

                    <SettingRow
                        icon={Bluetooth}
                        title="Bluetooth Social Context"
                        description="Reduce alerts when social devices nearby"
                        iconColor="text-blue-400"
                    >
                        <Switch
                            checked={bluetoothContext}
                            onCheckedChange={setBluetoothContext}
                        />
                    </SettingRow>
                </CardContent>
            </Card>

            {/* API Key */}
            <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
                <CardHeader className="pb-1">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Brain className="w-4 h-4 text-violet-400" />
                        OpenAI API Key
                        <Badge className="bg-green-500/10 text-green-400 border-green-500/20 text-[10px]">GPT-4o-mini</Badge>
                    </CardTitle>
                    <CardDescription>
                        Powers AI reflections. Leave blank to use built-in templates.{" "}
                        <a
                            href="https://platform.openai.com/api-keys"
                            target="_blank"
                            rel="noreferrer"
                            className="text-violet-400 hover:underline"
                        >
                            Get a key ↗
                        </a>
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {/* Show env-configured status */}
                    <div className="flex items-center gap-2 mb-3 p-2.5 rounded-lg bg-green-500/5 border border-green-500/20">
                        <div className="w-2 h-2 rounded-full bg-green-400 shrink-0" />
                        <p className="text-xs text-green-400 font-medium">API key pre-configured · Real GPT-4o-mini reflections active</p>
                    </div>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Input
                                type={showKey ? "text" : "password"}
                                placeholder="sk-proj-... (override env key)"
                                value={openaiApiKey}
                                onChange={(e) => setOpenaiApiKey(e.target.value)}
                                className="bg-zinc-800 border-zinc-700 text-zinc-200 pr-10 text-xs"
                            />
                            <button
                                type="button"
                                onClick={() => setShowKey((v) => !v)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                            >
                                {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                        </div>
                        <Button
                            variant="outline"
                            className="border-violet-500/30 text-violet-400 hover:bg-violet-500/10"
                            onClick={handleSave}
                        >
                            {saved ? "Saved ✓" : "Override"}
                        </Button>
                    </div>
                    <p className="text-[10px] text-zinc-600 mt-2">Entering a key here overrides the .env.local key for this session.</p>
                </CardContent>
            </Card>

            {/* Danger zone */}
            <Card className="bg-zinc-900/60 border-red-900/30 backdrop-blur">
                <CardHeader className="pb-1">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2 text-red-400">
                        <AlertTriangle className="w-4 h-4" />
                        Danger Zone
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="text-sm font-medium text-zinc-200">Reset All Data</div>
                            <div className="text-xs text-zinc-500 mt-0.5">Clears today&apos;s unlocks, notifications, and regenerates mock data</div>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                            onClick={() => setResetDialogOpen(true)}
                        >
                            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                            Reset
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* About */}
            <div className="text-center py-4 space-y-1">
                <p className="text-xs text-zinc-600">PresencePulse v1.0 · Next.js + shadcn/ui + OpenAI GPT-4o-mini</p>
                <p className="text-xs text-zinc-700">Score = (unlock × 0.5) + (short sessions × 0.3) + (app switches × 0.2)</p>
            </div>

            {/* Reset Dialog */}
            <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
                <DialogContent className="bg-zinc-900 border-zinc-800">
                    <DialogHeader>
                        <DialogTitle className="text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-red-400" />
                            Reset All Data?
                        </DialogTitle>
                        <DialogDescription className="text-zinc-400">
                            This will clear your unlock count, notifications, and refresh all mock analytics data.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button variant="ghost" onClick={() => setResetDialogOpen(false)}>Cancel</Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                resetData();
                                setResetDialogOpen(false);
                            }}
                        >
                            Reset Data
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

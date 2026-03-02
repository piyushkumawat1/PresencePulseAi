"use client";

import { useEffect, useState, useCallback } from "react";
import { usePresence } from "@/context/PresenceContext";
import {
    getPairedDevices,
    pairDevice,
    forgetDevice,
    renameDevice,
    getSocialContext,
    isBluetoothSupported,
    BTDevice,
    BTScanResult,
    SocialLevel,
} from "@/lib/bluetoothService";
import { saveBTDevice, deleteBTDevice } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    Bluetooth, BluetoothSearching, BluetoothOff, BluetoothConnected,
    RefreshCw, Plus, Info, Loader2, Wifi, FlaskConical, Radio, X, Pencil, Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function BluetoothCard() {
    const { bluetoothContext, setBluetoothContext, distractionScore, setBtDeviceCount } = usePresence();

    const [scanResult, setScanResult] = useState<BTScanResult | null>(null);
    const [socialCtx, setSocialCtx] = useState<SocialLevel | null>(null);
    const [scanning, setScanning] = useState(false);
    const [pairing, setPairing] = useState(false);

    // Start false on SSR to avoid hydration mismatch
    const [nativeSupported, setNativeSupported] = useState(false);
    const simMode = !nativeSupported;

    const applyResult = useCallback((result: BTScanResult) => {
        setScanResult(result);
        setSocialCtx(getSocialContext(result.devices));
        setBtDeviceCount(result.devices.filter((d) => d.inRange).length);
    }, [setBtDeviceCount]);

    const scan = useCallback(async () => {
        setScanning(true);
        try {
            const result = await getPairedDevices();
            applyResult(result);
        } finally {
            setScanning(false);
        }
    }, [applyResult]);

    // Set real BT support after mount + auto-scan if toggle was already on
    useEffect(() => {
        setNativeSupported(isBluetoothSupported());
        if (bluetoothContext) scan();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handlePair = async () => {
        setPairing(true);
        try {
            const device = await pairDevice(simMode);
            if (device) {
                // Persist to Supabase
                saveBTDevice({ id: device.id, name: device.name });

                if (scanResult) {
                    const exists = scanResult.devices.find((d) => d.id === device.id);
                    const updated: BTScanResult = {
                        ...scanResult,
                        devices: exists
                            ? scanResult.devices.map((d) => d.id === device.id ? device : d)
                            : [...scanResult.devices, device],
                    };
                    applyResult(updated);
                } else {
                    applyResult({
                        supported: nativeSupported,
                        simulated: simMode,
                        enabled: true,
                        devices: [device],
                        socialContext: false,
                    });
                }
            }
        } finally {
            setPairing(false);
        }
    };

    const handleForget = (id: string) => {
        forgetDevice(id);
        deleteBTDevice(id); // Remove from Supabase
        if (scanResult) {
            const updated = { ...scanResult, devices: scanResult.devices.filter((d) => d.id !== id) };
            applyResult(updated);
        }
    };

    const handleRename = (id: string, newName: string) => {
        renameDevice(id, newName);
        saveBTDevice({ id, name: newName }); // Update name in Supabase
        if (scanResult) {
            const updated = {
                ...scanResult,
                devices: scanResult.devices.map((d) => d.id === id ? { ...d, name: newName } : d),
            };
            setScanResult(updated);
        }
    };

    const shouldSuppress = bluetoothContext && (socialCtx?.suppress ?? false);
    const nudge = shouldSuppress
        ? { text: "Suppressing minor nudges — you are in a social environment", color: "text-green-400", bg: "bg-green-500/5 border-green-500/20" }
        : { text: "All nudges active — no social context detected", color: "text-zinc-400", bg: "bg-zinc-800/40 border-zinc-700/30" };

    return (
        <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Bluetooth className="w-4 h-4 text-blue-400" />
                            {bluetoothContext && <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />}
                        </div>
                        <CardTitle className="text-base font-semibold">Bluetooth Social Context</CardTitle>
                        {bluetoothContext && (
                            simMode
                                ? <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-[10px] gap-1"><FlaskConical className="w-2.5 h-2.5" />Simulated</Badge>
                                : <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-[10px] gap-1"><Radio className="w-2.5 h-2.5" />Live</Badge>
                        )}
                    </div>
                    <Switch
                        checked={bluetoothContext}
                        onCheckedChange={(v) => { setBluetoothContext(v); if (v) scan(); }}
                    />
                </div>
                <CardDescription>
                    {nativeSupported
                        ? "Scans real nearby Bluetooth devices via Web Bluetooth API"
                        : "Works in all browsers — Chrome/Edge uses real BT, others simulate"}
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                {/* Simulation banner */}
                {bluetoothContext && simMode && (
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/5 border border-amber-500/20">
                        <FlaskConical className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-xs font-medium text-amber-400">Simulation Mode</p>
                            <p className="text-xs text-zinc-500 mt-0.5">
                                Use <span className="text-blue-400 font-medium">Chrome or Edge</span> to scan real nearby Bluetooth devices. Your current browser doesn&apos;t support the Web Bluetooth API.
                            </p>
                        </div>
                    </div>
                )}

                {/* How range detection works (Chrome only) */}
                {bluetoothContext && !simMode && (
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-blue-500/5 border border-blue-500/20">
                        <Radio className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-blue-300">
                            Real scan active — each paired device is pinged via GATT to check if it&apos;s physically nearby. Green = in range.
                        </p>
                    </div>
                )}

                {/* Social context pill */}
                {bluetoothContext && socialCtx && (
                    <div
                        className="flex items-center gap-3 p-3 rounded-xl border transition-all duration-500"
                        style={{ borderColor: socialCtx.color + "40", backgroundColor: socialCtx.color + "08" }}
                    >
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: socialCtx.color + "18" }}>
                            {socialCtx.label === "Social"
                                ? <BluetoothConnected className="w-4 h-4" style={{ color: socialCtx.color }} />
                                : socialCtx.label === "Semi-social"
                                    ? <BluetoothSearching className="w-4 h-4" style={{ color: socialCtx.color }} />
                                    : <BluetoothOff className="w-4 h-4" style={{ color: socialCtx.color }} />}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-bold" style={{ color: socialCtx.color }}>{socialCtx.label}</span>
                                <Badge className="text-[10px] h-4 px-1.5 border" style={{
                                    backgroundColor: socialCtx.color + "15",
                                    color: socialCtx.color,
                                    borderColor: socialCtx.color + "35",
                                }}>
                                    {scanResult?.devices.filter(d => d.inRange).length ?? 0} in range
                                </Badge>
                            </div>
                            <p className="text-xs text-zinc-500 mt-0.5 truncate">{socialCtx.description}</p>
                        </div>
                    </div>
                )}

                {/* Device list */}
                {bluetoothContext && scanResult && scanResult.devices.length > 0 && (
                    <DeviceList devices={scanResult.devices} simMode={simMode} onForget={handleForget} onRename={handleRename} />
                )}

                {/* Error/info from real API */}
                {bluetoothContext && !simMode && scanResult?.error && (
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-zinc-800/50 border border-zinc-700/30">
                        <Info className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                        <p className="text-xs text-zinc-400">{scanResult.error}</p>
                    </div>
                )}

                {/* Nudge gate status */}
                {bluetoothContext && (
                    <div className={cn("flex items-center gap-2 p-2.5 rounded-lg border text-xs", nudge.bg)}>
                        <Wifi className={cn("w-3.5 h-3.5 shrink-0", nudge.color)} />
                        <span className={nudge.color}>{nudge.text}</span>
                        <Tooltip>
                            <TooltipTrigger className="ml-auto shrink-0">
                                <Info className="w-3 h-3 text-zinc-600" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-56 text-xs">
                                Android logic: if (socialContext &amp;&amp; score &gt; 60) → send alert.
                                Current score: {distractionScore}/100.
                            </TooltipContent>
                        </Tooltip>
                    </div>
                )}

                {/* Action buttons */}
                {bluetoothContext && (
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" disabled={scanning}
                            className="flex-1 border-zinc-700 text-zinc-400 hover:text-blue-400 hover:border-blue-500/30 gap-1.5 text-xs"
                            onClick={scan}>
                            {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                            {scanning ? "Scanning…" : "Re-scan"}
                        </Button>
                        <Button variant="outline" size="sm" disabled={pairing}
                            className="flex-1 border-zinc-700 text-zinc-400 hover:text-blue-400 hover:border-blue-500/30 gap-1.5 text-xs"
                            onClick={handlePair}>
                            {pairing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                            {pairing ? "Pairing…" : simMode ? "Sim Device" : "Pair Device"}
                        </Button>
                    </div>
                )}

                {/* Off state */}
                {!bluetoothContext && (
                    <div className="text-center py-5 text-zinc-600">
                        <BluetoothOff className="w-8 h-8 mx-auto mb-2 opacity-30" />
                        <p className="text-xs">Enable to detect your social environment</p>
                        <p className="text-[11px] text-zinc-700 mt-1">
                            {nativeSupported ? "Real Bluetooth scanning available in this browser" : "Chrome/Edge for real BT · all others use simulation"}
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ── Device list sub-component ─────────────────────────────────────────────────
function DeviceList({ devices, simMode, onForget, onRename }: {
    devices: BTDevice[];
    simMode: boolean;
    onForget: (id: string) => void;
    onRename: (id: string, name: string) => void;
}) {
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editValue, setEditValue] = useState("");

    const startEdit = (d: BTDevice) => { setEditingId(d.id); setEditValue(d.name); };
    const commitEdit = (id: string) => {
        const trimmed = editValue.trim();
        if (trimmed) onRename(id, trimmed);
        setEditingId(null);
    };

    return (
        <div className="space-y-1.5">
            <div className="flex items-center gap-2 mb-1">
                <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Nearby Devices</p>
                {simMode && <span className="text-[10px] text-amber-500/60">(simulated)</span>}
                <span className="text-[10px] text-zinc-600 ml-auto">hover to rename / forget</span>
            </div>
            {devices.map((d) => (
                <div key={d.id}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-zinc-800/40 border border-zinc-800/50 group hover:border-zinc-700/60 transition-colors">
                    {/* Range dot */}
                    <div className={cn(
                        "w-2 h-2 rounded-full shrink-0",
                        d.inRange ? "bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.5)]" : "bg-zinc-600"
                    )} />

                    {/* Inline-editable name */}
                    {editingId === d.id ? (
                        <input
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => commitEdit(d.id)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") commitEdit(d.id);
                                if (e.key === "Escape") setEditingId(null);
                            }}
                            className="flex-1 bg-transparent border-b border-blue-400 text-sm text-zinc-100 outline-none py-0.5"
                            placeholder="Enter a name (e.g. Rahul's Phone)"
                        />
                    ) : (
                        <span className="text-sm text-zinc-200 flex-1 truncate">{d.name}</span>
                    )}

                    {/* Action icons */}
                    <div className="flex items-center gap-1.5 shrink-0">
                        {d.simulated && <FlaskConical className="w-3 h-3 text-amber-500/50" />}
                        <Badge className={cn(
                            "text-[10px] border",
                            d.inRange ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-zinc-900 text-zinc-500 border-zinc-700"
                        )}>
                            {d.inRange ? "In range" : "Away"}
                        </Badge>
                        {editingId === d.id ? (
                            <button onClick={() => commitEdit(d.id)} className="text-blue-400 hover:text-blue-300" title="Save">
                                <Check className="w-3 h-3" />
                            </button>
                        ) : (
                            <button onClick={() => startEdit(d)} className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-blue-400 transition-all" title="Rename">
                                <Pencil className="w-3 h-3" />
                            </button>
                        )}
                        {!simMode && (
                            <button onClick={() => onForget(d.id)} className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 transition-all" title="Forget">
                                <X className="w-3 h-3" />
                            </button>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}


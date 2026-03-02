"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, BarChart3, Settings, Brain, Activity, Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { usePresence } from "@/context/PresenceContext";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/stats", label: "Stats", icon: BarChart3 },
    { href: "/settings", label: "Settings", icon: Settings },
];

function NavContent({ onClose }: { onClose?: () => void }) {
    const pathname = usePathname();
    const { distractionLevel, distractionScore, notifications } = usePresence();

    const levelColors: Record<string, string> = {
        LOW: "bg-green-500/10 text-green-400 border-green-500/20",
        MEDIUM: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        HIGH: "bg-red-500/10 text-red-400 border-red-500/20",
    };

    return (
        <div className="flex flex-col h-full py-6">
            {/* Logo */}
            <div className="px-6 mb-8">
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shadow-lg">
                            <Brain className="w-5 h-5 text-white" />
                        </div>
                        <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-zinc-950 animate-pulse" />
                    </div>
                    <div>
                        <h1 className="font-bold text-base text-white leading-none">PresencePulse</h1>
                        <p className="text-xs text-zinc-500 mt-0.5">Distraction AI</p>
                    </div>
                </div>
            </div>

            {/* Live score pill */}
            <div className="px-4 mb-6">
                <div className={cn("rounded-xl p-3 border", levelColors[distractionLevel])}>
                    <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium">Live Distraction Score</span>
                        <Activity className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold">{distractionScore}</span>
                        <span className="text-xs opacity-70">/100</span>
                    </div>
                </div>
            </div>

            {/* Nav links */}
            <nav className="px-3 flex-1 space-y-1">
                {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                    const active = pathname === href;
                    return (
                        <Link
                            key={href}
                            href={href}
                            onClick={onClose}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                                active
                                    ? "bg-violet-500/15 text-violet-300 border border-violet-500/20"
                                    : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60"
                            )}
                        >
                            <Icon className={cn("w-4 h-4 shrink-0", active ? "text-violet-400" : "")} />
                            {label}
                            {label === "Dashboard" && notifications.length > 0 && (
                                <Badge className="ml-auto text-[10px] px-1.5 py-0 h-4 bg-red-500/20 text-red-400 border-red-500/30">
                                    {notifications.length}
                                </Badge>
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="px-6 pt-6 border-t border-zinc-800/50">
                <p className="text-xs text-zinc-600 leading-relaxed">
                    Monitoring active · Updates every 30s
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                    <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-xs text-green-400">Live</span>
                </div>
            </div>
        </div>
    );
}

export function Sidebar() {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <>
            {/* Desktop sidebar */}
            <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col glass border-r border-zinc-800/50 z-30">
                <NavContent />
            </aside>

            {/* Mobile top bar */}
            <div className="lg:hidden fixed top-0 left-0 right-0 z-40 glass border-b border-zinc-800/50 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center">
                        <Brain className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold text-sm">PresencePulse</span>
                </div>
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Menu className="w-4 h-4" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-72 p-0 bg-zinc-950 border-zinc-800">
                        <NavContent onClose={() => setMobileOpen(false)} />
                    </SheetContent>
                </Sheet>
            </div>

            {/* Mobile spacer */}
            <div className="lg:hidden h-14" />
        </>
    );
}

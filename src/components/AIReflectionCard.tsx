"use client";

import { useEffect, useState } from "react";
import { usePresence } from "@/context/PresenceContext";
import { AIEngine } from "@/lib/AIEngine";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, RefreshCw, Loader2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export function AIReflectionCard() {
    const { distractionScore, focusScore, unlockCount, appUsage, peakHour, totalScreenTime, aiEnabled, geminiApiKey } = usePresence();
    const [reflection, setReflection] = useState<string>("");
    const [loading, setLoading] = useState(false);
    const [generated, setGenerated] = useState(false);

    const generate = async () => {
        if (!aiEnabled) return;
        setLoading(true);
        try {
            const text = await AIEngine.generateInsight(geminiApiKey);
            setReflection(text);
            setGenerated(true);
        } finally {
            setLoading(false);
        }
    };

    // Auto-generate on mount
    useEffect(() => {
        if (aiEnabled && !generated) {
            generate();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [aiEnabled]);

    return (
        <Card className="bg-zinc-900/60 border-zinc-800/50 backdrop-blur">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-violet-400" />
                        <CardTitle className="text-base font-semibold">AI Reflection</CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                        {!aiEnabled && (
                            <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-500">
                                Disabled
                            </Badge>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-zinc-500 hover:text-violet-400"
                            onClick={generate}
                            disabled={loading || !aiEnabled}
                        >
                            <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
                        </Button>
                    </div>
                </div>
                <CardDescription>Powered by OpenAI GPT-4o-mini · Daily mindfulness summary</CardDescription>
            </CardHeader>
            <CardContent>
                {!aiEnabled ? (
                    <div className="text-center py-6 text-zinc-500">
                        <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">Enable AI in Settings to unlock reflections.</p>
                    </div>
                ) : loading ? (
                    <div className="flex items-center justify-center py-8 gap-2 text-zinc-500">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-sm">Generating your reflection…</span>
                    </div>
                ) : (
                    <ScrollArea className="h-44">
                        <div className="pr-2">
                            {/* Context pills */}
                            <div className="flex flex-wrap gap-1.5 mb-3">
                                <Badge className="bg-violet-500/10 text-violet-400 border-violet-500/20 text-xs">
                                    {unlockCount} unlocks
                                </Badge>
                                <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-xs">
                                    Score: {distractionScore}
                                </Badge>
                                <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-xs">
                                    {totalScreenTime}m screen time
                                </Badge>
                            </div>
                            <p className="text-sm text-zinc-300 leading-relaxed">{reflection}</p>
                        </div>
                    </ScrollArea>
                )}
            </CardContent>
        </Card>
    );
}

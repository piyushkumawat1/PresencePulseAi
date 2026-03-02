import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PresenceProvider } from "@/context/PresenceContext";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "@/components/Sidebar";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "PresencePulse — Digital Wellbeing Dashboard",
  description: "AI-powered distraction detection and mindfulness tracking. Monitor your screen habits, get nudges, and reclaim your focus.",
  keywords: "digital wellbeing, screen time, distraction, focus, mindfulness",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} min-h-screen mesh-bg`}>
        <PresenceProvider>
          <TooltipProvider>
            <div className="flex min-h-screen">
              <Sidebar />
              <main className="flex-1 min-w-0 lg:ml-64">
                <div className="min-h-screen p-4 md:p-6 lg:p-8">
                  {children}
                </div>
              </main>
            </div>
          </TooltipProvider>
        </PresenceProvider>
      </body>
    </html>
  );
}

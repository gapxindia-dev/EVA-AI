"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Camera, Captions, Contrast, FileText, Home, Languages, Menu,
  Mic, Moon, Monitor, Settings, Square, Sun, User, Volume2, X, Sparkles
} from "lucide-react";
import { BRAND } from "@/lib/config/brand";
import { EvaLogo } from "@/components/EvaLogo";
import { useEva } from "@/components/EvaProvider";
import { CtrlVoiceAssistant } from "@/components/CtrlVoiceAssistant";

const NAV_GROUPS = [
  { title: "OVERVIEW", links: [{ href: "/dashboard", label: "Dashboard", icon: Home }] },
  { title: "ASSISTANT", links: [
    { href: "/assistant", label: "AI Assistant", icon: Sparkles },
    { href: "/describe", label: "Image & text reader", icon: Camera },
    { href: "/screen", label: "Screen reader", icon: Monitor },
    { href: "/files", label: "Documents", icon: FileText },
  ]},
  { title: "SPEECH", links: [
    { href: "/stt", label: "Speech to text", icon: Mic },
    { href: "/captions", label: "Live captions", icon: Captions },
    { href: "/tts", label: "Text to speech", icon: Volume2 },
    { href: "/navigation", label: "Navigation", icon: Languages },
  ]},
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authenticated, loadingSession, settings, updateSettings, isSpeaking, stopSpeaking } = useEva();
  const [menuOpen, setMenuOpen] = useState(false);
  const isPublicRoute = pathname === "/" || pathname === "/login" || pathname === "/about";

  useEffect(() => {
    if (loadingSession) return;
    if (!authenticated && !isPublicRoute) router.replace("/login");
    if (authenticated && pathname === "/login") router.replace("/dashboard");
  }, [authenticated, isPublicRoute, loadingSession, pathname, router]);

  if (isPublicRoute) return <>{children}</>;
  if (loadingSession || !authenticated) {
    return <main className="min-h-screen grid place-items-center text-white" aria-live="polite">
      <div className="text-center"><div className="mx-auto mb-4"><EvaLogo size={76}/></div><p className="text-sm text-slate-400">Preparing your secure EVA workspace…</p></div>
    </main>;
  }

  const toggleTheme = () => updateSettings({ accessibility: { theme: settings.accessibility.theme === "light" ? "dark" : "light" } });
  const toggleContrast = () => updateSettings({ accessibility: { highContrast: !settings.accessibility.highContrast } });
  const activeLabel = NAV_GROUPS.flatMap(g => g.links).find(x => x.href === pathname)?.label || "EVA Workspace";

  return <div className="min-h-screen">
    <a href="#main-content" className="skip-link">Skip to main content</a>
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[252px] flex-col border-r px-4 py-5 lg:flex" style={{background:"rgba(8,14,25,.94)",borderColor:"var(--eva-border)",backdropFilter:"blur(22px)"}}>
      <Link href="/dashboard" className="mb-9 flex items-center gap-3 px-2">
        <EvaLogo size={48}/>
        <span><span className="block text-lg font-bold tracking-[.22em] text-white">EVA</span><span className="block text-[10px] tracking-[.18em] text-slate-500">INTELLIGENCE SPACE</span></span>
      </Link>
      <div className="mb-5 rounded-2xl border p-3" style={{borderColor:"var(--eva-border)",background:"linear-gradient(135deg,rgba(34,151,210,.13),rgba(18,30,48,.55))"}}>
        <div className="flex items-center gap-2 text-xs font-semibold text-cyan-200"><span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]"/> EVA SYSTEM READY</div>
        <p className="mt-2 text-[11px] leading-5 text-slate-400">Your personal accessibility workspace</p>
      </div>
      <nav aria-label="Primary navigation" className="flex-1 space-y-6 overflow-y-auto">
        {NAV_GROUPS.map(group=><div key={group.title}>
          <p className="mb-2 px-3 text-[10px] font-bold tracking-[.2em] text-slate-500">{group.title}</p>
          <div className="space-y-1">{group.links.map(({href,label,icon:Icon})=>{
            const active=pathname===href;
            return <Link key={href} href={href} aria-current={active?"page":undefined} className="eva-nav-link">
              <Icon className="h-[18px] w-[18px] shrink-0"/><span>{label}</span>
            </Link>;
          })}</div>
        </div>)}
      </nav>
      <div className="mt-5 border-t pt-4" style={{borderColor:"var(--eva-border)"}}>
        <Link href="/settings" className="eva-nav-link"><Settings className="h-[18px] w-[18px]"/>Settings & preferences</Link>
        <Link href="/profile" className="mt-2 flex items-center gap-3 rounded-xl border p-3 transition hover:bg-white/5" style={{borderColor:"var(--eva-border)"}}>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-cyan-300/10 text-sm font-bold text-cyan-200">{user?.displayName?.slice(0,1)?.toUpperCase()||"U"}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-100">{user?.displayName||"Your profile"}</span><span className="block text-[11px] text-slate-500">Personal account</span></span>
          <User className="h-4 w-4 text-slate-500"/>
        </Link>
      </div>
    </aside>

    <div className="lg:pl-[252px]">
      <header className="sticky top-0 z-30 border-b backdrop-blur-xl" style={{background:"rgba(7,11,20,.84)",borderColor:"var(--eva-border)"}}>
        <div className="flex h-[70px] items-center justify-between gap-3 px-4 sm:px-7">
          <div className="flex items-center gap-3">
            <button type="button" onClick={()=>setMenuOpen(v=>!v)} className="eva-btn-secondary grid h-10 w-10 place-items-center lg:hidden" aria-label="Toggle navigation" aria-expanded={menuOpen}>{menuOpen?<X className="h-5 w-5"/>:<Menu className="h-5 w-5"/>}</button>
            <div><p className="eva-eyebrow hidden sm:block">PERSONAL AI PLATFORM</p><h1 className="text-base font-semibold tracking-tight">{activeLabel}</h1></div>
          </div>
          <div className="flex items-center gap-2">
            {isSpeaking&&<button type="button" onClick={stopSpeaking} className="eva-btn-secondary flex items-center gap-2 px-3 text-xs"><Square className="h-3.5 w-3.5 fill-current"/>Stop voice</button>}
            <button type="button" onClick={toggleTheme} className="eva-btn-secondary grid h-10 w-10 place-items-center" aria-label="Toggle theme">{settings.accessibility.theme==="light"?<Moon className="h-4 w-4"/>:<Sun className="h-4 w-4"/>}</button>
            <button type="button" onClick={toggleContrast} className="eva-btn-secondary grid h-10 w-10 place-items-center" aria-label="Toggle high contrast" aria-pressed={settings.accessibility.highContrast}><Contrast className="h-4 w-4"/></button>
            <Link href="/profile" className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-sm font-bold text-cyan-100 sm:hidden">{user?.displayName?.slice(0,1)?.toUpperCase()||"U"}</Link>
          </div>
        </div>
        {menuOpen&&<nav aria-label="Mobile navigation" className="max-h-[70vh] overflow-y-auto border-t px-4 py-3 lg:hidden" style={{background:"var(--eva-surface)",borderColor:"var(--eva-border)"}}>
          {NAV_GROUPS.flatMap(g=>g.links).map(({href,label,icon:Icon})=><Link key={href} href={href} onClick={()=>setMenuOpen(false)} className="eva-nav-link"><Icon className="h-4 w-4"/>{label}</Link>)}
          <Link href="/settings" onClick={()=>setMenuOpen(false)} className="eva-nav-link"><Settings className="h-4 w-4"/>Settings</Link>
        </nav>}
      </header>
      <main id="main-content" className="mx-auto min-h-[calc(100vh-150px)] w-full max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8">{children}</main>
      <CtrlVoiceAssistant/>
      <footer className="border-t px-5 py-5 text-xs text-slate-500" style={{borderColor:"var(--eva-border)"}}>
        <div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-2 sm:flex-row"><span><strong className="text-slate-300">{BRAND.fullName}</strong> · {BRAND.teamName}</span><span>© {new Date().getFullYear()} EVA · GAPX.INDIA · Hari Krishna &amp; Anubhav Goswami</span></div>
      </footer>
    </div>
  </div>;
}

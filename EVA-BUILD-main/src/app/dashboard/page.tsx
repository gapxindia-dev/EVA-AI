"use client";

import Link from "next/link";
import { useEva } from "@/components/EvaProvider";
import {
  ArrowUpRight, AudioLines, Camera, Captions, CheckCircle2, Clock3,
  FileText, Languages, Mic, Monitor, Sparkles, Volume2, Eye, Activity
} from "lucide-react";

const workspaces = [
  { href:"/assistant", icon:Sparkles, title:"AI Assistant", desc:"Ask questions by voice or text and get clear answers you can listen to.", tag:"CONVERSATIONAL AI" },
  { href:"/describe", icon:Eye, title:"Image & text reader", desc:"Describe photos, read labels and signs, or hear what is around you.", tag:"VISUAL INTELLIGENCE" },
  { href:"/files", icon:FileText, title:"Documents", desc:"Read PDF, Word and text files aloud, summarize them or ask questions.", tag:"SMART WORKSPACE" },
  { href:"/captions", icon:AudioLines, title:"Live captions", desc:"Large, high-contrast captions for conversations as they happen.", tag:"AUDIO INTELLIGENCE" },
];
const quick = [
  {href:"/describe?mode=ocr",icon:Camera,label:"Read text from a photo",detail:"Labels, bills, signs"},
  {href:"/describe?mode=surroundings",icon:Eye,label:"Describe my surroundings",detail:"Take a photo of the scene"},
  {href:"/screen",icon:Monitor,label:"Screen assistance",detail:"Read visible content"},
  {href:"/stt",icon:Mic,label:"Speech to text",detail:"Dictate and save notes"},
  {href:"/tts",icon:Volume2,label:"Read aloud",detail:"Listen to any text"},
  {href:"/navigation",icon:Languages,label:"Accessible navigation",detail:"Explore with guidance"},
];

export default function DashboardPage() {
  const { user, settings, providers } = useEva();
  const firstName=user?.displayName?.trim().split(/\s+/)[0]||"there";
  const providerItems=[
    {label:"AI engine",ok:providers.gemini},
    {label:"Voice output",ok:providers.elevenLabs},
    {label:"Cloud storage",ok:providers.database},
  ];
  return <div className="space-y-8">
    <section className="relative overflow-hidden rounded-[1.6rem] border p-6 sm:p-9" style={{borderColor:"var(--eva-border)",background:"radial-gradient(ellipse at 85% 15%,rgba(42,177,235,.22),transparent 36%),linear-gradient(125deg,#101f33,#0b1423 68%,#101a2a)"}}>
      <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-cyan-300/10"/><div className="pointer-events-none absolute -right-2 -top-10 h-44 w-44 rounded-full border border-cyan-300/10"/>
      <div className="relative max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-[10px] font-bold tracking-[.18em] text-cyan-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400"/> YOUR PERSONAL AI WORKSPACE</div>
        <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-[2.7rem]">Good to see you, {firstName}<span className="text-cyan-300">.</span></h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">A more connected way to see, hear, understand and get things done. What would you like to work on today?</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/assistant" className="eva-btn-primary inline-flex items-center gap-2 px-5 text-sm"><Sparkles className="h-4 w-4"/>Talk to EVA<ArrowUpRight className="h-4 w-4"/></Link>
          <Link href="/describe" className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white transition hover:bg-white/10"><Camera className="h-4 w-4"/>Read an image</Link>
        </div>
      </div>
      <div className="relative mt-8 grid grid-cols-2 gap-2 border-t border-white/10 pt-5 sm:max-w-[510px] sm:grid-cols-4">
        {[{icon:Eye,label:"Vision"},{icon:AudioLines,label:"Hearing"},{icon:Languages,label:"Multilingual"},{icon:Activity,label:"AI powered"}].map(({icon:Icon,label})=><div key={label} className="flex items-center gap-2 text-xs text-slate-300"><Icon className="h-4 w-4 text-cyan-300"/>{label}</div>)}
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-3">
      <div className="eva-card flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-300/10 text-cyan-300"><Languages className="h-5 w-5"/></span><div><p className="text-xs text-[var(--eva-muted)]">Preferred language</p><p className="mt-1 text-sm font-semibold">{settings.preferences.preferredLanguage}</p></div></div>
      <div className="eva-card flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-400/10 text-violet-300"><Clock3 className="h-5 w-5"/></span><div><p className="text-xs text-[var(--eva-muted)]">Your appearance</p><p className="mt-1 text-sm font-semibold capitalize">{settings.accessibility.theme} mode</p></div></div>
      <div className="eva-card flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300"><CheckCircle2 className="h-5 w-5"/></span><div><p className="text-xs text-[var(--eva-muted)]">Workspace</p><p className="mt-1 text-sm font-semibold">Personalized for you</p></div></div>
    </section>

    <section>
      <div className="mb-4 flex items-end justify-between gap-3"><div><p className="eva-eyebrow">YOUR WORKSPACES</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Explore EVA</h2><p className="mt-1 text-sm text-[var(--eva-muted)]">Purpose-built spaces for different kinds of tasks.</p></div><span className="hidden text-xs text-[var(--eva-muted)] sm:block">04 workspaces</span></div>
      <div className="grid gap-4 md:grid-cols-2">
        {workspaces.map(({href,icon:Icon,title,desc,tag})=><Link key={href} href={href} className="group eva-card p-5 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/40 sm:p-6">
          <div className="flex items-start justify-between"><span className="grid h-12 w-12 place-items-center rounded-2xl border border-cyan-300/15 bg-cyan-300/[.08] text-cyan-200"><Icon className="h-6 w-6"/></span><ArrowUpRight className="h-5 w-5 text-[var(--eva-muted)] transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-cyan-300"/></div>
          <p className="mt-5 text-[10px] font-bold tracking-[.17em] text-cyan-300">{tag}</p><h3 className="mt-1 text-lg font-semibold">{title}</h3><p className="mt-2 max-w-md text-sm leading-6 text-[var(--eva-muted)]">{desc}</p>
        </Link>)}
      </div>
    </section>

    <section className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
      <div><div className="mb-4"><p className="eva-eyebrow">QUICK LAUNCH</p><h2 className="mt-2 text-xl font-semibold">Pick up where you need</h2></div><div className="grid gap-2 sm:grid-cols-2">
        {quick.map(({href,icon:Icon,label,detail})=><Link key={href} href={href} className="group flex items-center gap-3 rounded-xl border p-3 transition hover:border-cyan-300/30 hover:bg-cyan-300/[.04]" style={{borderColor:"var(--eva-border)",background:"var(--eva-surface)"}}><span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--eva-surface-elevated)] text-cyan-300"><Icon className="h-[18px] w-[18px]"/></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{label}</span><span className="mt-0.5 block text-xs text-[var(--eva-muted)]">{detail}</span></span><ArrowUpRight className="h-4 w-4 text-[var(--eva-muted)] group-hover:text-cyan-300"/></Link>)}
      </div></div>
      <aside className="eva-card p-5"><p className="eva-eyebrow">SYSTEM CONNECTIONS</p><h2 className="mt-2 text-xl font-semibold">EVA services</h2><p className="mt-1 text-xs leading-5 text-[var(--eva-muted)]">Connection status from your current account configuration.</p><div className="mt-5 space-y-4">{providerItems.map(item=><div key={item.label} className="flex items-center justify-between gap-3"><span className="text-sm">{item.label}</span><span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${item.ok?"text-emerald-400":"text-amber-300"}`}><span className={`h-1.5 w-1.5 rounded-full ${item.ok?"bg-emerald-400":"bg-amber-300"}`}/>{item.ok?"Connected":"Needs setup"}</span></div>)}</div><Link href="/settings" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 hover:text-cyan-200">Manage settings<ArrowUpRight className="h-4 w-4"/></Link></aside>
    </section>
  </div>;
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EvaLogo } from "@/components/EvaLogo";
import { ArrowRight, Eye, AudioLines, Languages, FileText, Captions, Monitor, Camera, Clapperboard, ShieldCheck, Sparkles, Volume2, ChevronDown, Check, ScanEye, Waves, PanelsTopLeft } from "lucide-react";

const features = [
  { icon: Eye, title: "Visual understanding", description: "Get help understanding images, camera scenes, objects and everyday surroundings.", tone: "violet" },
  { icon: AudioLines, title: "Hearing assistance", description: "Follow spoken information with speech transcription and accessible audio tools.", tone: "pink" },
  { icon: Captions, title: "Live captions", description: "Turn supported speech into readable captions as conversations happen.", tone: "blue" },
  { icon: Monitor, title: "Screen assistance", description: "Understand on-screen content and make digital experiences easier to navigate.", tone: "cyan" },
  { icon: Languages, title: "Multilingual interaction", description: "Communicate with EVA in supported languages and work more naturally.", tone: "orange" },
  { icon: FileText, title: "Documents workspace", description: "Read, dictate, summarize and organize useful information in one place.", tone: "green" },
  { icon: Clapperboard, title: "Media intelligence", description: "Work with supported audio and video content through transcripts and summaries.", tone: "pink" },
  { icon: Volume2, title: "Text to speech", description: "Listen to written content with voice output and accessible playback controls.", tone: "violet" },
  { icon: ShieldCheck, title: "Personal preferences", description: "Keep your theme, language and accessibility settings connected to your account.", tone: "blue" },
];

const steps = [
  { n:"01", title:"See what matters", text:"Point EVA towards an image, camera scene or screen. Get clear, useful descriptions of the information in front of you.", tag:"EVA VISION", tone:"violet", kind:"vision" },
  { n:"02", title:"Follow every conversation", text:"Turn supported speech into readable text with transcription and live captions, so important details are easier to follow.", tag:"EVA HEARING", tone:"pink", kind:"hearing" },
  { n:"03", title:"Make information usable", text:"Bring documents, summaries and voice tools together in a workspace that helps you understand and act on information.", tag:"EVA WORKSPACE", tone:"green", kind:"workspace" },
];

function EvaMark({size=42}:{size?:number}) { return <EvaLogo size={size}/>; }

function ProductIllustration({kind,tone}:{kind:string;tone:string}) {
  return <div className={`eva-product-visual eva-tone-${tone}`}>
    <div className="eva-visual-top"><span className="flex items-center gap-2"><EvaMark size={22}/><b>EVA</b><span className="text-white/35">/ {kind==="vision"?"Vision":kind==="hearing"?"Hearing":"Workspace"}</span></span><span className="eva-live-dot">● LIVE</span></div>
    {kind==="vision"&&<div className="eva-vision-scene"><div className="eva-scene-sun"/><div className="eva-scene-hill hill-a"/><div className="eva-scene-hill hill-b"/><div className="eva-scan-frame"><ScanEye size={27}/><span>Scene detected</span></div><div className="eva-scene-caption"><b>Visual insight</b><span>Objects and surroundings, made clearer.</span></div></div>}
    {kind==="hearing"&&<div className="eva-hearing-scene"><div className="eva-wave-orb"><Waves size={38}/></div><div className="eva-wave-bars">{Array.from({length: 28},(_,i)=><i key={i} style={{height:`${18+Math.abs(Math.sin(i*1.7))*54}px`}}/>)}</div><div className="eva-transcript"><span>LIVE TRANSCRIPTION</span><b>“Your next stop is Central Station.”</b><small>Speech converted into readable text</small></div></div>}
    {kind==="workspace"&&<div className="eva-work-scene"><div className="eva-work-sidebar"><i/><i/><i/><i/></div><div className="eva-work-document"><span>YOUR DOCUMENT</span><b>Meeting summary</b><i/><i/><i/><i className="short"/><div className="eva-work-pill">Summary ready <Check size={12}/></div></div><div className="eva-work-assist"><Sparkles size={20}/><b>EVA insight</b><span>Key points organised for you.</span></div></div>}
  </div>;
}

function Reveal({children,delay=0}:{children:React.ReactNode;delay?:number}) {
  const [visible,setVisible]=useState(false);
  const [node,setNode]=useState<HTMLDivElement|null>(null);
  useEffect(()=>{
    if(!node)return;
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){setVisible(true);return;}
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){window.setTimeout(()=>setVisible(true),delay);observer.disconnect();}
    },{threshold:0.12,rootMargin:"0px 0px -35px 0px"});
    observer.observe(node);
    return()=>observer.disconnect();
  },[node,delay]);
  return <div ref={setNode} className={`eva-reveal ${visible?"is-visible":""}`}>{children}</div>;
}

export default function LandingPage() {
  return <div className="eva-landing mx-auto w-full max-w-[1600px] px-4 sm:px-7 xl:px-10 text-white">
    <header className="flex items-center justify-between gap-4 py-5 sm:py-6">
      <Link href="/" className="flex items-center gap-3" aria-label="EVA home"><span className="eva-logo-frame"><EvaMark size={40}/></span><span className="text-xl font-bold tracking-[.2em]">EVA</span></Link>
      <nav className="hidden items-center gap-7 text-sm text-slate-300 md:flex"><a href="#capabilities" className="transition hover:text-white">Capabilities</a><a href="#how-it-works" className="transition hover:text-white">How it works</a><a href="#about" className="transition hover:text-white">About EVA</a></nav>
      <Link href="/login" className="eva-nav-cta">Sign in <ArrowRight className="ml-2 inline h-4 w-4"/></Link>
    </header>

    <main>
      <section className="eva-hero relative mt-3 grid items-center gap-10 overflow-hidden rounded-[2rem] border px-6 py-12 sm:px-10 sm:py-16 lg:grid-cols-[1fr_0.95fr] lg:px-14 lg:py-20">
        <div className="eva-hero-glow eva-hero-glow-a"/><div className="eva-hero-glow eva-hero-glow-b"/>
        <div className="relative z-10">
          <div className="eva-hero-kicker"><span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_12px_#6ee7b7]"/> GAPX.INDIA <span className="text-white/30">·</span> ASSISTIVE INTELLIGENCE</div>
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">A more accessible way to <span className="eva-gradient-text">experience information.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">EVA brings visual understanding, hearing assistance and AI-powered tools into one calm, connected workspace — designed to help you see, hear, understand and do more.</p>
          <div className="mt-9 flex flex-wrap gap-3"><Link href="/login" className="eva-btn-primary inline-flex items-center gap-2 px-6">Get started <ArrowRight className="h-4 w-4"/></Link><a href="#capabilities" className="eva-btn-hero-secondary inline-flex items-center gap-2 px-6">Explore capabilities <ChevronDown className="h-4 w-4"/></a></div>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-slate-300"><span className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-300"/> One connected workspace</span><span className="flex items-center gap-2"><Check className="h-4 w-4 text-sky-300"/> Personalised preferences</span></div>
        </div>
        <div className="eva-hero-product relative z-10">
          <div className="eva-product-window"><div className="eva-window-bar"><span/><span/><span/><b>EVA · Your workspace</b><i>•••</i></div><div className="eva-window-content"><div className="eva-window-sidebar"><div className="active"><Eye size={15}/></div><div><AudioLines size={15}/></div><div><Captions size={15}/></div><div><FileText size={15}/></div></div><div className="eva-window-main"><div className="flex items-center justify-between"><div><small>GOOD DAY</small><b>How can EVA help?</b></div><span className="eva-avatar"><EvaMark size={25}/></span></div><div className="eva-window-feature"><div className="eva-window-image"><ScanEye size={32}/><span>VISION</span></div><div><small>VISUAL UNDERSTANDING</small><b>Understand what you see.</b><span>Describe images and scenes</span></div></div><div className="grid grid-cols-2 gap-3"><div className="eva-mini-tile tile-pink"><AudioLines size={19}/><b>Hearing</b><small>Speech tools</small></div><div className="eva-mini-tile tile-blue"><Captions size={19}/><b>Live captions</b><small>Follow along</small></div></div></div></div></div><div className="eva-float-chip chip-one"><span className="bg-emerald-300"/> Ready to assist</div><div className="eva-float-chip chip-two"><Sparkles size={15}/> AI-powered tools</div>
        </div>
        <div className="relative z-10 col-span-full mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{i:Camera,t:"Camera understanding",tone:"cyan"},{i:Monitor,t:"Screen assistance",tone:"violet"},{i:Captions,t:"Live captions",tone:"pink"},{i:AudioLines,t:"Speech transcription",tone:"green"}].map(({i:Icon,t,tone})=><div key={t} className={`eva-glass eva-chip-${tone} flex items-center gap-3 rounded-2xl p-4`}><Icon className="h-5 w-5 shrink-0"/><p className="text-sm text-slate-100">{t}</p></div>)}</div>
      </section>

      <section id="capabilities" className="scroll-mt-8 py-20 sm:py-24">
        <Reveal><div className="mb-10 max-w-2xl"><p className="eva-eyebrow">CAPABILITIES</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">A thoughtful tool for every moment.</h2><p className="mt-4 leading-7 text-slate-400">Explore dedicated spaces that bring together practical accessibility features without crowding your experience.</p></div></Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map(({icon:Icon,title,description,tone},i)=><Reveal key={title} delay={i*45}><article className={`eva-feature-card eva-feature-${tone} group h-full rounded-2xl p-6`}><span className="eva-feature-icon grid h-12 w-12 place-items-center rounded-xl"><Icon className="h-5 w-5"/></span><h3 className="mt-5 text-lg font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-300/75">{description}</p></article></Reveal>)}</div>
      </section>

      <section id="how-it-works" className="scroll-mt-8 py-16 sm:py-24">
        <Reveal><div className="mb-10 max-w-2xl"><p className="eva-eyebrow">HOW EVA WORKS</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Three simple ways to make information work for you.</h2><p className="mt-4 leading-7 text-slate-400">Explore the product visually. Each workspace is designed for a clear task, with tools that work together when you need them.</p></div></Reveal>
        <div className="grid gap-5 lg:grid-cols-3">{steps.map((s,i)=><Reveal key={s.n} delay={i*100}><article className={`eva-how-card eva-how-${s.tone} h-full overflow-hidden rounded-3xl`}><ProductIllustration kind={s.kind} tone={s.tone}/><div className="p-6"><div className="flex items-center justify-between"><span className="eva-eyebrow">{s.tag}</span><span className="text-xs font-bold tracking-[.18em] text-white/35">{s.n}</span></div><h3 className="mt-3 text-xl font-semibold">{s.title}</h3><p className="mt-3 text-sm leading-7 text-slate-300/75">{s.text}</p></div></article></Reveal>)}</div>
        <div className="mt-8 flex justify-center"><Link href="/login" className="eva-btn-primary inline-flex items-center gap-2 px-6">Explore your workspace <ArrowRight className="h-4 w-4"/></Link></div>
      </section>

      <section id="about" className="scroll-mt-8 py-20"><Reveal><div className="eva-cta relative overflow-hidden rounded-[2rem] border px-6 py-12 text-center sm:px-12 sm:py-16"><div className="eva-cta-glow"/><div className="relative"><EvaMark size={54}/><p className="eva-eyebrow mt-4">YOUR SPACE. YOUR WAY.</p><h2 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">Make everyday information easier to access.</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-300/70">Sign in to open your personal EVA workspace, configure your preferences and explore the tools available to you.</p><Link href="/login" className="eva-btn-primary mt-7 inline-flex items-center gap-2 px-6">Get started with EVA <ArrowRight className="h-4 w-4"/></Link></div></div></Reveal></section>
    </main>
    <footer className="mt-8 border-t border-white/[.08] py-8 text-center text-xs leading-6 text-slate-500"><p>© {new Date().getFullYear()} EVA. All Rights Reserved.</p><p>Developed by Hari Krishna &amp; Anubhav Goswami · A GAPX.INDIA initiative</p></footer>
  </div>;
}

"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEva } from "@/components/EvaProvider";
import { EvaLogo } from "@/components/EvaLogo";
import { ArrowLeft, ArrowRight, AudioLines, Camera, Captions, Eye, FileText, ShieldCheck, Sparkles } from "lucide-react";

const ERROR_MESSAGES: Record<string,string> = {
  oauth_state_missing:"The Google sign-in session expired. Please try again.",
  oauth_state_invalid:"Google could not verify this sign-in attempt. Please try again.",
  oauth_state_expired:"The Google sign-in session expired. Please try again.",
  oauth_token_failed:"Google could not complete authentication. Please try again.",
  oauth_profile_failed:"Could not retrieve your Google account details. Please try again.",
  oauth_profile_invalid:"Google returned incomplete account details. Please try again.",
  google_not_configured:"Google Sign-In is not configured yet on this server.",
  database_not_configured:"Cloud database is not configured yet on this server.",
  oauth_cancelled:"Google sign-in was cancelled. Please try again.",
  oauth_failed:"Could not complete Google sign-in. Please try again.",
};

function LoginForm() {
  const router=useRouter();
  const searchParams=useSearchParams();
  const {refreshSession,providers}=useEva();
  const [mode,setMode]=useState<"login"|"register">("login");
  const [fullName,setFullName]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState<string|null>(searchParams.get("error")?ERROR_MESSAGES[searchParams.get("error")!]||"Sign-in failed. Please try again.":null);

  const handleSubmit=async(e:React.FormEvent)=>{
    e.preventDefault();setBusy(true);setError(null);
    try{
      const endpoint=mode==="login"?"/api/auth/login":"/api/auth/register";
      const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(mode==="login"?{email,password}:{fullName,email,password})});
      const data=await res.json();
      if(!res.ok){setError(data.error||"Could not sign in.");return;}
      await refreshSession();router.push("/dashboard");
    }catch{setError("Please check your internet connection and try again.");}
    finally{setBusy(false);}
  };

  return <div className="eva-auth-layout">
    <aside className="eva-auth-visual">
      <Link href="/" className="inline-flex items-center gap-3 text-white"><EvaLogo size={48} wordmark /></Link>
      <div className="relative z-10 mt-auto mb-auto py-14">
        <p className="eva-eyebrow">A MORE ACCESSIBLE WORLD</p>
        <h1 className="mt-5 max-w-lg text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">See more.<br/>Hear more.<br/><span className="eva-gradient-text">Understand more.</span></h1>
        <p className="mt-6 max-w-md text-base leading-7 text-slate-300">A thoughtful AI companion that helps you see, hear, understand and take part with confidence — without feeling defined by a limitation.</p>
        <div className="mt-9 grid max-w-md grid-cols-2 gap-3">
          {[{i:Eye,t:"Visual assistance"},{i:AudioLines,t:"Hearing tools"},{i:Captions,t:"Live captions"},{i:FileText,t:"Smart workspace"}].map(({i:Icon,t})=><div key={t} className="eva-auth-feature"><Icon className="h-4 w-4 text-cyan-200"/><span>{t}</span></div>)}
        </div>
      </div>
      <div className="relative z-10 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck className="h-4 w-4"/> Personal settings connected to your account</div>
      <div className="eva-auth-art" aria-hidden="true"><div className="eva-auth-ring eva-auth-ring-a"/><div className="eva-auth-ring eva-auth-ring-b"/><div className="eva-auth-core"><EvaLogo size={112}/></div></div>
    </aside>

    <main className="eva-auth-form-side">
      <div className="mb-8 flex items-center justify-between"><Link href="/" className="inline-flex items-center gap-2 text-sm text-[var(--eva-muted)] transition hover:text-[var(--eva-fg)]"><ArrowLeft className="h-4 w-4"/> Back to home</Link><span className="text-xs text-[var(--eva-muted)]">GAPX.INDIA</span></div>
      <section className="eva-auth-card">
        <div className="mb-7"><p className="eva-eyebrow">{mode==="login"?"WELCOME BACK":"GET STARTED"}</p><h2 className="mt-2 text-3xl font-semibold tracking-tight">{mode==="login"?"Sign in to EVA":"Create your account"}</h2><p className="mt-2 text-sm leading-6 text-[var(--eva-muted)]">{mode==="login"?"Continue to your personal accessibility workspace.":"Set up your account to personalize your EVA experience."}</p></div>
        {!providers.database&&<div role="status" className="mb-4 rounded-xl border p-3 text-sm" style={{borderColor:"var(--eva-warn)",color:"var(--eva-warn)"}}>PostgreSQL is not configured yet. Some account features may be limited.</div>}
        {error&&<div role="alert" className="mb-4 rounded-xl border p-3 text-sm" style={{borderColor:"var(--eva-danger)",color:"var(--eva-danger)"}}>{error}</div>}
        <a href="/api/auth/google" className="eva-google-button"><svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4.1 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.2A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.8 27.8a12 12 0 0 1 0-7.6V15H5.9a20 20 0 0 0 0 18Z"/><path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 6 29.5 4 24 4A20 20 0 0 0 5.9 15l6.9 5.2c1.6-4.7 6-8.1 11.2-8.1Z"/></svg> Continue with Google</a>
        <div className="my-6 flex items-center gap-3 text-xs text-[var(--eva-muted)]"><span className="h-px flex-1 bg-[var(--eva-border)]"/><span>OR CONTINUE WITH EMAIL</span><span className="h-px flex-1 bg-[var(--eva-border)]"/></div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode==="register"&&<div className="space-y-1.5"><label htmlFor="auth-name" className="text-sm font-medium">Full name</label><input id="auth-name" type="text" required value={fullName} onChange={e=>setFullName(e.target.value)} className="eva-input w-full" autoComplete="name" placeholder="Your full name"/></div>}
          <div className="space-y-1.5"><label htmlFor="auth-email" className="text-sm font-medium">Gmail or email address</label><input id="auth-email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="eva-input w-full" autoComplete="email" placeholder="you@example.com"/></div>
          <div className="space-y-1.5"><label htmlFor="auth-password" className="text-sm font-medium">Password</label><input id="auth-password" type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} className="eva-input w-full" autoComplete={mode==="login"?"current-password":"new-password"} placeholder="At least 8 characters"/></div>
          <button type="submit" disabled={busy} className="eva-btn-primary flex w-full items-center justify-center gap-2">{busy?"Please wait...":mode==="login"?"Sign in":"Create account"}{!busy&&<ArrowRight className="h-4 w-4"/>}</button>
        </form>
        <p className="mt-7 text-center text-sm text-[var(--eva-muted)]">{mode==="login"?"New to EVA?":"Already have an account?"} <button type="button" onClick={()=>{setMode(m=>m==="login"?"register":"login");setError(null)}} className="font-semibold text-cyan-500 hover:underline">{mode==="login"?"Create an account":"Sign in"}</button></p>
        <p className="mt-6 text-center text-[11px] leading-5 text-[var(--eva-muted)]">By continuing, you agree to use EVA responsibly and keep your account credentials secure.</p>
      </section>
      <p className="mt-8 text-center text-xs text-[var(--eva-muted)]">© {new Date().getFullYear()} EVA · Developed by Hari Krishna & Anubhav Goswami · GAPX.INDIA</p>
    </main>
  </div>;
}

export default function LoginPage(){return <Suspense fallback={<div className="py-12 text-center">Loading sign-in...</div>}><LoginForm/></Suspense>;}

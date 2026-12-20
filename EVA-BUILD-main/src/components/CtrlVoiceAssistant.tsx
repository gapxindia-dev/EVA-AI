"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AudioLines, Mic, MicOff, X } from "lucide-react";
import { useEva } from "@/components/EvaProvider";
import { readTextStream } from "@/lib/client/image";

type RecognitionResult = {
  isFinal: boolean;
  0: { transcript: string };
};
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface RecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionConstructor = new () => RecognitionInstance;
type VoiceWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

/** Hold the Control key to dictate a request to EVA; release to submit it. */
export function CtrlVoiceAssistant() {
  const { settings, speak, stopSpeaking } = useEva();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState("Hold Ctrl and speak. Release Ctrl to send.");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const recognitionRef = useRef<RecognitionInstance | null>(null);
  const transcriptRef = useRef("");
  const activeRef = useRef(false);
  const cancelledRef = useRef(false);
  const submittedRef = useRef(false);

  const submitTranscript = useCallback(async (spoken: string) => {
    const prompt = spoken.trim();
    if (!prompt || submittedRef.current) return;
    submittedRef.current = true;
    setBusy(true);
    setStatus("EVA is working on your request…");
    setResponse("");
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          language: settings.preferences.preferredLanguage,
          responseStyle: settings.preferences.aiResponseStyle,
        }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "EVA could not process that request.");
      }
      const answer = await readTextStream(res, setResponse);
      setStatus("Completed");
      if (settings.voice.autoSpeakResponses && answer.trim()) await speak(answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("Request failed");
    } finally {
      setBusy(false);
    }
  }, [settings.preferences.preferredLanguage, settings.preferences.aiResponseStyle, settings.voice.autoSpeakResponses, speak]);

  const stopCapture = useCallback((shouldSubmit: boolean) => {
    if (!activeRef.current) return;
    activeRef.current = false;
    setListening(false);
    const rec = recognitionRef.current;
    if (rec) {
      rec.onend = () => {
        recognitionRef.current = null;
        const finalText = transcriptRef.current.trim();
        if (shouldSubmit && !cancelledRef.current && finalText) void submitTranscript(finalText);
        else if (shouldSubmit && !finalText) setStatus("I didn't catch that. Hold Ctrl and try again.");
      };
      try { rec.stop(); } catch { rec.onend?.(); }
    } else if (shouldSubmit && transcriptRef.current.trim()) {
      void submitTranscript(transcriptRef.current);
    }
  }, [submitTranscript]);

  const beginCapture = useCallback(() => {
    if (activeRef.current || busy) return;
    const w = window as VoiceWindow;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    setOpen(true);
    setTranscript("");
    setResponse("");
    setError("");
    setStatus("Listening… release Ctrl when you finish.");
    transcriptRef.current = "";
    cancelledRef.current = false;
    submittedRef.current = false;
    stopSpeaking();
    if (!Ctor) {
      setError("Live voice input is not supported in this browser. Try the latest Google Chrome or use EVA's regular voice controls.");
      setStatus("Microphone unavailable");
      return;
    }
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = settings.preferences.preferredLanguage || "en-IN";
    rec.onresult = (event) => {
      let combined = "";
      for (let i = 0; i < event.results.length; i++) combined += `${event.results[i][0]?.transcript || ""} `;
      transcriptRef.current = combined.trim();
      setTranscript(transcriptRef.current);
    };
    rec.onerror = (event) => {
      if (event.error !== "aborted" && event.error !== "no-speech") {
        setError(event.error === "not-allowed" ? "Please allow microphone access for EVA." : "Voice recognition was interrupted. Try again.");
      }
    };
    rec.onend = () => {
      recognitionRef.current = null;
      if (activeRef.current) {
        activeRef.current = false;
        setListening(false);
      }
    };
    recognitionRef.current = rec;
    activeRef.current = true;
    setListening(true);
    try { rec.start(); }
    catch {
      activeRef.current = false;
      setListening(false);
      setError("Could not start the microphone. Please try again.");
      setStatus("Microphone unavailable");
    }
  }, [busy, settings.preferences.preferredLanguage, stopSpeaking]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Control" && !event.repeat && !event.altKey && !event.metaKey && !event.shiftKey) {
        if (!activeRef.current && !busy) beginCapture();
        return;
      }
      // Do not hijack normal browser/app shortcuts such as Ctrl+C, Ctrl+V or Ctrl+L.
      if (event.ctrlKey && activeRef.current && event.key !== "Control") {
        cancelledRef.current = true;
        stopCapture(false);
        setOpen(false);
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === "Control" && activeRef.current) stopCapture(true);
    };
    const onBlur = () => {
      if (activeRef.current) stopCapture(true);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      recognitionRef.current?.abort();
    };
  }, [beginCapture, busy, stopCapture]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="eva-voice-title">
      <section className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#111111] p-5 text-white shadow-2xl sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">EVA · Hands-free assistant</p>
            <h2 id="eva-voice-title" className="mt-1 text-xl font-semibold">Voice command</h2>
          </div>
          <button type="button" onClick={() => { cancelledRef.current = true; stopCapture(false); setOpen(false); }} className="rounded-lg p-2 text-neutral-400 hover:bg-white/10 hover:text-white" aria-label="Close voice assistant"><X size={20}/></button>
        </div>
        <div className="my-6 flex flex-col items-center text-center">
          <div className={`grid h-20 w-20 place-items-center rounded-full border ${listening ? "border-white/50 bg-white/10" : "border-white/15 bg-white/5"}`}>
            {listening ? <AudioLines className="h-9 w-9 animate-pulse"/> : busy ? <AudioLines className="h-9 w-9"/> : error ? <MicOff className="h-9 w-9"/> : <Mic className="h-9 w-9"/>}
          </div>
          <p className="mt-4 text-sm text-neutral-300" aria-live="polite">{status}</p>
          <p className="mt-2 text-xs text-neutral-500">Hold the Ctrl key while speaking, then release it to submit.</p>
        </div>
        {transcript && <div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-xs text-neutral-500">HEARD</p><p className="mt-1 whitespace-pre-wrap text-sm">{transcript}</p></div>}
        {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
        {response && <div className="mt-4 max-h-56 overflow-y-auto rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-xs text-neutral-500">EVA</p><p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{response}</p></div>}
        {!listening && !busy && (response || error) && <button type="button" onClick={() => setOpen(false)} className="mt-5 w-full rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black">Done</button>}
      </section>
    </div>
  );
}

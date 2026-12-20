"use client";

import React, { useRef, useState } from "react";
import { Monitor, Square, Volume2 } from "lucide-react";
import { useEva } from "@/components/EvaProvider";
import { prepareImageForUpload, readTextStream } from "@/lib/client/image";

export default function ScreenUnderstandingPage() {
  const { settings, speak } = useEva();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [sharing, setSharing] = useState(false);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startShare = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError("Screen sharing is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      stream.getVideoTracks()[0].onended = () => stopShare();
      setSharing(true);
    } catch {
      setError("Screen sharing permission was cancelled or denied.");
    }
  };

  const stopShare = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setSharing(false);
  };

  const explainScreen = async () => {
    if (!videoRef.current || !sharing) return;
    setBusy(true);
    setError(null);
    setResult("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 1280;
      canvas.height = videoRef.current.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not capture screen frame.");
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.85)
      );
      if (!blob) throw new Error("Could not encode screen capture.");

      const fd = new FormData();
      fd.append("image", await prepareImageForUpload(new File([blob], "screen.jpg", { type: "image/jpeg" }), 1920));
      fd.append("mode", "screen");
      fd.append("question", question);
      fd.append("language", settings.preferences.preferredLanguage);

      const res = await fetch("/api/ai/vision", { method: "POST", body: fd });
      if (!res.ok || !res.body) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Could not explain the screen.");
      }

      const full = await readTextStream(res, setResult);
      if (settings.voice.autoSpeakResponses && full.trim()) await speak(full);
    } catch (err) {
      setError((err as Error)?.message || "Screen analysis failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Screen Understanding</h1>
        <p className="text-sm mt-1" style={{ color: "var(--eva-muted)" }}>
          Share a browser tab, window, or screen when your browser allows it, and EVA will explain visible text, forms, and controls.
        </p>
      </div>

      <section className="eva-card p-5 text-sm border" style={{ borderColor: "var(--eva-border)", color: "var(--eva-muted)" }}>
        <strong>Browser limitation notice:</strong> Due to browser security rules, EVA can only inspect content you explicitly choose to share using the browser prompt. It cannot automatically read other apps or your entire device screen.
      </section>

      <div className="flex flex-wrap gap-3">
        {!sharing ? (
          <button type="button" onClick={startShare} className="eva-btn-primary px-6 flex items-center gap-2">
            <Monitor className="w-5 h-5" />
            <span>Share Screen / Tab</span>
          </button>
        ) : (
          <button type="button" onClick={stopShare} className="eva-btn-secondary px-6 flex items-center gap-2">
            <Square className="w-4 h-4 fill-current" />
            <span>Stop Sharing</span>
          </button>
        )}
      </div>

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className={`w-full rounded-xl border ${sharing ? "block" : "hidden"}`}
        style={{ borderColor: "var(--eva-border)" }}
      />

      {sharing && (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Optional question — e.g. 'Where is the submit button?'"
            className="eva-input flex-1"
            aria-label="Question about screen"
          />
          <button type="button" onClick={explainScreen} disabled={busy} className="eva-btn-primary px-6">
            {busy ? "Reading..." : "Explain Screen"}
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="p-3 rounded-lg border text-sm" style={{ borderColor: "var(--eva-danger)", color: "var(--eva-danger)" }}>
          {error}
        </div>
      )}

      {result && (
        <section className="eva-card p-6 space-y-3" aria-live="polite">
          <p className="whitespace-pre-wrap leading-relaxed">{result}</p>
          <button type="button" onClick={() => speak(result)} className="eva-btn-secondary px-4 inline-flex items-center gap-2 text-sm">
            <Volume2 className="w-4 h-4" /> Read Aloud
          </button>
        </section>
      )}
    </div>
  );
}

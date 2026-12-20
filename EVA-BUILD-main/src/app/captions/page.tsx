"use client";

import React, { useState } from "react";
import { Copy, Download, Mic, MicOff, Save, Trash2 } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "@/lib/config/brand";
import { useEva } from "@/components/EvaProvider";
import { useSpeechRecognition } from "@/components/VoiceControl";

export default function CaptionsPage() {
  const { settings, updateSettings, authenticated } = useEva();
  const [lines, setLines] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const stt = useSpeechRecognition({
    language: settings.preferences.preferredLanguage,
    continuous: true,
    onFinalTranscript: (text) => {
      setLines((prev) => [...prev, text]);
    },
  });

  const fullText = lines.join("\n");
  const contrastStyle =
    settings.accessibility.captionContrast === "yellow"
      ? { backgroundColor: "#000000", color: "#ffeb3b" }
      : settings.accessibility.captionContrast === "high"
      ? { backgroundColor: "#000000", color: "#ffffff" }
      : { backgroundColor: "var(--eva-surface-elevated)", color: "var(--eva-fg)" };

  const handleCopy = async () => {
    if (!fullText) return;
    await navigator.clipboard.writeText(fullText);
    setStatusMsg("Captions copied to clipboard.");
  };

  const handleDownload = () => {
    if (!fullText) return;
    const blob = new Blob([fullText], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `eva-captions-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
  };

  const handleSave = async () => {
    if (!authenticated) {
      setStatusMsg("Sign in to save caption history to your account.");
      return;
    }
    if (!settings.preferences.consentSaveTranscripts) {
      setStatusMsg("Please enable 'Allow saving caption & speech-to-text transcripts' in Settings first.");
      return;
    }
    const res = await fetch("/api/user/transcripts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceType: "captions",
        language: settings.preferences.preferredLanguage,
        title: `Live Captions (${new Date().toLocaleString()})`,
        content: fullText,
      }),
    });
    setStatusMsg(res.ok ? "Saved to your account." : "Could not save captions.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Generate Captions</h1>
          <p className="text-sm mt-1" style={{ color: "var(--eva-muted)" }}>
            Real-time large captions powered by browser speech recognition (Chrome / Android recommended).
          </p>
        </div>
        <div
          className="px-3 py-1.5 rounded-full text-sm font-semibold border"
          style={{
            borderColor: stt.listening ? "var(--eva-danger)" : "var(--eva-border)",
            color: stt.listening ? "var(--eva-danger)" : "var(--eva-muted)",
          }}
          role="status"
        >
          {stt.listening ? "● Microphone Active" : "Microphone Off"}
        </div>
      </div>

      {/* Controls */}
      <section className="eva-card p-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => (stt.listening ? stt.stop() : stt.start())}
          className="eva-btn-primary px-6 flex items-center gap-2"
          style={stt.listening ? { backgroundColor: "var(--eva-danger)", color: "#000" } : undefined}
        >
          {stt.listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          <span>{stt.listening ? "Stop Captions" : "Start Captions"}</span>
        </button>

        <select
          aria-label="Caption language"
          value={settings.preferences.preferredLanguage}
          onChange={(e) => updateSettings({ preferences: { preferredLanguage: e.target.value } })}
          className="eva-input"
        >
          {SUPPORTED_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>

        <select
          aria-label="Caption contrast"
          value={settings.accessibility.captionContrast}
          onChange={(e) =>
            updateSettings({
              accessibility: { captionContrast: e.target.value as "normal" | "high" | "yellow" },
            })
          }
          className="eva-input"
        >
          <option value="high">White on Black</option>
          <option value="yellow">Yellow on Black</option>
          <option value="normal">Match Theme</option>
        </select>

        <label className="flex items-center gap-2 text-sm">
          <span>Size: {settings.accessibility.captionFontSize}px</span>
          <input
            type="range"
            min="16"
            max="44"
            value={settings.accessibility.captionFontSize}
            onChange={(e) => updateSettings({ accessibility: { captionFontSize: Number(e.target.value) } })}
          />
        </label>
      </section>

      {stt.error && (
        <div role="alert" className="p-3 rounded-lg border text-sm" style={{ borderColor: "var(--eva-danger)", color: "var(--eva-danger)" }}>
          {stt.error}
        </div>
      )}

      {/* Live Caption Display */}
      <section
        className="rounded-2xl p-6 sm:p-8 min-h-[300px] border-2 flex flex-col justify-end space-y-3"
        style={{ ...contrastStyle, borderColor: "var(--eva-border)" }}
        aria-live="polite"
        aria-label="Live caption output"
      >
        {lines.length === 0 && !stt.interimText && (
          <p className="opacity-70 text-center" style={{ fontSize: `${settings.accessibility.captionFontSize}px` }}>
            Captions will appear here when you tap Start Captions.
          </p>
        )}
        {lines.slice(-12).map((line, i) => (
          <p key={i} style={{ fontSize: `${settings.accessibility.captionFontSize}px`, lineHeight: 1.4 }}>
            {line}
          </p>
        ))}
        {stt.interimText && (
          <p className="opacity-75 italic" style={{ fontSize: `${settings.accessibility.captionFontSize}px` }}>
            {stt.interimText}
          </p>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={handleCopy} disabled={!fullText} className="eva-btn-secondary px-4 flex items-center gap-2 disabled:opacity-50">
          <Copy className="w-4 h-4" /> Copy
        </button>
        <button type="button" onClick={handleDownload} disabled={!fullText} className="eva-btn-secondary px-4 flex items-center gap-2 disabled:opacity-50">
          <Download className="w-4 h-4" /> Export TXT
        </button>
        <button type="button" onClick={handleSave} disabled={!fullText} className="eva-btn-secondary px-4 flex items-center gap-2 disabled:opacity-50">
          <Save className="w-4 h-4" /> Save to Account
        </button>
        <button type="button" onClick={() => setLines([])} disabled={!fullText} className="eva-btn-secondary px-4 flex items-center gap-2 disabled:opacity-50">
          <Trash2 className="w-4 h-4" /> Clear
        </button>
      </div>

      {statusMsg && <p className="text-sm" aria-live="polite">{statusMsg}</p>}
    </div>
  );
}

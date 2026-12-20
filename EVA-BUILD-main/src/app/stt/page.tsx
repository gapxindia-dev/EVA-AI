"use client";

import React, { useState } from "react";
import { Copy, Download, Mic, MicOff, Search } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "@/lib/config/brand";
import { useEva } from "@/components/EvaProvider";
import { useSpeechRecognition } from "@/components/VoiceControl";

export default function SpeechToTextPage() {
  const { settings, updateSettings } = useEva();
  const [transcript, setTranscript] = useState("");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const stt = useSpeechRecognition({
    language: settings.preferences.preferredLanguage,
    continuous: true,
    onFinalTranscript: (text) => {
      setTranscript((prev) => (prev ? `${prev}\n${text}` : text));
    },
  });

  const matchCount =
    search.trim() && transcript
      ? (transcript.toLowerCase().match(new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")) || []).length
      : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Speech-to-Text</h1>
        <p className="text-sm mt-1" style={{ color: "var(--eva-muted)" }}>
          Dictate live speech to create editable, searchable transcripts. Works best in Chrome or Android.
        </p>
      </div>

      <section className="eva-card p-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => (stt.listening ? stt.stop() : stt.start())}
          className="eva-btn-primary px-6 flex items-center gap-2"
          style={stt.listening ? { backgroundColor: "var(--eva-danger)", color: "#000" } : undefined}
        >
          {stt.listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          <span>{stt.listening ? "Stop Recording" : "Start Dictation"}</span>
        </button>

        <select
          aria-label="Transcription language"
          value={settings.preferences.preferredLanguage}
          onChange={(e) => updateSettings({ preferences: { preferredLanguage: e.target.value } })}
          className="eva-input"
        >
          {SUPPORTED_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>
      </section>

      {stt.error && (
        <div role="alert" className="p-3 rounded-lg border text-sm" style={{ borderColor: "var(--eva-danger)", color: "var(--eva-danger)" }}>
          {stt.error}
        </div>
      )}

      {stt.interimText && (
        <p className="text-sm italic" style={{ color: "var(--eva-accent)" }}>
          Hearing: {stt.interimText}
        </p>
      )}

      <div className="flex items-center gap-2">
        <Search className="w-4 h-4" style={{ color: "var(--eva-muted)" }} aria-hidden="true" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search inside transcript..."
          className="eva-input flex-1"
          aria-label="Search transcript"
        />
        {search.trim() && (
          <span className="text-sm" style={{ color: "var(--eva-muted)" }}>
            {matchCount} match{matchCount === 1 ? "" : "es"}
          </span>
        )}
      </div>

      <label htmlFor="stt-textarea" className="sr-only">Editable transcript</label>
      <textarea
        id="stt-textarea"
        rows={12}
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        placeholder="Your editable transcript will appear here..."
        className="eva-input w-full text-base leading-relaxed"
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(transcript);
            setMsg("Copied to clipboard.");
          }}
          disabled={!transcript}
          className="eva-btn-secondary px-4 flex items-center gap-2 disabled:opacity-50"
        >
          <Copy className="w-4 h-4" /> Copy
        </button>
        <button
          type="button"
          onClick={() => {
            const blob = new Blob([transcript], { type: "text/plain;charset=utf-8" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "eva-transcript.txt";
            a.click();
          }}
          disabled={!transcript}
          className="eva-btn-secondary px-4 flex items-center gap-2 disabled:opacity-50"
        >
          <Download className="w-4 h-4" /> Download TXT
        </button>
      </div>

      {msg && <p className="text-sm" aria-live="polite">{msg}</p>}
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play, Square, Upload, Volume2 } from "lucide-react";
import { DEFAULT_ELEVENLABS_VOICES } from "@/lib/config/brand";
import { useEva } from "@/components/EvaProvider";

export default function ReadAloudPage() {
  const {
    settings,
    updateSettings,
    speak,
    stopSpeaking,
    togglePauseSpeaking,
    isSpeaking,
    isPaused,
    ttsError,
    providers,
  } = useEva();
  const [text, setText] = useState("");
  const [voices, setVoices] = useState(DEFAULT_ELEVENLABS_VOICES);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tts/voices")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.voices) && d.voices.length > 0) setVoices(d.voices);
      })
      .catch(() => {});
  }, []);

  const handleFile = async (file: File) => {
    setUploadError(null);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/files/parse", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setUploadError(data.error || "Could not read file.");
      return;
    }
    setText(data.text || "");
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Read Text Aloud</h1>
          <p className="text-sm mt-1" style={{ color: "var(--eva-muted)" }}>
            Powered by <strong>ElevenLabs</strong> natural voices. Paste text or upload a PDF, DOCX, or TXT file.
          </p>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full border" style={{ borderColor: "var(--eva-border)" }}>
          {providers.elevenLabs ? "ElevenLabs Connected" : "ELEVENLABS_API_KEY needed"}
        </span>
      </div>

      <section className="eva-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label htmlFor="tts-voice" className="text-sm font-medium block">ElevenLabs Voice</label>
          <select
            id="tts-voice"
            value={settings.voice.elevenlabsVoiceId}
            onChange={(e) => updateSettings({ voice: { elevenlabsVoiceId: e.target.value } })}
            className="eva-input w-full"
          >
            {voices.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="tts-speed" className="text-sm font-medium block">
            Speed: {settings.voice.speakingSpeed.toFixed(2)}×
          </label>
          <input
            id="tts-speed"
            type="range"
            min="0.7"
            max="1.2"
            step="0.05"
            value={settings.voice.speakingSpeed}
            onChange={(e) => updateSettings({ voice: { speakingSpeed: Number(e.target.value) } })}
            className="w-full mt-3"
          />
        </div>
      </section>

      <div className="space-y-2">
        <label htmlFor="tts-input" className="text-sm font-medium block">Text to read aloud</label>
        <textarea
          id="tts-input"
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste text here, or upload a PDF, DOCX, or TXT file below..."
          className="eva-input w-full text-base leading-relaxed"
        />
      </div>

      {(ttsError || uploadError) && (
        <div role="alert" className="p-3 rounded-lg border text-sm" style={{ borderColor: "var(--eva-danger)", color: "var(--eva-danger)" }}>
          {ttsError || uploadError}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => speak(text)}
          disabled={!text.trim()}
          className="eva-btn-primary px-6 flex items-center gap-2 disabled:opacity-50"
        >
          <Volume2 className="w-5 h-5" aria-hidden="true" />
          <span>Read Aloud</span>
        </button>

        {isSpeaking && (
          <>
            <button type="button" onClick={togglePauseSpeaking} className="eva-btn-secondary px-4 flex items-center gap-2">
              {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              <span>{isPaused ? "Resume" : "Pause"}</span>
            </button>
            <button type="button" onClick={stopSpeaking} className="eva-btn-secondary px-4 flex items-center gap-2">
              <Square className="w-4 h-4 fill-current" />
              <span>Stop</span>
            </button>
          </>
        )}

        <label className="eva-btn-secondary px-4 inline-flex items-center gap-2 cursor-pointer">
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>Upload PDF/DOCX/TXT</span>
          <input
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </label>
      </div>
    </div>
  );
}

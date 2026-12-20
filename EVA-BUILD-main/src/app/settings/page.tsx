"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DEFAULT_ELEVENLABS_VOICES, SUPPORTED_LANGUAGES } from "@/lib/config/brand";
import { useEva } from "@/components/EvaProvider";

export default function SettingsPage() {
  const { settings, updateSettings, authenticated, syncStatus, syncMessage, providers, speak } = useEva();
  const [voices, setVoices] = useState(DEFAULT_ELEVENLABS_VOICES);

  useEffect(() => {
    fetch("/api/tts/voices")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.voices) && d.voices.length > 0) setVoices(d.voices);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--eva-muted)" }}>
            {authenticated
              ? "Changes are saved to your account and synced across your devices."
              : "Changes are saved locally in this browser."}
          </p>
        </div>
        {!authenticated && (
          <Link href="/login" className="eva-btn-primary px-4 inline-flex items-center">
            Sign in to sync
          </Link>
        )}
      </div>

      {syncMessage && (
        <div
          role="status"
          className="p-3 rounded-lg border text-sm"
          style={{
            borderColor: syncStatus === "error" ? "var(--eva-danger)" : "var(--eva-accent)",
          }}
        >
          {syncMessage}
        </div>
      )}

      {/* Language & AI */}
      <section className="eva-card p-6 space-y-4">
        <h2 className="text-xl font-bold">Language &amp; Assistant</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pref-lang" className="text-sm font-medium block">Preferred language</label>
            <select
              id="pref-lang"
              value={settings.preferences.preferredLanguage}
              onChange={(e) => updateSettings({ preferences: { preferredLanguage: e.target.value } })}
              className="eva-input w-full"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} — {l.nativeLabel}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="pref-style" className="text-sm font-medium block">AI response style</label>
            <select
              id="pref-style"
              value={settings.preferences.aiResponseStyle}
              onChange={(e) =>
                updateSettings({
                  preferences: {
                    aiResponseStyle: e.target.value as "concise" | "detailed" | "simple",
                  },
                })
              }
              className="eva-input w-full"
            >
              <option value="concise">Concise (fastest to hear)</option>
              <option value="simple">Very simple language</option>
              <option value="detailed">Detailed explanations</option>
            </select>
          </div>
        </div>
      </section>

      {/* ElevenLabs Voice */}
      <section className="eva-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-xl font-bold">ElevenLabs Voice</h2>
          <span className="text-xs px-2 py-1 rounded border" style={{ borderColor: "var(--eva-border)" }}>
            {providers.elevenLabs ? "Connected" : "API key needed"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="voice-id" className="text-sm font-medium block">Voice</label>
            <select
              id="voice-id"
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
            <label htmlFor="voice-speed" className="text-sm font-medium block">
              Speaking speed: {settings.voice.speakingSpeed.toFixed(2)}×
            </label>
            <input
              id="voice-speed"
              type="range"
              min="0.7"
              max="1.2"
              step="0.05"
              value={settings.voice.speakingSpeed}
              onChange={(e) => updateSettings({ voice: { speakingSpeed: Number(e.target.value) } })}
              className="w-full mt-3"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-3 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={settings.voice.autoSpeakResponses}
              onChange={(e) => updateSettings({ voice: { autoSpeakResponses: e.target.checked } })}
              className="w-5 h-5"
            />
            <span>Automatically read EVA responses aloud</span>
          </label>
          <button
            type="button"
            onClick={() => speak("Hello, I am EVA, your voice-first accessibility companion.")}
            className="eva-btn-secondary px-4 text-sm"
          >
            Test Voice
          </button>
        </div>
      </section>

      {/* Accessibility */}
      <section className="eva-card p-6 space-y-4">
        <h2 className="text-xl font-bold">Display &amp; Accessibility</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="a11y-theme" className="text-sm font-medium block">Theme</label>
            <select
              id="a11y-theme"
              value={settings.accessibility.theme}
              onChange={(e) =>
                updateSettings({
                  accessibility: { theme: e.target.value as "dark" | "light" | "system" },
                })
              }
              className="eva-input w-full"
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="system">Match device</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="a11y-font" className="text-sm font-medium block">
              Text size: {Math.round(settings.accessibility.fontScale * 100)}%
            </label>
            <input
              id="a11y-font"
              type="range"
              min="0.85"
              max="1.5"
              step="0.05"
              value={settings.accessibility.fontScale}
              onChange={(e) => updateSettings({ accessibility: { fontScale: Number(e.target.value) } })}
              className="w-full mt-3"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-6 pt-1">
          <label className="flex items-center gap-3 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={settings.accessibility.highContrast}
              onChange={(e) => updateSettings({ accessibility: { highContrast: e.target.checked } })}
              className="w-5 h-5"
            />
            <span>High contrast mode</span>
          </label>
          <label className="flex items-center gap-3 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={settings.accessibility.reduceMotion}
              onChange={(e) => updateSettings({ accessibility: { reduceMotion: e.target.checked } })}
              className="w-5 h-5"
            />
            <span>Reduce motion</span>
          </label>
        </div>
      </section>

      {/* Privacy & Consent */}
      <section className="eva-card p-6 space-y-3">
        <h2 className="text-xl font-bold">Privacy &amp; Storage Consent</h2>
        <p className="text-sm" style={{ color: "var(--eva-muted)" }}>
          EVA only saves personal content to your cloud account when you choose to turn it on.
        </p>
        <label className="flex items-center gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={settings.preferences.consentSaveConversations}
            onChange={(e) => updateSettings({ preferences: { consentSaveConversations: e.target.checked } })}
            className="w-5 h-5"
          />
          <span>Allow saving AI conversation history to my account</span>
        </label>
        <label className="flex items-center gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={settings.preferences.consentSaveTranscripts}
            onChange={(e) => updateSettings({ preferences: { consentSaveTranscripts: e.target.checked } })}
            className="w-5 h-5"
          />
          <span>Allow saving caption &amp; speech-to-text transcripts</span>
        </label>
        <label className="flex items-center gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={settings.preferences.consentSaveDocuments}
            onChange={(e) => updateSettings({ preferences: { consentSaveDocuments: e.target.checked } })}
            className="w-5 h-5"
          />
          <span>Allow saving extracted document text</span>
        </label>
      </section>
    </div>
  );
}

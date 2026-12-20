"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  type ProviderStatus,
  type SyncedUserSettings,
  type UserAccessibilitySettings,
  type UserPreferences,
  type UserProfile,
  type UserVoiceSettings,
} from "@/lib/types";

interface EvaContextValue {
  user: UserProfile | null;
  authenticated: boolean;
  loadingSession: boolean;
  settings: SyncedUserSettings;
  providers: ProviderStatus;
  syncStatus: "idle" | "saving" | "synced" | "error";
  syncMessage: string | null;
  refreshSession: () => Promise<void>;
  updateSettings: (patch: {
    preferences?: Partial<UserPreferences>;
    accessibility?: Partial<UserAccessibilitySettings>;
    voice?: Partial<UserVoiceSettings>;
  }) => Promise<void>;
  speak: (text: string) => Promise<void>;
  stopSpeaking: () => void;
  togglePauseSpeaking: () => void;
  isSpeaking: boolean;
  isPaused: boolean;
  ttsError: string | null;
  announcement: string;
  announce: (msg: string) => void;
}

const DEFAULT_PROVIDERS: ProviderStatus = {
  database: false,
  googleOAuth: false,
  elevenLabs: false,
  gemini: false,
};

const EvaContext = createContext<EvaContextValue | null>(null);
const CACHE_KEY = "eva_settings_cache_v1";

export function EvaProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [loadingSession, setLoadingSession] = useState(true);
  const [settings, setSettings] = useState<SyncedUserSettings>(DEFAULT_SETTINGS);
  const [providers, setProviders] = useState<ProviderStatus>(DEFAULT_PROVIDERS);
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "synced" | "error">("idle");
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const announce = useCallback((msg: string) => {
    setAnnouncement("");
    setTimeout(() => setAnnouncement(msg), 20);
  }, []);

  // Apply accessibility settings to <html>
  useEffect(() => {
    const a = settings.accessibility;
    const root = document.documentElement;
    const resolvedTheme =
      a.theme === "system"
        ? window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark"
        : a.theme;

    root.setAttribute("data-theme", resolvedTheme);
    root.setAttribute("data-contrast", a.highContrast ? "high" : "normal");
    root.setAttribute("data-reduce-motion", a.reduceMotion ? "true" : "false");
    root.style.setProperty("--eva-font-scale", String(a.fontScale));
  }, [settings.accessibility]);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setUser(data.user || null);
      if (data.providers) setProviders(data.providers);

      if (data.authenticated && data.settings) {
        setSettings(data.settings);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(data.settings));
        } catch {
          // ignore storage quota errors
        }
      } else {
        try {
          const cached = localStorage.getItem(CACHE_KEY);
          if (cached) {
            setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(cached) });
          }
        } catch {
          // ignore
        }
      }
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const updateSettings = useCallback(
    async (patch: {
      preferences?: Partial<UserPreferences>;
      accessibility?: Partial<UserAccessibilitySettings>;
      voice?: Partial<UserVoiceSettings>;
    }) => {
      const next: SyncedUserSettings = {
        preferences: { ...settings.preferences, ...patch.preferences },
        accessibility: { ...settings.accessibility, ...patch.accessibility },
        voice: { ...settings.voice, ...patch.voice },
      };
      setSettings(next);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }

      if (!authenticated) {
        setSyncStatus("idle");
        setSyncMessage("Saved locally. Sign in to sync across devices.");
        return;
      }

      setSyncStatus("saving");
      setSyncMessage(null);
      try {
        const res = await fetch("/api/user/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            preferences: patch.preferences
              ? { ...patch.preferences, expectedVersion: settings.preferences.version }
              : undefined,
            accessibility: patch.accessibility
              ? { ...patch.accessibility, expectedVersion: settings.accessibility.version }
              : undefined,
            voice: patch.voice
              ? { ...patch.voice, expectedVersion: settings.voice.version }
              : undefined,
          }),
        });
        const data = await res.json();
        if (data.settings) {
          setSettings(data.settings);
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(data.settings));
          } catch {
            // ignore
          }
        }
        if (res.status === 409) {
          setSyncStatus("synced");
          setSyncMessage("Settings refreshed with newer changes from another device.");
        } else if (!res.ok) {
          setSyncStatus("error");
          setSyncMessage(data.error || "Your settings could not be synchronized.");
        } else {
          setSyncStatus("synced");
          setSyncMessage("Synced to your account.");
        }
      } catch {
        setSyncStatus("error");
        setSyncMessage("Your settings could not be synchronized. Check your internet connection.");
      }
    },
    [authenticated, settings]
  );

  const stopSpeaking = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setIsSpeaking(false);
    setIsPaused(false);
  }, []);

  const togglePauseSpeaking = useCallback(() => {
    if (!audioRef.current) return;
    if (audioRef.current.paused) {
      audioRef.current.play().catch(() => {});
      setIsPaused(false);
    } else {
      audioRef.current.pause();
      setIsPaused(true);
    }
  }, []);

  const speak = useCallback(
    async (text: string) => {
      // Remove markdown symbols so they aren't read out loud.
      const cleaned = text.replace(/[*_#`~>]+/g, " ").replace(/[ \t]{2,}/g, " ").trim();
      if (!cleaned) return;
      stopSpeaking();
      setTtsError(null);
      setIsSpeaking(true);
      setIsPaused(false);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: cleaned.slice(0, 4000),
            voiceId: settings.voice.elevenlabsVoiceId,
            speed: settings.voice.speakingSpeed,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "ElevenLabs is temporarily unavailable.");
        }

        const blob = await res.blob();
        if (controller.signal.aborted) return;
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        const audio = new Audio(url);
        audioRef.current = audio;

        audio.onended = () => {
          stopSpeaking();
        };
        audio.onerror = () => {
          setTtsError("Could not play the generated audio.");
          stopSpeaking();
        };

        await audio.play();
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setTtsError((err as Error)?.message || "ElevenLabs is temporarily unavailable.");
        setIsSpeaking(false);
      }
    },
    [settings.voice.elevenlabsVoiceId, settings.voice.speakingSpeed, stopSpeaking]
  );

  return (
    <EvaContext.Provider
      value={{
        user,
        authenticated,
        loadingSession,
        settings,
        providers,
        syncStatus,
        syncMessage,
        refreshSession,
        updateSettings,
        speak,
        stopSpeaking,
        togglePauseSpeaking,
        isSpeaking,
        isPaused,
        ttsError,
        announcement,
        announce,
      }}
    >
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </EvaContext.Provider>
  );
}

export function useEva() {
  const ctx = useContext(EvaContext);
  if (!ctx) throw new Error("useEva must be used inside EvaProvider");
  return ctx;
}

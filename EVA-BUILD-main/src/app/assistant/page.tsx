"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Mic, MicOff, Send, Square, Trash2, Volume2 } from "lucide-react";
import { useEva } from "@/components/EvaProvider";
import { useSpeechRecognition } from "@/components/VoiceControl";
import { readTextStream } from "@/lib/client/image";

interface Message {
  role: "user" | "model";
  text: string;
}

export default function AssistantPage() {
  const { settings, speak, stopSpeaking, isSpeaking, ttsError } = useEva();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestedRoute, setSuggestedRoute] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = async (text: string) => {
    const prompt = text.trim();
    if (!prompt) return;

    abortRef.current?.abort();
    stopSpeaking();
    const controller = new AbortController();
    abortRef.current = controller;

    const history = messages.slice(-10);
    setMessages((prev) => [...prev, { role: "user", text: prompt }, { role: "model", text: "" }]);
    setInput("");
    setError(null);
    setSuggestedRoute(null);
    setBusy(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          history,
          language: settings.preferences.preferredLanguage,
          responseStyle: settings.preferences.aiResponseStyle,
        }),
        signal: controller.signal,
      });

      const hint = res.headers.get("X-EVA-Suggested-Route");
      if (hint) setSuggestedRoute(hint);

      if (!res.ok || !res.body) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Could not get a response from EVA.");
      }

      const full = await readTextStream(res, (text) =>
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: "model", text };
          return copy;
        })
      );

      if (settings.voice.autoSpeakResponses && full.trim()) {
        await speak(full);
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setError((err as Error)?.message || "Request failed.");
        setMessages((prev) => prev.slice(0, -2)); // drop the failed exchange so history stays valid
      }
    } finally {
      setBusy(false);
    }
  };

  const stt = useSpeechRecognition({
    language: settings.preferences.preferredLanguage,
    onFinalTranscript: (t) => sendMessage(t),
  });

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Unified AI Assistant</h1>
          <p className="text-sm" style={{ color: "var(--eva-muted)" }}>
            Speak or type naturally — ask questions in English, Hindi, or supported Indian languages.
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              stopSpeaking();
              setMessages([]);
            }}
            className="eva-btn-secondary px-4 flex items-center gap-2 text-sm"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <section
        className="eva-card p-4 sm:p-6 min-h-[340px] max-h-[60vh] overflow-y-auto space-y-4"
        aria-label="Conversation"
        aria-live="polite"
      >
        {messages.length === 0 && (
          <div className="text-center py-12 space-y-2" style={{ color: "var(--eva-muted)" }}>
            <p className="text-lg font-medium" style={{ color: "var(--eva-fg)" }}>
              How can I help you today?
            </p>
            <p className="text-sm">
              Try: &ldquo;Read this medicine label&rdquo;, &ldquo;Generate captions&rdquo;, or &ldquo;Explain this document&rdquo;.
            </p>
          </div>
        )}

        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-4 rounded-xl max-w-[90%] ${
              m.role === "user" ? "ml-auto" : "mr-auto"
            }`}
            style={{
              backgroundColor:
                m.role === "user" ? "var(--eva-accent)" : "var(--eva-surface-elevated)",
              color: m.role === "user" ? "var(--eva-accent-fg)" : "var(--eva-fg)",
            }}
          >
            <p className="text-xs font-semibold opacity-80 mb-1">
              {m.role === "user" ? "You" : "EVA"}
            </p>
            <p className="whitespace-pre-wrap leading-relaxed">{m.text || (busy ? "Thinking..." : "")}</p>
            {m.role === "model" && m.text && (
              <button
                type="button"
                onClick={() => (isSpeaking ? stopSpeaking() : speak(m.text))}
                className="mt-2 text-xs underline inline-flex items-center gap-1"
              >
                {isSpeaking ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3 h-3" />}
                <span>{isSpeaking ? "Stop" : "Read aloud"}</span>
              </button>
            )}
          </div>
        ))}
      </section>

      {suggestedRoute && (
        <div className="eva-card p-3 flex items-center justify-between gap-3 text-sm">
          <span>EVA recommends opening the dedicated tool for this task.</span>
          <Link href={suggestedRoute} className="eva-btn-primary px-4 py-2 text-sm">
            Open Tool
          </Link>
        </div>
      )}

      {(error || stt.error || ttsError) && (
        <div role="alert" className="p-3 rounded-lg border text-sm" style={{ borderColor: "var(--eva-danger)", color: "var(--eva-danger)" }}>
          {error || stt.error || ttsError}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex gap-2 items-center"
      >
        <button
          type="button"
          onClick={() => (stt.listening ? stt.stop() : stt.start())}
          className="eva-btn-secondary px-4 flex items-center justify-center shrink-0"
          style={stt.listening ? { backgroundColor: "var(--eva-danger)", color: "#000" } : undefined}
          aria-label={stt.listening ? "Stop voice input" : "Start voice input"}
        >
          {stt.listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <label htmlFor="assistant-input" className="sr-only">Message EVA</label>
        <input
          id="assistant-input"
          value={stt.interimText || input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          className="eva-input flex-1"
        />

        {busy ? (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="eva-btn-secondary px-4 flex items-center gap-1"
          >
            <Square className="w-4 h-4 fill-current" />
            <span>Stop</span>
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="eva-btn-primary px-5 flex items-center gap-2 disabled:opacity-50"
          >
            <Send className="w-5 h-5" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        )}
      </form>
    </div>
  );
}

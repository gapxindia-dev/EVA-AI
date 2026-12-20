"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Camera, Copy, Download, Volume2 } from "lucide-react";
import { useEva } from "@/components/EvaProvider";
import { prepareImageForUpload, readTextStream } from "@/lib/client/image";

type Mode = "describe" | "ocr" | "surroundings";

const MODES: Array<{ id: Mode; label: string; action: string; title: string }> = [
  { id: "describe", label: "Describe Image", action: "Describe Image", title: "AI Image Description" },
  { id: "ocr", label: "Extract Text (OCR)", action: "Extract Text", title: "OCR & Text Recognition" },
  { id: "surroundings", label: "My Surroundings", action: "Describe Surroundings", title: "Surroundings Description" },
];

function DescribeContent() {
  const params = useSearchParams();
  const requested = params.get("mode");
  const initialMode: Mode = requested === "ocr" || requested === "surroundings" ? requested : "describe";

  const { settings, speak, stopSpeaking, isSpeaking } = useEva();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFileChange = (selected: File | null) => {
    setFile(selected);
    setResult("");
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(selected ? URL.createObjectURL(selected) : null);
  };

  const analyze = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult("");

    try {
      const upload = await prepareImageForUpload(file);
      const fd = new FormData();
      fd.append("image", upload);
      fd.append("mode", mode);
      fd.append("question", question);
      fd.append("language", settings.preferences.preferredLanguage);

      const res = await fetch("/api/ai/vision", { method: "POST", body: fd });
      if (!res.ok || !res.body) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "I could not read this image clearly.");
      }

      const full = await readTextStream(res, setResult);
      if (settings.voice.autoSpeakResponses && full.trim()) {
        await speak(full);
      }
    } catch (err) {
      setError((err as Error)?.message || "Image analysis failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          {MODES.find((m) => m.id === mode)?.title}
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--eva-muted)" }}>
          Take a photo or upload an image to describe it, extract printed text (medicine labels, bills, signs), or hear what is around you.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            aria-pressed={mode === m.id}
            className={mode === m.id ? "eva-btn-primary px-5" : "eva-btn-secondary px-5"}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === "surroundings" && (
        <section
          className="eva-card p-4 text-sm border"
          style={{ borderColor: "var(--eva-warn)", color: "var(--eva-warn)" }}
        >
          <strong>Safety notice:</strong> Camera-based AI descriptions cannot guarantee obstacle detection or that a path is safe. Never use EVA as a replacement for a cane, guide dog, or human assistance.
        </section>
      )}

      <section className="eva-card p-6 space-y-4">
        <label className="eva-btn-secondary px-5 inline-flex items-center gap-2 cursor-pointer">
          <Camera className="w-5 h-5" aria-hidden="true" />
          <span>Capture or Upload Image</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => onFileChange(e.target.files?.[0] || null)}
          />
        </label>

        {previewUrl && (
          <img
            src={previewUrl}
            alt="Selected image preview"
            className="max-h-72 rounded-xl border object-contain"
            style={{ borderColor: "var(--eva-border)" }}
          />
        )}

        <div className="space-y-1">
          <label htmlFor="img-question" className="text-sm font-medium block">
            Optional question
          </label>
          <input
            id="img-question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. What is the expiry date on this label?"
            className="eva-input w-full"
          />
        </div>

        <button
          type="button"
          onClick={analyze}
          disabled={!file || busy}
          className="eva-btn-primary px-6 disabled:opacity-50"
        >
          {busy ? "Analyzing..." : MODES.find((m) => m.id === mode)?.action}
        </button>
      </section>

      {error && (
        <div role="alert" className="p-3 rounded-lg border text-sm" style={{ borderColor: "var(--eva-danger)", color: "var(--eva-danger)" }}>
          {error}
        </div>
      )}

      {result && (
        <section className="eva-card p-6 space-y-4" aria-live="polite">
          <p className="whitespace-pre-wrap leading-relaxed text-base">{result}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => (isSpeaking ? stopSpeaking() : speak(result))} className="eva-btn-secondary px-4 flex items-center gap-2 text-sm">
              <Volume2 className="w-4 h-4" />
              <span>{isSpeaking ? "Stop" : "Read Aloud"}</span>
            </button>
            <button type="button" onClick={() => navigator.clipboard.writeText(result)} className="eva-btn-secondary px-4 flex items-center gap-2 text-sm">
              <Copy className="w-4 h-4" /> Copy
            </button>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([result], { type: "text/plain;charset=utf-8" });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(blob);
                a.download = "eva-extracted-text.txt";
                a.click();
              }}
              className="eva-btn-secondary px-4 flex items-center gap-2 text-sm"
            >
              <Download className="w-4 h-4" /> Download TXT
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export default function DescribePage() {
  return (
    <Suspense fallback={<p className="py-8">Loading image assistant...</p>}>
      <DescribeContent />
    </Suspense>
  );
}

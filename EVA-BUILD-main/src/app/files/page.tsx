"use client";

import React, { useState } from "react";
import { Download, Search, Upload, Volume2 } from "lucide-react";
import { useEva } from "@/components/EvaProvider";
import { readTextStream } from "@/lib/client/image";

export default function FilesPage() {
  const { settings, speak, stopSpeaking, isSpeaking } = useEva();
  const [filename, setFilename] = useState("");
  const [extracted, setExtracted] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (file: File) => {
    setBusy(true);
    setError(null);
    setAnswer("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/files/parse", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "This document format is not supported.");
      setFilename(data.filename);
      setExtracted(data.text || "");
    } catch (err) {
      setError((err as Error)?.message || "Could not read document.");
    } finally {
      setBusy(false);
    }
  };

  const askAboutDoc = async (taskPrompt: string) => {
    if (!extracted.trim()) return;
    setBusy(true);
    setError(null);
    setAnswer("");
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `${taskPrompt}\n\nDocument (${filename}):\n${extracted.slice(0, 6500)}`,
          language: settings.preferences.preferredLanguage,
          responseStyle: settings.preferences.aiResponseStyle,
        }),
      });
      if (!res.ok || !res.body) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Could not analyze document.");
      }
      await readTextStream(res, setAnswer);
    } catch (err) {
      setError((err as Error)?.message || "Document analysis failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Intelligent Document Reader</h1>
        <p className="text-sm mt-1" style={{ color: "var(--eva-muted)" }}>
          Upload PDF, DOCX, or TXT files (up to 4 MB) to extract text, summarize, ask questions, and listen aloud.
        </p>
      </div>

      <section className="eva-card p-6 flex flex-wrap items-center gap-3">
        <label className="eva-btn-primary px-5 inline-flex items-center gap-2 cursor-pointer">
          <Upload className="w-5 h-5" />
          <span>{busy ? "Processing..." : "Upload Document"}</span>
          <input
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
            }}
          />
        </label>
        {filename && <span className="text-sm font-medium">{filename}</span>}
      </section>

      {error && (
        <div role="alert" className="p-3 rounded-lg border text-sm" style={{ borderColor: "var(--eva-danger)", color: "var(--eva-danger)" }}>
          {error}
        </div>
      )}

      {extracted && (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => askAboutDoc("Summarize this document clearly in simple bullet points.")} disabled={busy} className="eva-btn-primary px-4 text-sm">
              Summarize
            </button>
            <button type="button" onClick={() => (isSpeaking ? stopSpeaking() : speak(extracted.slice(0, 3500)))} className="eva-btn-secondary px-4 flex items-center gap-2 text-sm">
              <Volume2 className="w-4 h-4" />
              <span>{isSpeaking ? "Stop Audio" : "Read Aloud"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([extracted], { type: "text/plain;charset=utf-8" });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(blob);
                a.download = `${filename || "document"}.txt`;
                a.click();
              }}
              className="eva-btn-secondary px-4 flex items-center gap-2 text-sm"
            >
              <Download className="w-4 h-4" /> Export TXT
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAboutDoc(question);
            }}
            className="flex gap-2"
          >
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question about this document..."
              className="eva-input flex-1"
              aria-label="Question about document"
            />
            <button type="submit" disabled={!question.trim() || busy} className="eva-btn-primary px-5">
              Ask
            </button>
          </form>

          {answer && (
            <section className="eva-card p-5 space-y-3" aria-live="polite">
              <h2 className="font-bold">EVA Explanation</h2>
              <p className="whitespace-pre-wrap leading-relaxed">{answer}</p>
              <button type="button" onClick={() => speak(answer)} className="eva-btn-secondary px-4 text-sm inline-flex items-center gap-2">
                <Volume2 className="w-4 h-4" /> Read Explanation
              </button>
            </section>
          )}

          <section className="space-y-2">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4" style={{ color: "var(--eva-muted)" }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search document text..."
                className="eva-input flex-1"
                aria-label="Search extracted text"
              />
            </div>
            <pre className="eva-card p-5 text-sm whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
              {search.trim()
                ? extracted
                    .split("\n")
                    .filter((l) => l.toLowerCase().includes(search.toLowerCase()))
                    .join("\n") || "No matching lines found."
                : extracted}
            </pre>
          </section>
        </>
      )}
    </div>
  );
}

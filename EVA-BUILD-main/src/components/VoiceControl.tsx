"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechCtor = new () => SpeechRecognitionInstance;

export function useSpeechRecognition(params: {
  language: string;
  continuous?: boolean;
  onFinalTranscript?: (text: string) => void;
}) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const onFinalRef = useRef(params.onFinalTranscript);
  onFinalRef.current = params.onFinalTranscript;

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    setSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => {
      recRef.current?.abort();
    };
  }, []);

  const start = useCallback(() => {
    const w = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setSupported(false);
      setError("Live voice recognition is not supported in this browser. Please use Chrome or Android Chrome, or type your request.");
      return;
    }

    setError(null);
    setInterimText("");
    const rec = new Ctor();
    rec.continuous = Boolean(params.continuous);
    rec.interimResults = true;
    rec.lang = params.language || "en-IN";

    rec.onresult = (event) => {
      let interim = "";
      let finalStr = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0]?.transcript || "";
        if (res.isFinal) finalStr += txt;
        else interim += txt;
      }
      setInterimText(interim);
      if (finalStr.trim() && onFinalRef.current) {
        onFinalRef.current(finalStr.trim());
      }
    };

    rec.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setError("Please allow microphone access in your browser settings.");
      } else if (event.error === "no-speech") {
        setError("I did not hear anything. Please tap the microphone and try again.");
      } else if (event.error !== "aborted") {
        setError("Speech recognition is temporarily unavailable.");
      }
      setListening(false);
    };

    rec.onend = () => {
      setListening(false);
      setInterimText("");
    };

    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("Could not start microphone. Please try again.");
      setListening(false);
    }
  }, [params.continuous, params.language]);

  const stop = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  return { supported, listening, interimText, error, start, stop, setError };
}

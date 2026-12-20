import { getServerEnv } from "@/lib/config/env";
import { EvaError } from "@/lib/security/errors";
import type { EvaRoutePath } from "@/lib/types";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 3;

export const EVA_SYSTEM_PROMPT = `You are EVA (Ear & Visual Assistance), a calm, fast, practical AI accessibility companion built by GAPX.INDIA (Anubhav Goswami & Hari) with Indian users in mind.

Core rules:
- Be concise, warm, clear, and easy to hear when read aloud (avoid markdown clutter, tables, or long symbols unless requested).
- Understand Indian English, Hindi, Hinglish, and supported Indian languages naturally; reply in the user's preferred language when asked.
- For medicine labels, bills, signs, or notices: state key facts clearly and advise confirming critical medical dosages or financial amounts with a pharmacist, doctor, or trusted person if unclear.
- For camera, surroundings, or navigation questions: NEVER guarantee a path is safe, NEVER guarantee obstacle detection, and NEVER replace a cane, guide dog, or human assistance. Communicate uncertainty honestly.
- Never invent information you cannot see or verify.
- Never mention or include Sign Language or Indian Sign Language.`;

/** Suggests a dedicated tool page for the user's request (returns a real URL path). */
export function detectSuggestedRoute(query: string): EvaRoutePath | null {
  const q = query.toLowerCase();
  if (/(caption|subtitle|live caption)/.test(q)) return "/captions";
  if (/(speech to text|transcribe|convert what i am saying|dictat)/.test(q)) return "/stt";
  if (/(read aloud|speak this|read this paragraph)/.test(q)) return "/tts";
  if (/(screen|displayed on my screen|this website)/.test(q)) return "/screen";
  if (/(navigate|route|directions|bus stop|railway|nearby)/.test(q)) return "/navigation";
  if (/(around me|in front of me|surroundings|obstacle)/.test(q)) return "/describe?mode=surroundings";
  if (/(medicine label|extract text|ocr|bill|written on)/.test(q)) return "/describe?mode=ocr";
  if (/(picture|photo|image|what is this)/.test(q)) return "/describe";
  if (/(pdf|docx|document|paper|file|summarize)/.test(q)) return "/files";
  return null;
}

type Role = "user" | "model";
interface Turn {
  role: Role;
  text: string;
}

/**
 * Gemini needs the conversation to start with a user turn and to alternate.
 * Drop leading model turns, merge consecutive same-role turns, skip empty ones.
 */
function normalizeHistory(history: Turn[] = []): Turn[] {
  const out: Turn[] = [];
  for (const turn of history) {
    const text = turn.text.trim();
    if (!text) continue;
    const last = out[out.length - 1];
    if (last && last.role === turn.role) {
      last.text += `\n${text}`;
    } else {
      out.push({ role: turn.role, text });
    }
  }
  while (out.length && out[0].role !== "user") out.shift();
  // The new prompt is a user turn, so history must end on a model turn.
  while (out.length && out[out.length - 1].role === "user") out.pop();
  return out;
}

interface GeminiErrorBody {
  error?: { code?: number; message?: string; status?: string };
}

async function toGeminiError(res: Response): Promise<EvaError> {
  let detail = "";
  try {
    const body = (await res.json()) as GeminiErrorBody;
    detail = body.error?.message || body.error?.status || "";
  } catch {
    // body was not JSON
  }
  // Full detail goes to server logs only; the key is never part of it.
  console.error(`[EVA Gemini] HTTP ${res.status}: ${detail || "no error body"}`);

  const lower = detail.toLowerCase();
  if (res.status === 429) {
    return new EvaError(
      "The AI is busy or the usage quota is used up. Please try again in a minute.",
      429,
      "GEMINI_QUOTA"
    );
  }
  if (res.status === 400 && (lower.includes("api key") || lower.includes("api_key"))) {
    return new EvaError(
      "The AI service key is invalid. The site owner needs to check GEMINI_API_KEY.",
      503,
      "GEMINI_BAD_KEY"
    );
  }
  if (res.status === 401 || res.status === 403) {
    return new EvaError(
      "The AI service rejected the request. The site owner needs to check GEMINI_API_KEY and its API access.",
      503,
      "GEMINI_FORBIDDEN"
    );
  }
  if (res.status === 404) {
    return new EvaError(
      "The configured AI model was not found. The site owner needs to check GEMINI_MODEL.",
      503,
      "GEMINI_BAD_MODEL"
    );
  }
  if (res.status === 400) {
    return new EvaError(
      "The AI could not process this request. Try a shorter message or a smaller image.",
      400,
      "GEMINI_BAD_REQUEST"
    );
  }
  return new EvaError(
    "The AI service is temporarily unavailable. Please try again.",
    502,
    "GEMINI_ERROR"
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url: string, init: RequestInit, signal?: AbortSignal): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal });
      if (res.ok && res.body) return res;
      if (!RETRYABLE_STATUS.has(res.status) || attempt === MAX_ATTEMPTS) {
        throw await toGeminiError(res);
      }
      // Free-tier 429s are usually per-minute; a short wait often clears them.
      await res.body?.cancel().catch(() => {});
      await sleep(600 * attempt);
    } catch (err) {
      if (err instanceof EvaError) throw err;
      if ((err as Error)?.name === "AbortError") throw err;
      lastError = err;
      console.error("[EVA Gemini] network error:", err instanceof Error ? err.message : err);
      if (attempt === MAX_ATTEMPTS) break;
      await sleep(600 * attempt);
    }
  }
  throw new EvaError(
    "Could not reach the AI service. Please check your connection and try again.",
    502,
    lastError ? "GEMINI_NETWORK" : "GEMINI_ERROR"
  );
}

interface GeminiChunk {
  promptFeedback?: { blockReason?: string };
  candidates?: Array<{
    finishReason?: string;
    content?: { parts?: Array<{ text?: string; thought?: boolean }> };
  }>;
}

export async function generateGeminiStream(params: {
  prompt: string;
  history?: Turn[];
  imageBase64?: string;
  imageMimeType?: string;
  systemPrompt?: string;
  language?: string;
  responseStyle?: "concise" | "detailed" | "simple";
  maxOutputTokens?: number;
  signal?: AbortSignal;
}): Promise<ReadableStream<Uint8Array>> {
  const env = getServerEnv();
  if (!env.geminiApiKey) {
    throw new EvaError(
      "AI service is not configured yet. Please set GEMINI_API_KEY on the server.",
      503,
      "GEMINI_NOT_CONFIGURED"
    );
  }

  const styleHint =
    params.responseStyle === "simple"
      ? "Use very simple everyday words and short sentences."
      : params.responseStyle === "detailed"
      ? "Provide thorough yet clearly structured explanations."
      : "Keep responses concise (2–4 short sentences unless asked for more).";
  const langHint = params.language ? `Preferred language locale: ${params.language}.` : "";

  const contents: Array<{ role: Role; parts: Array<Record<string, unknown>> }> = normalizeHistory(
    params.history
  ).map((h) => ({ role: h.role, parts: [{ text: h.text }] }));

  const userParts: Array<Record<string, unknown>> = [];
  // Gemini works best when the image comes before the text instruction.
  if (params.imageBase64 && params.imageMimeType) {
    userParts.push({ inlineData: { mimeType: params.imageMimeType, data: params.imageBase64 } });
  }
  userParts.push({ text: params.prompt });
  contents.push({ role: "user", parts: userParts });

  const generationConfig: Record<string, unknown> = {
    temperature: 0.4,
    maxOutputTokens: params.maxOutputTokens ?? 2048,
  };
  // Gemini 2.5 Flash "thinks" by default and thinking tokens eat the output budget,
  // which produced empty or cut-off answers. Spoken accessibility replies don't need it.
  if (/gemini-2\.5-flash/.test(env.geminiModel)) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  const url = `${GEMINI_BASE}/${encodeURIComponent(env.geminiModel)}:streamGenerateContent?alt=sse`;
  const upstream = await fetchWithRetry(
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": env.geminiApiKey, // header, so the key never appears in URLs or logs
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            { text: `${params.systemPrompt || EVA_SYSTEM_PROMPT}\n${styleHint}\n${langHint}`.trim() },
          ],
        },
        contents,
        generationConfig,
      }),
    },
    params.signal
  );

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = upstream.body!.getReader();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      let emitted = false;
      let blockedReason = "";
      let truncated = false;

      const handleLine = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) return;
        const jsonStr = trimmed.slice(5).trim();
        if (!jsonStr || jsonStr === "[DONE]") return;
        try {
          const chunk = JSON.parse(jsonStr) as GeminiChunk;
          if (chunk.promptFeedback?.blockReason) blockedReason = chunk.promptFeedback.blockReason;
          const cand = chunk.candidates?.[0];
          if (cand?.finishReason === "SAFETY" || cand?.finishReason === "RECITATION") {
            blockedReason = cand.finishReason;
          }
          if (cand?.finishReason === "MAX_TOKENS") truncated = true;
          const text = (cand?.content?.parts ?? [])
            .filter((p) => !p.thought)
            .map((p) => p.text ?? "")
            .join("");
          if (text) {
            emitted = true;
            controller.enqueue(encoder.encode(text));
          }
        } catch {
          // ignore malformed SSE chunk
        }
      };

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          lines.forEach(handleLine);
        }
        if (buffer) handleLine(buffer);

        if (!emitted) {
          controller.enqueue(
            encoder.encode(
              blockedReason
                ? "I can't help with that one. Please try rephrasing or use a different image."
                : "I couldn't produce an answer this time. Please try again."
            )
          );
        } else if (truncated) {
          controller.enqueue(encoder.encode(" …(answer was cut short; ask me to continue)"));
        }
        controller.close();
      } catch (err) {
        if ((err as Error)?.name === "AbortError") {
          controller.close();
        } else {
          console.error("[EVA Gemini] stream error:", err instanceof Error ? err.message : err);
          controller.error(err);
        }
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });
}

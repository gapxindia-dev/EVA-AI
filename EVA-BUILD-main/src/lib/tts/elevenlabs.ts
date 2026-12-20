import { getServerEnv } from "@/lib/config/env";
import { DEFAULT_ELEVENLABS_VOICES } from "@/lib/config/brand";
import { EvaError } from "@/lib/security/errors";

const ELEVENLABS_BASE = "https://api.elevenlabs.io/v1";

export async function synthesizeSpeechStream(params: {
  text: string;
  voiceId?: string;
  speed?: number;
  signal?: AbortSignal;
}): Promise<Response> {
  const env = getServerEnv();
  if (!env.elevenLabsApiKey) {
    throw new EvaError(
      "ElevenLabs is not configured yet. Please set ELEVENLABS_API_KEY on the server.",
      503,
      "ELEVENLABS_NOT_CONFIGURED"
    );
  }

  const voiceId = (params.voiceId || env.elevenLabsDefaultVoiceId).replace(/[^a-zA-Z0-9_-]/g, "");
  const speed = Math.min(1.2, Math.max(0.7, params.speed ?? 1.0));

  const upstream = await fetch(
    `${ELEVENLABS_BASE}/text-to-speech/${voiceId}/stream`,
    {
      method: "POST",
      headers: {
        "xi-api-key": env.elevenLabsApiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: params.text.slice(0, 4000),
        model_id: env.elevenLabsModelId,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.15,
          use_speaker_boost: true,
          speed,
        },
      }),
      signal: params.signal,
    }
  );

  if (!upstream.ok || !upstream.body) {
    let detail = "";
    try {
      detail = (await upstream.text()).slice(0, 300);
    } catch {
      // ignore
    }
    console.error(`[EVA ElevenLabs] HTTP ${upstream.status}: ${detail}`);

    if (upstream.status === 401) {
      throw new EvaError("The voice service key is invalid. The site owner needs to check ELEVENLABS_API_KEY.", 503, "ELEVENLABS_BAD_KEY");
    }
    if (upstream.status === 429 || /quota/i.test(detail)) {
      throw new EvaError("The voice service limit was reached. Please try again later.", 429, "ELEVENLABS_QUOTA");
    }
    if (upstream.status === 404 || upstream.status === 422) {
      throw new EvaError("The selected voice is not available. Choose another voice in Settings.", 400, "ELEVENLABS_BAD_VOICE");
    }
    throw new EvaError("The voice service is temporarily unavailable. Please try again.", 502, "ELEVENLABS_ERROR");
  }

  return upstream;
}

export async function listElevenLabsVoices(): Promise<{
  configured: boolean;
  voices: Array<{ id: string; name: string; category: string; labels?: Record<string, string> }>;
}> {
  const env = getServerEnv();
  if (!env.elevenLabsApiKey) {
    return { configured: false, voices: DEFAULT_ELEVENLABS_VOICES };
  }

  try {
    const res = await fetch(`${ELEVENLABS_BASE}/voices`, {
      headers: { "xi-api-key": env.elevenLabsApiKey },
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      return { configured: true, voices: DEFAULT_ELEVENLABS_VOICES };
    }
    const data = (await res.json()) as {
      voices?: Array<{ voice_id: string; name: string; category?: string; labels?: Record<string, string> }>;
    };
    const voices = (data.voices ?? []).map((v) => ({
      id: v.voice_id,
      name: v.name,
      category: v.category || "voice",
      labels: v.labels,
    }));
    return {
      configured: true,
      voices: voices.length > 0 ? voices : DEFAULT_ELEVENLABS_VOICES,
    };
  } catch {
    return { configured: true, voices: DEFAULT_ELEVENLABS_VOICES };
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { synthesizeSpeechStream } from "@/lib/tts/elevenlabs";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { EvaError, toUserErrorResponse } from "@/lib/security/errors";

const ttsSchema = z.object({
  text: z.string().min(1).max(4000),
  voiceId: z.string().max(100).optional(),
  speed: z.number().min(0.7).max(1.25).optional(),
});

export async function POST(request: Request) {
  try {
    const rl = await checkRateLimit(`tts:${getClientIp(request)}`, 40, 60_000);
    if (!rl.allowed) {
      throw new EvaError("Too many speech requests. Please pause briefly.", 429, "RATE_LIMITED");
    }

    const parsed = ttsSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw new EvaError("Please provide text to read aloud (up to 4,000 characters).", 400, "VALIDATION_ERROR");
    }

    const upstream = await synthesizeSpeechStream({
      text: parsed.data.text,
      voiceId: parsed.data.voiceId,
      speed: parsed.data.speed,
      signal: request.signal,
    });

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
        "X-EVA-TTS-Provider": "elevenlabs",
      },
    });
  } catch (err) {
    const res = toUserErrorResponse(err, "ElevenLabs is temporarily unavailable.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

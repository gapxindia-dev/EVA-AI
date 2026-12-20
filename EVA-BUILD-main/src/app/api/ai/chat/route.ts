import { NextResponse } from "next/server";
import { z } from "zod";
import { detectSuggestedRoute, generateGeminiStream } from "@/lib/ai/gemini";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { EvaError, toUserErrorResponse } from "@/lib/security/errors";

const chatSchema = z.object({
  prompt: z.string().min(1).max(8000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "model"]),
        // Trim instead of rejecting: long earlier answers must not break the next question.
        text: z.string().transform((t) => t.slice(0, 4000)),
      })
    )
    .max(20)
    .optional(),
  language: z.string().max(12).optional(),
  responseStyle: z.enum(["concise", "detailed", "simple"]).optional(),
});

export async function POST(request: Request) {
  try {
    const rl = await checkRateLimit(`ai:${getClientIp(request)}`, 30, 60_000);
    if (!rl.allowed) {
      throw new EvaError("Too many requests. Please wait a few seconds.", 429, "RATE_LIMITED");
    }

    const parsed = chatSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw new EvaError("Please enter a valid message.", 400, "VALIDATION_ERROR");
    }

    const suggestedRoute = detectSuggestedRoute(parsed.data.prompt);
    const stream = await generateGeminiStream({
      prompt: parsed.data.prompt,
      history: parsed.data.history,
      language: parsed.data.language,
      responseStyle: parsed.data.responseStyle,
      signal: request.signal,
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-EVA-Suggested-Route": suggestedRoute || "",
      },
    });
  } catch (err) {
    const res = toUserErrorResponse(err, "I could not process that request right now.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

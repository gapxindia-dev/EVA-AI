import { NextResponse } from "next/server";
import { generateGeminiStream } from "@/lib/ai/gemini";
import { ALLOWED_IMAGE_MIMES, MAX_UPLOAD_BYTES } from "@/lib/files/parser";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { EvaError, toUserErrorResponse } from "@/lib/security/errors";

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
};

const MODE_PROMPTS: Record<string, string> = {
  describe:
    "Describe this image clearly and practically for a blind or low-vision user. Focus on the main subject, layout, people, useful details, and any visible text.",
  ocr:
    "Extract ALL visible text from this image accurately, preserving natural reading order and line breaks. Support Indian languages (Hindi, English, regional scripts) where visible. Do not add extra commentary.",
  surroundings:
    "Describe the visible surroundings, objects, and signs in this scene. Explicitly note any uncertainty or areas you cannot see clearly. Remind the user honestly that a camera description cannot guarantee a safe path or replace a cane, guide dog, or human assistance.",
  screen:
    "Explain what is displayed on this screen capture clearly: main headings, visible text, buttons, forms, and what actions the user might take next. Mention any element that is cut off or unclear.",
};

export async function POST(request: Request) {
  try {
    const rl = await checkRateLimit(`vision:${getClientIp(request)}`, 20, 60_000);
    if (!rl.allowed) {
      throw new EvaError("Too many image requests. Please wait a moment.", 429, "RATE_LIMITED");
    }

    const formData = await request.formData();
    const file = formData.get("image");
    const mode = String(formData.get("mode") || "describe");
    const question = String(formData.get("question") || "").trim();
    const language = String(formData.get("language") || "en-IN");

    if (!(file instanceof File)) {
      throw new EvaError("Please upload or capture an image first.", 400, "MISSING_IMAGE");
    }
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      throw new EvaError("This image is too large. Please try a smaller photo.", 400, "INVALID_IMAGE_SIZE");
    }

    // Some phone cameras send an empty MIME type; fall back to the file extension.
    const mimeType =
      file.type || MIME_BY_EXT[file.name.split(".").pop()?.toLowerCase() ?? ""] || "";
    if (!ALLOWED_IMAGE_MIMES.includes(mimeType)) {
      throw new EvaError("Unsupported image format. Please use JPG, PNG, or WebP.", 415, "UNSUPPORTED_IMAGE");
    }

    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const basePrompt = MODE_PROMPTS[mode] || MODE_PROMPTS.describe;
    const prompt = question
      ? `${basePrompt}\n\nUser question: ${question.slice(0, 1000)}`
      : basePrompt;

    const stream = await generateGeminiStream({
      prompt,
      imageBase64: base64,
      imageMimeType: mimeType,
      language,
      responseStyle: mode === "ocr" ? "detailed" : "concise",
      maxOutputTokens: mode === "ocr" ? 4096 : 2048,
      signal: request.signal,
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const res = toUserErrorResponse(err, "I could not read this image clearly.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

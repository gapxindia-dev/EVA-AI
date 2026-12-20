import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDbPool } from "@/lib/db/pool";
import { getUserSettings } from "@/lib/db/users";
import { toUserErrorResponse } from "@/lib/security/errors";

const updateSchema = z.object({
  preferences: z
    .object({
      preferredLanguage: z.string().min(2).max(12).optional(),
      autoDetectLanguage: z.boolean().optional(),
      aiResponseStyle: z.enum(["concise", "detailed", "simple"]).optional(),
      consentSaveConversations: z.boolean().optional(),
      consentSaveTranscripts: z.boolean().optional(),
      consentSaveDocuments: z.boolean().optional(),
      expectedVersion: z.number().int().positive().optional(),
    })
    .optional(),
  accessibility: z
    .object({
      theme: z.enum(["light", "dark", "system"]).optional(),
      highContrast: z.boolean().optional(),
      fontScale: z.number().min(0.85).max(1.6).optional(),
      captionFontSize: z.number().int().min(14).max(48).optional(),
      captionContrast: z.enum(["normal", "high", "yellow"]).optional(),
      captionPosition: z.enum(["top", "center", "bottom"]).optional(),
      reduceMotion: z.boolean().optional(),
      expectedVersion: z.number().int().positive().optional(),
    })
    .optional(),
  voice: z
    .object({
      elevenlabsVoiceId: z.string().min(1).max(100).optional(),
      speakingSpeed: z.number().min(0.7).max(1.25).optional(),
      autoSpeakResponses: z.boolean().optional(),
      expectedVersion: z.number().int().positive().optional(),
    })
    .optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const settings = await getUserSettings(user.userId);
    return NextResponse.json(settings);
  } catch (err) {
    const res = toUserErrorResponse(err, "Your settings could not be loaded.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings values." }, { status: 400 });
    }

    const pool = getDbPool();
    const conflicts: string[] = [];

    if (parsed.data.preferences) {
      const p = parsed.data.preferences;
      const whereVersion = p.expectedVersion ? " AND version = $8" : "";
      const params: unknown[] = [
        user.userId,
        p.preferredLanguage ?? null,
        p.autoDetectLanguage ?? null,
        p.aiResponseStyle ?? null,
        p.consentSaveConversations ?? null,
        p.consentSaveTranscripts ?? null,
        p.consentSaveDocuments ?? null,
      ];
      if (p.expectedVersion) params.push(p.expectedVersion);

      const res = await pool.query(
        `UPDATE user_preferences SET
           preferred_language = COALESCE($2, preferred_language),
           auto_detect_language = COALESCE($3, auto_detect_language),
           ai_response_style = COALESCE($4, ai_response_style),
           consent_save_conversations = COALESCE($5, consent_save_conversations),
           consent_save_transcripts = COALESCE($6, consent_save_transcripts),
           consent_save_documents = COALESCE($7, consent_save_documents),
           version = version + 1
         WHERE user_id = $1${whereVersion}`,
        params
      );
      if (p.expectedVersion && res.rowCount === 0) conflicts.push("preferences");
    }

    if (parsed.data.accessibility) {
      const a = parsed.data.accessibility;
      const whereVersion = a.expectedVersion ? " AND version = $9" : "";
      const params: unknown[] = [
        user.userId,
        a.theme ?? null,
        a.highContrast ?? null,
        a.fontScale ?? null,
        a.captionFontSize ?? null,
        a.captionContrast ?? null,
        a.captionPosition ?? null,
        a.reduceMotion ?? null,
      ];
      if (a.expectedVersion) params.push(a.expectedVersion);

      const res = await pool.query(
        `UPDATE user_accessibility_settings SET
           theme = COALESCE($2, theme),
           high_contrast = COALESCE($3, high_contrast),
           font_scale = COALESCE($4, font_scale),
           caption_font_size = COALESCE($5, caption_font_size),
           caption_contrast = COALESCE($6, caption_contrast),
           caption_position = COALESCE($7, caption_position),
           reduce_motion = COALESCE($8, reduce_motion),
           version = version + 1
         WHERE user_id = $1${whereVersion}`,
        params
      );
      if (a.expectedVersion && res.rowCount === 0) conflicts.push("accessibility");
    }

    if (parsed.data.voice) {
      const v = parsed.data.voice;
      const whereVersion = v.expectedVersion ? " AND version = $5" : "";
      const params: unknown[] = [
        user.userId,
        v.elevenlabsVoiceId ?? null,
        v.speakingSpeed ?? null,
        v.autoSpeakResponses ?? null,
      ];
      if (v.expectedVersion) params.push(v.expectedVersion);

      const res = await pool.query(
        `UPDATE user_voice_settings SET
           elevenlabs_voice_id = COALESCE($2, elevenlabs_voice_id),
           speaking_speed = COALESCE($3, speaking_speed),
           auto_speak_responses = COALESCE($4, auto_speak_responses),
           version = version + 1
         WHERE user_id = $1${whereVersion}`,
        params
      );
      if (v.expectedVersion && res.rowCount === 0) conflicts.push("voice");
    }

    const latest = await getUserSettings(user.userId);
    return NextResponse.json(
      { settings: latest, conflicts },
      { status: conflicts.length > 0 ? 409 : 200 }
    );
  } catch (err) {
    const res = toUserErrorResponse(err, "Your settings could not be synchronized.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

import { getDbPool } from "@/lib/db/pool";
import type {
  SyncedUserSettings,
  UserAccessibilitySettings,
  UserPreferences,
  UserVoiceSettings,
} from "@/lib/types";

export async function ensureUserSubRecords(userId: string, fullName: string) {
  const pool = getDbPool();
  await pool.query(
    `INSERT INTO user_profiles (user_id, display_name) VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING`,
    [userId, fullName]
  );
  await pool.query(
    `INSERT INTO user_preferences (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );
  await pool.query(
    `INSERT INTO user_accessibility_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );
  await pool.query(
    `INSERT INTO user_voice_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );
}

export async function upsertGoogleUser(params: {
  googleSub: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
}): Promise<string> {
  const pool = getDbPool();
  const normalizedEmail = params.email.trim().toLowerCase();

  const existing = await pool.query(
    `SELECT id FROM users WHERE google_sub = $1 OR email = $2 LIMIT 1`,
    [params.googleSub, normalizedEmail]
  );

  let userId: string;
  if (existing.rows.length > 0) {
    userId = existing.rows[0].id;
    await pool.query(
      `UPDATE users
       SET google_sub = COALESCE(google_sub, $1),
           full_name = CASE WHEN full_name = '' THEN $2 ELSE full_name END,
           avatar_url = COALESCE($3, avatar_url)
       WHERE id = $4`,
      [params.googleSub, params.fullName, params.avatarUrl, userId]
    );
  } else {
    const inserted = await pool.query(
      `INSERT INTO users (email, google_sub, full_name, avatar_url)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [normalizedEmail, params.googleSub, params.fullName, params.avatarUrl]
    );
    userId = inserted.rows[0].id;
  }

  await ensureUserSubRecords(userId, params.fullName);
  return userId;
}

export async function getUserSettings(userId: string): Promise<SyncedUserSettings> {
  const pool = getDbPool();
  await ensureUserSubRecords(userId, "");

  const [prefRes, a11yRes, voiceRes] = await Promise.all([
    pool.query(`SELECT * FROM user_preferences WHERE user_id = $1`, [userId]),
    pool.query(`SELECT * FROM user_accessibility_settings WHERE user_id = $1`, [userId]),
    pool.query(`SELECT * FROM user_voice_settings WHERE user_id = $1`, [userId]),
  ]);

  const p = prefRes.rows[0];
  const a = a11yRes.rows[0];
  const v = voiceRes.rows[0];

  const preferences: UserPreferences = {
    preferredLanguage: p.preferred_language,
    autoDetectLanguage: p.auto_detect_language,
    aiResponseStyle: p.ai_response_style,
    consentSaveConversations: p.consent_save_conversations,
    consentSaveTranscripts: p.consent_save_transcripts,
    consentSaveDocuments: p.consent_save_documents,
    version: p.version,
    updatedAt: new Date(p.updated_at).toISOString(),
  };

  const accessibility: UserAccessibilitySettings = {
    theme: a.theme,
    highContrast: a.high_contrast,
    fontScale: Number(a.font_scale),
    captionFontSize: Number(a.caption_font_size),
    captionContrast: a.caption_contrast,
    captionPosition: a.caption_position,
    reduceMotion: a.reduce_motion,
    version: a.version,
    updatedAt: new Date(a.updated_at).toISOString(),
  };

  const voice: UserVoiceSettings = {
    elevenlabsVoiceId: v.elevenlabs_voice_id,
    speakingSpeed: Number(v.speaking_speed),
    autoSpeakResponses: v.auto_speak_responses,
    version: v.version,
    updatedAt: new Date(v.updated_at).toISOString(),
  };

  return { preferences, accessibility, voice };
}

export async function exportUserData(userId: string) {
  const pool = getDbPool();
  const [userRes, profileRes, settings, convRes, transRes, docRes] = await Promise.all([
    pool.query(`SELECT id, email, full_name, avatar_url, created_at, updated_at FROM users WHERE id = $1`, [userId]),
    pool.query(`SELECT display_name, preferred_region, accessibility_note, updated_at FROM user_profiles WHERE user_id = $1`, [userId]),
    getUserSettings(userId),
    pool.query(`SELECT id, title, messages, created_at, updated_at FROM conversation_history WHERE user_id = $1 ORDER BY updated_at DESC`, [userId]),
    pool.query(`SELECT id, source_type, language, title, content, created_at FROM saved_transcripts WHERE user_id = $1 ORDER BY created_at DESC`, [userId]),
    pool.query(`SELECT id, filename, mime_type, size_bytes, extracted_text, summary, created_at FROM saved_documents WHERE user_id = $1 ORDER BY created_at DESC`, [userId]),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    account: userRes.rows[0] ?? null,
    profile: profileRes.rows[0] ?? null,
    settings,
    conversations: convRes.rows,
    transcripts: transRes.rows,
    documents: docRes.rows,
  };
}

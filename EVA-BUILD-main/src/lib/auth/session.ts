import { cookies } from "next/headers";
import { getServerEnv } from "@/lib/config/env";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import { generateOpaqueToken, hashToken } from "@/lib/auth/crypto";
import { EvaError } from "@/lib/security/errors";
import type { UserProfile } from "@/lib/types";

export const SESSION_COOKIE_NAME = "eva_session";
const SESSION_TTL_DAYS = 30;

export async function createSession(userId: string, userAgent?: string | null) {
  const pool = getDbPool();
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await pool.query(
    `INSERT INTO user_sessions (user_id, token_hash, user_agent, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [userId, tokenHash, userAgent?.slice(0, 255) ?? null, expiresAt.toISOString()]
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: getServerEnv().isProduction,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return { expiresAt };
}

export async function destroySession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken && isDatabaseConfigured()) {
    try {
      const pool = getDbPool();
      await pool.query("DELETE FROM user_sessions WHERE token_hash = $1", [hashToken(rawToken)]);
    } catch (err) {
      console.error("[EVA Session Delete]", err instanceof Error ? err.message : err);
    }
  }

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: getServerEnv().isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<UserProfile | null> {
  if (!isDatabaseConfigured()) return null;

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const pool = getDbPool();
  const { rows } = await pool.query(
    `SELECT
       u.id, u.email, u.full_name, u.avatar_url, u.google_sub, u.created_at, u.updated_at,
       COALESCE(p.display_name, u.full_name) AS display_name,
       COALESCE(p.preferred_region, 'IN') AS preferred_region,
       COALESCE(p.accessibility_note, '') AS accessibility_note
     FROM user_sessions s
     INNER JOIN users u ON u.id = s.user_id
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()
     LIMIT 1`,
    [hashToken(rawToken)]
  );

  if (rows.length === 0) return null;
  const r = rows[0];
  return {
    userId: r.id,
    email: r.email,
    fullName: r.full_name,
    avatarUrl: r.avatar_url,
    displayName: r.display_name,
    preferredRegion: r.preferred_region,
    accessibilityNote: r.accessibility_note,
    hasGoogleAccount: Boolean(r.google_sub),
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

export async function requireUser(): Promise<UserProfile> {
  const user = await getSessionUser();
  if (!user) {
    throw new EvaError("Please sign in to access your EVA account.", 401, "UNAUTHORIZED");
  }
  return user;
}

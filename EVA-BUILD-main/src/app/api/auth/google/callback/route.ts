import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getServerEnv } from "@/lib/config/env";
import { verifyStatePayload } from "@/lib/auth/crypto";
import { createSession } from "@/lib/auth/session";
import { upsertGoogleUser } from "@/lib/db/users";

export async function GET(request: Request) {
  const env = getServerEnv();
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error || !code || !state) {
    return NextResponse.redirect(`${env.appUrl}/login?error=oauth_cancelled`);
  }

  const cookieStore = await cookies();
  const rawSigned = cookieStore.get("__Host-eva_oauth_state")?.value;
  cookieStore.set("__Host-eva_oauth_state", "", { httpOnly: true, secure: true, sameSite: "lax", maxAge: 0, path: "/" });

  if (!rawSigned) {
    return NextResponse.redirect(`${env.appUrl}/login?error=oauth_state_missing`);
  }

  const verifiedEncoded = verifyStatePayload(rawSigned);
  if (!verifiedEncoded) {
    return NextResponse.redirect(`${env.appUrl}/login?error=oauth_state_invalid`);
  }

  let saved: { state: string; verifier: string; ts: number };
  try {
    saved = JSON.parse(Buffer.from(verifiedEncoded, "base64url").toString("utf8"));
  } catch {
    return NextResponse.redirect(`${env.appUrl}/login?error=oauth_state_invalid`);
  }

  if (saved.state !== state || Date.now() - saved.ts > 600_000) {
    return NextResponse.redirect(`${env.appUrl}/login?error=oauth_state_expired`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.googleClientId,
        client_secret: env.googleClientSecret,
        redirect_uri: `${env.appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
        code_verifier: saved.verifier,
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${env.appUrl}/login?error=oauth_token_failed`);
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return NextResponse.redirect(`${env.appUrl}/login?error=oauth_token_failed`);
    }

    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!profileRes.ok) {
      return NextResponse.redirect(`${env.appUrl}/login?error=oauth_profile_failed`);
    }

    const info = (await profileRes.json()) as {
      sub: string;
      email: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!info.sub || !info.email || info.email_verified !== true) {
      return NextResponse.redirect(`${env.appUrl}/login?error=oauth_profile_invalid`);
    }

    const userId = await upsertGoogleUser({
      googleSub: info.sub,
      email: info.email,
      fullName: info.name || info.email.split("@")[0],
      avatarUrl: info.picture || null,
    });

    await createSession(userId, request.headers.get("user-agent"));
    return NextResponse.redirect(`${env.appUrl}/dashboard`);
  } catch (err) {
    console.error("[EVA Google OAuth Error]", err instanceof Error ? err.message : err);
    return NextResponse.redirect(`${env.appUrl}/login?error=oauth_failed`);
  }
}

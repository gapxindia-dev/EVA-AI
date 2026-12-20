import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/config/env";
import { createPkcePair, generateOpaqueToken, signStatePayload } from "@/lib/auth/crypto";

export async function GET(request: NextRequest) {
  const env = getServerEnv();
  if (!env.googleClientId || !env.googleClientSecret) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", env.appUrl));
  }
  if (!env.databaseUrl) {
    return NextResponse.redirect(new URL("/login?error=database_not_configured", env.appUrl));
  }

  // Always begin OAuth on the canonical app host. This keeps the state cookie
  // and Google callback on the same hostname (preview/production aliases differ).
  const canonicalOrigin = new URL(env.appUrl).origin;
  if (request.nextUrl.origin !== canonicalOrigin) {
    return NextResponse.redirect(new URL("/api/auth/google", canonicalOrigin), 307);
  }

  const state = generateOpaqueToken(32);
  const { verifier, challenge } = createPkcePair();
  const payload = JSON.stringify({ state, verifier, ts: Date.now() });
  const encodedPayload = Buffer.from(payload, "utf8").toString("base64url");
  const signedCookie = signStatePayload(encodedPayload);

  const redirectUri = new URL("/api/auth/google/callback", canonicalOrigin).toString();
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", env.googleClientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(authUrl);
  response.cookies.set("__Host-eva_oauth_state", signedCookie, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return response;
}

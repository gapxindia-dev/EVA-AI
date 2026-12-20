export function getServerEnv() {
  return {
    appUrl: (process.env.APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")).replace(/\/+$/, ""),
    databaseUrl: process.env.DATABASE_URL || "",
    googleClientId: process.env.GOOGLE_CLIENT_ID || "",
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    authSecret: process.env.AUTH_SECRET || "",
    elevenLabsApiKey: process.env.ELEVENLABS_API_KEY || "",
    elevenLabsDefaultVoiceId:
      process.env.ELEVENLABS_DEFAULT_VOICE_ID || "pNInz6obpgDQGcFmaJgB",
    elevenLabsModelId: process.env.ELEVENLABS_MODEL_ID || "eleven_flash_v2_5",
    geminiApiKey: process.env.GEMINI_API_KEY || "",
    geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    isProduction: process.env.NODE_ENV === "production",
  };
}

export function getProviderStatus() {
  const env = getServerEnv();
  return {
    database: Boolean(env.databaseUrl),
    googleOAuth: Boolean(env.googleClientId && env.googleClientSecret),
    elevenLabs: Boolean(env.elevenLabsApiKey),
    gemini: Boolean(env.geminiApiKey),
  };
}

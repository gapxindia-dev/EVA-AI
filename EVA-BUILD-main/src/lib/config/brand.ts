export const BRAND = {
  appName: "EVA",
  fullName: "EVA — Ear & Visual Assistance",
  tagline: "AI-powered accessibility workspace",
  teamName: "GAPX.INDIA",
  developers: [
    {
      name: "Anubhav Goswami",
      role: "Developer & Co-Creator",
      team: "GAPX.INDIA",
    },
    {
      name: "Hari Krishnan",
      role: "Developer & Co-Creator",
      team: "GAPX.INDIA",
    },
  ],
  copyright: `© ${new Date().getFullYear()} EVA. All Rights Reserved. Developed by Hari Krishnan & Anubhav Goswami · GAPX.INDIA.`,
} as const;

export interface SupportedLanguage {
  code: string;
  label: string;
  nativeLabel: string;
  sttSupported: boolean;
  ttsSupported: boolean;
  notes: string;
}

/**
 * Only advertise languages supported by the integrated providers.
 * - ElevenLabs Flash v2.5 / Multilingual v2 supports English (incl. Indian accents), Hindi, and additional Indic languages.
 * - Browser Web Speech API in Chrome/Android supports the BCP-47 locales below.
 */
export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: "en-IN", label: "Indian English", nativeLabel: "English (India)", sttSupported: true, ttsSupported: true, notes: "Primary" },
  { code: "hi-IN", label: "Hindi", nativeLabel: "हिन्दी", sttSupported: true, ttsSupported: true, notes: "Primary" },
  { code: "bn-IN", label: "Bengali", nativeLabel: "বাংলা", sttSupported: true, ttsSupported: true, notes: "Provider dependent" },
  { code: "ta-IN", label: "Tamil", nativeLabel: "தமிழ்", sttSupported: true, ttsSupported: true, notes: "Provider dependent" },
  { code: "te-IN", label: "Telugu", nativeLabel: "తెలుగు", sttSupported: true, ttsSupported: true, notes: "Provider dependent" },
  { code: "mr-IN", label: "Marathi", nativeLabel: "मराठी", sttSupported: true, ttsSupported: true, notes: "Provider dependent" },
  { code: "gu-IN", label: "Gujarati", nativeLabel: "ગુજરાતી", sttSupported: true, ttsSupported: true, notes: "Provider dependent" },
  { code: "kn-IN", label: "Kannada", nativeLabel: "ಕನ್ನಡ", sttSupported: true, ttsSupported: true, notes: "Provider dependent" },
  { code: "ml-IN", label: "Malayalam", nativeLabel: "മലയാളം", sttSupported: true, ttsSupported: true, notes: "Provider dependent" },
  { code: "pa-IN", label: "Punjabi", nativeLabel: "ਪੰਜਾਬੀ", sttSupported: true, ttsSupported: true, notes: "Provider dependent" },
];

export const DEFAULT_ELEVENLABS_VOICES = [
  { id: "pNInz6obpgDQGcFmaJgB", name: "Adam (Clear Multilingual)", category: "premade" },
  { id: "21m00Tcm4TlvDq8ikWAM", name: "Rachel (Calm & Clear)", category: "premade" },
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah (Warm Conversational)", category: "premade" },
  { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam (Natural Everyday)", category: "premade" },
];

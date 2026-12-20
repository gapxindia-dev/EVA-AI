export type ThemeMode = "light" | "dark" | "system";
export type AiResponseStyle = "concise" | "detailed" | "simple";
export type CaptionContrast = "normal" | "high" | "yellow";
export type CaptionPosition = "top" | "center" | "bottom";

export interface UserProfile {
  userId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  displayName: string;
  preferredRegion: string;
  accessibilityNote: string;
  hasGoogleAccount: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  preferredLanguage: string;
  autoDetectLanguage: boolean;
  aiResponseStyle: AiResponseStyle;
  consentSaveConversations: boolean;
  consentSaveTranscripts: boolean;
  consentSaveDocuments: boolean;
  version: number;
  updatedAt: string;
}

export interface UserAccessibilitySettings {
  theme: ThemeMode;
  highContrast: boolean;
  fontScale: number;
  captionFontSize: number;
  captionContrast: CaptionContrast;
  captionPosition: CaptionPosition;
  reduceMotion: boolean;
  version: number;
  updatedAt: string;
}

export interface UserVoiceSettings {
  elevenlabsVoiceId: string;
  speakingSpeed: number;
  autoSpeakResponses: boolean;
  version: number;
  updatedAt: string;
}

export interface SyncedUserSettings {
  preferences: UserPreferences;
  accessibility: UserAccessibilitySettings;
  voice: UserVoiceSettings;
}

export const DEFAULT_SETTINGS: SyncedUserSettings = {
  preferences: {
    preferredLanguage: "en-IN",
    autoDetectLanguage: true,
    aiResponseStyle: "concise",
    consentSaveConversations: false,
    consentSaveTranscripts: false,
    consentSaveDocuments: false,
    version: 1,
    updatedAt: new Date(0).toISOString(),
  },
  accessibility: {
    theme: "dark",
    highContrast: false,
    fontScale: 1.0,
    captionFontSize: 22,
    captionContrast: "high",
    captionPosition: "bottom",
    reduceMotion: false,
    version: 1,
    updatedAt: new Date(0).toISOString(),
  },
  voice: {
    elevenlabsVoiceId: "pNInz6obpgDQGcFmaJgB",
    speakingSpeed: 1.0,
    autoSpeakResponses: true,
    version: 1,
    updatedAt: new Date(0).toISOString(),
  },
};

export interface ProviderStatus {
  database: boolean;
  googleOAuth: boolean;
  elevenLabs: boolean;
  gemini: boolean;
}

/** Internal path (optionally with a query) of a dedicated EVA tool page. */
export type EvaRoutePath =
  | "/describe"
  | "/describe?mode=ocr"
  | "/describe?mode=surroundings"
  | "/files"
  | "/captions"
  | "/stt"
  | "/tts"
  | "/screen"
  | "/navigation";

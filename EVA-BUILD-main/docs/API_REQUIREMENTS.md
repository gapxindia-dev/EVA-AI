# EVA — API Requirements

| Provider | Purpose | Env variables | Required |
|---|---|---|---|
| Google Gemini | Assistant, image description, OCR, surroundings, screen, documents | `GEMINI_API_KEY`, `GEMINI_MODEL` (optional) | Yes |
| ElevenLabs | Text-to-speech | `ELEVENLABS_API_KEY`, `ELEVENLABS_DEFAULT_VOICE_ID`, `ELEVENLABS_MODEL_ID` | For voice output |
| PostgreSQL | Accounts, sessions, synced settings, shared rate limits | `DATABASE_URL` | For sign-in |
| Google OAuth | Sign in with Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_SECRET`, `APP_URL` | For Google sign-in |
| Browser Web Speech API | Live dictation and captions | none | Built in (Chrome / Android) |
| OpenStreetMap | Navigation search | none | Built in |

All keys stay on the server and are never sent to the browser. The Gemini key is sent in a request header, never in a URL.

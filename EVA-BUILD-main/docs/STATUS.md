# EVA — Feature Status

**Team:** GAPX.INDIA (Anubhav Goswami & Hari)

| Feature | Route | Notes |
|---|---|---|
| Dashboard | `/dashboard` | Shortcuts to every tool, service status |
| AI Assistant | `/assistant` | Streaming Gemini chat by voice or text; needs `GEMINI_API_KEY` |
| Image & text reader | `/describe` | Three modes: describe, OCR, surroundings. Photos are shrunk in the browser before upload |
| Screen reader | `/screen` | Browser screen share, explained by Gemini |
| Documents | `/files` | PDF, DOCX, TXT (4 MB), summarize / ask / search / read aloud |
| Speech to text | `/stt` | Live dictation (Chrome / Android), editable, searchable, downloadable |
| Live captions | `/captions` | Web Speech API captions with size / contrast controls |
| Text to speech | `/tts` | ElevenLabs; needs `ELEVENLABS_API_KEY` |
| Navigation | `/navigation` | OpenStreetMap search and nearby places |
| Accounts & sync | `/login`, `/settings`, `/profile` | Google OAuth + email/password, PostgreSQL |

## Removed as unnecessary
- Sound detection (`/sounds`): unreliable heuristic, could not be trusted for safety.
- Environmental awareness (`/environment`): merged into `/describe` as the "My Surroundings" mode.
- EVA Vision / EVA Hearing hub pages: only linked to other pages; navigation is now flat.
- Cloud audio-file transcription (`/api/stt/transcribe`, `STT_PROVIDER`, `GOOGLE_STT_API_KEY`, `OPENAI_API_KEY`): extra paid keys for an optional feature. Live dictation remains.
- `AUDIT_REPORT.md` (out of date) and the `lint` script (ESLint was never installed).

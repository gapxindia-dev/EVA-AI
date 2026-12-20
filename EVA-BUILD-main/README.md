# EVA — Ear & Visual Assistance

**Team:** GAPX.INDIA  
**Developed by:** Anubhav Goswami & Hari  
**Platform:** Voice-first AI Accessibility Platform (Next.js, React, TypeScript, PostgreSQL, ElevenLabs, Google Gemini)

---

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure your credentials:
   - `DATABASE_URL` — PostgreSQL connection string (Supabase managed PostgreSQL recommended; AWS RDS supported)
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_SECRET` — Official Google OAuth 2.0
   - `ELEVENLABS_API_KEY` — Primary Text-to-Speech provider (backend only)
   - `GEMINI_API_KEY` — AI Assistant, image description, OCR, surroundings, screen and document questions
   - Optional: `GEMINI_MODEL` (default `gemini-2.5-flash`)
3. Run the PostgreSQL migration:
   ```bash
   npm run db:migrate
   ```
4. Start development server:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Troubleshooting AI errors
- Open `/api/health` — `providers.gemini` must be `true`. Server logs print the real Gemini/ElevenLabs error (`[EVA Gemini] HTTP …`).
- "AI service key is invalid" → check `GEMINI_API_KEY` (create one at https://aistudio.google.com/apikey).
- "configured AI model was not found" → check `GEMINI_MODEL`.
- "busy or quota used up" → free-tier limit; wait a minute or enable billing. EVA retries automatically before showing this.
- Run `npm run db:migrate` once so rate limiting is shared across serverless instances. If the table is missing EVA falls back to per-instance limits instead of failing.

## Documentation
- [API Requirements & Provider Matrix](docs/API_REQUIREMENTS.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Feature Status & Testing Notes](docs/STATUS.md)

## Privacy & Team Contact
- Project Team: **GAPX.INDIA**
- Developers: **Anubhav Goswami** & **Hari**
- Personal email addresses are intentionally not displayed publicly on the live UI. Official team contact is handled through GAPX.INDIA project channels.
- Sign Language / Indian Sign Language is intentionally excluded from EVA.

## Vercel deployment

- Framework: Next.js. Build command: `npm run build`; install command: `npm ci`.
- Add secrets in Vercel → Project → Settings → Environment Variables. Do not commit `.env.local`.
- Required for the authenticated app: `DATABASE_URL`, `AUTH_SECRET` (32+ random characters), `APP_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GEMINI_API_KEY`.
- Optional integrations: `ELEVENLABS_API_KEY`, `ELEVENLABS_DEFAULT_VOICE_ID`, `ELEVENLABS_MODEL_ID`.
- Set `APP_URL` to the deployed HTTPS origin and add the matching Google OAuth callback URI: `/api/auth/google/callback`.
- Apply all PostgreSQL migrations with `npm run db:migrate` after configuring `DATABASE_URL`. Migration `002_rate_limit.sql` enables shared rate limiting across serverless instances.
- File uploads are intentionally capped at 4 MB because Vercel Functions have a request-body limit. Files are processed transiently and are not retained in an external object store.

# EVA — Deployment Guide

## 1. Database Setup (Supabase PostgreSQL or AWS RDS)
1. Create a PostgreSQL 14+ instance (Supabase recommended for quick managed setup; AWS RDS supported).
2. Copy the connection string into `DATABASE_URL`.
3. Run:
   ```bash
   DATABASE_URL="postgresql://..." npm run db:migrate
   ```
   This applies `db/migrations/001_init.sql` safely (idempotent via `schema_migrations`).

## 2. Google OAuth Setup
1. In Google Cloud Console → APIs & Services → Credentials → Create OAuth 2.0 Client ID (Web application).
2. Add Authorized Redirect URI:
   - Local: `http://localhost:3000/api/auth/google/callback`
   - Production: `https://YOUR_DOMAIN/api/auth/google/callback`
3. Set `APP_URL` to the exact public origin (for example `https://your-domain.vercel.app`), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and a strong random `AUTH_SECRET` (at least 32 characters). The authorized redirect URI must exactly equal `${APP_URL}/api/auth/google/callback`. Do not put real secrets in `.env.example` or commit `.env.local`.

## 3. Deploying (Vercel / Railway / Render / Node Server)
1. Push repository to GitHub (`.env.local` is gitignored).
2. Configure all environment variables from `.env.example` in your hosting dashboard.
3. Build command: `npm run build` · Start command: `npm start`.
4. Verify `/api/health` returns JSON showing `databaseReachable: true` and your configured providers.

import { BRAND, SUPPORTED_LANGUAGES } from "@/lib/config/brand";
import { getProviderStatus } from "@/lib/config/env";

export const dynamic = "force-dynamic";

export default function AboutPage() {
  const status = getProviderStatus();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="eva-card p-6 sm:p-8 space-y-3">
        <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: "var(--eva-accent)" }}>
          {BRAND.teamName}
        </p>
        <h1 className="text-3xl font-bold">About {BRAND.fullName}</h1>
        <p className="text-base leading-relaxed" style={{ color: "var(--eva-muted)" }}>
          EVA is a voice-first AI accessibility platform built to help people with visual impairments,
          hearing impairments, limited mobility, and everyday accessibility needs interact with digital
          information and their surroundings more independently — designed with Indian users in mind.
        </p>
      </section>

      <section className="eva-card p-6 space-y-4">
        <h2 className="text-xl font-bold">Development Team</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {BRAND.developers.map((dev) => (
            <div
              key={dev.name}
              className="p-4 rounded-xl border"
              style={{ borderColor: "var(--eva-border)", backgroundColor: "var(--eva-surface-elevated)" }}
            >
              <p className="font-bold text-lg">{dev.name}</p>
              <p className="text-sm" style={{ color: "var(--eva-muted)" }}>
                {dev.role} · {dev.team}
              </p>
            </div>
          ))}
        </div>
        <p className="text-sm" style={{ color: "var(--eva-muted)" }}>
          To protect developer privacy, personal email addresses are not displayed publicly on this page.
          Official project contact is maintained by team <strong>{BRAND.teamName}</strong> in the project documentation.
        </p>
      </section>

      <section className="eva-card p-6 space-y-3">
        <h2 className="text-xl font-bold">Live Service Status</h2>
        <ul className="space-y-2 text-sm">
          <li>Cloud Database (PostgreSQL): <strong>{status.database ? "Configured" : "Not configured (DATABASE_URL missing)"}</strong></li>
          <li>Google OAuth Sign-In: <strong>{status.googleOAuth ? "Configured" : "Not configured"}</strong></li>
          <li>ElevenLabs Text-to-Speech: <strong>{status.elevenLabs ? "Configured" : "Not configured (ELEVENLABS_API_KEY missing)"}</strong></li>
          <li>Gemini AI / Vision / OCR: <strong>{status.gemini ? "Configured" : "Not configured (GEMINI_API_KEY missing)"}</strong></li>
        </ul>
      </section>

      <section className="eva-card p-6 space-y-3">
        <h2 className="text-xl font-bold">Supported Indian Languages</h2>
        <p className="text-sm" style={{ color: "var(--eva-muted)" }}>
          Actual recognition and speech quality depend on the connected browser and provider support.
        </p>
        <div className="flex flex-wrap gap-2">
          {SUPPORTED_LANGUAGES.map((l) => (
            <span
              key={l.code}
              className="px-3 py-1.5 rounded-full text-sm border"
              style={{ borderColor: "var(--eva-border)" }}
            >
              {l.label} ({l.nativeLabel})
            </span>
          ))}
        </div>
      </section>

      <section className="eva-card p-6 space-y-2 text-sm" style={{ color: "var(--eva-muted)" }}>
        <h2 className="text-xl font-bold" style={{ color: "var(--eva-fg)" }}>Safety &amp; Transparency</h2>
        <p>
          Camera descriptions, surroundings descriptions, and accessible navigation do <strong>not</strong> guarantee
          obstacle detection or path safety and never replace a cane, guide dog, or human assistance.
          Experimental sound detection runs locally in your browser and cannot guarantee detection of emergencies.
        </p>
      </section>
    </div>
  );
}

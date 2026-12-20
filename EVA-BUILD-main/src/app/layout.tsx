import type { Metadata, Viewport } from "next";
import "./globals.css";
import { EvaProvider } from "@/components/EvaProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "EVA — Ear & Visual Assistance | GAPX.INDIA",
  description:
    "Voice-first AI accessibility platform helping users with visual, hearing, and mobility needs. Developed by GAPX.INDIA (Anubhav Goswami & Hari).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0f17",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>
        <EvaProvider>
          <AppShell>{children}</AppShell>
        </EvaProvider>
      </body>
    </html>
  );
}

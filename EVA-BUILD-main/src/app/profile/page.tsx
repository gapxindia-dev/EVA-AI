"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, LogOut, Trash2 } from "lucide-react";
import { useEva } from "@/components/EvaProvider";

export default function ProfilePage() {
  const router = useRouter();
  const { user, authenticated, loadingSession, refreshSession } = useEva();
  const [displayName, setDisplayName] = useState("");
  const [accessibilityNote, setAccessibilityNote] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setAccessibilityNote(user.accessibilityNote);
    }
  }, [user]);

  if (loadingSession) {
    return <p className="py-8">Loading your profile...</p>;
  }

  if (!authenticated || !user) {
    return (
      <div className="max-w-lg mx-auto eva-card p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold">Your EVA Profile</h1>
        <p style={{ color: "var(--eva-muted)" }}>
          Sign in with Google or email to save your personal preferences and sync them across your phone and laptop.
        </p>
        <Link href="/login" className="eva-btn-primary px-6 inline-flex items-center justify-center">
          Sign in
        </Link>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("Saving...");
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName, accessibilityNote }),
    });
    if (res.ok) {
      await refreshSession();
      setStatus("Profile saved.");
    } else {
      setStatus("Could not save profile.");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshSession();
    router.push("/");
  };

  const handleDeleteAccount = async () => {
    if (!confirm("Permanently delete your EVA account and all saved data? This cannot be undone.")) return;
    const res = await fetch("/api/auth/account", { method: "DELETE" });
    if (res.ok) {
      await refreshSession();
      router.push("/");
    } else {
      setStatus("Could not delete account right now.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold">Profile &amp; Account</h1>

      <section className="eva-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xl font-bold">{user.fullName}</p>
            <p className="text-sm" style={{ color: "var(--eva-muted)" }}>{user.email}</p>
            <p className="text-xs mt-1" style={{ color: "var(--eva-muted)" }}>
              Sign-in method: {user.hasGoogleAccount ? "Google OAuth" : "Email & Password"}
            </p>
          </div>
          <button onClick={handleLogout} className="eva-btn-secondary px-4 flex items-center gap-2">
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-4 border-t" style={{ borderColor: "var(--eva-border)" }}>
          <div className="space-y-1">
            <label htmlFor="profile-name" className="text-sm font-medium block">Preferred display name</label>
            <input
              id="profile-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="eva-input w-full"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="profile-note" className="text-sm font-medium block">Accessibility note (optional, private)</label>
            <textarea
              id="profile-note"
              rows={3}
              value={accessibilityNote}
              onChange={(e) => setAccessibilityNote(e.target.value)}
              className="eva-input w-full"
              placeholder="e.g. Prefer short step-by-step instructions"
            />
          </div>
          <button type="submit" className="eva-btn-primary px-6">Save profile</button>
          {status && <p className="text-sm" aria-live="polite">{status}</p>}
        </form>
      </section>

      <section className="eva-card p-6 space-y-4">
        <h2 className="text-xl font-bold">Your Data &amp; Privacy</h2>
        <div className="flex flex-wrap gap-3">
          <a href="/api/user/export" className="eva-btn-secondary px-4 inline-flex items-center gap-2">
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export my data (JSON)</span>
          </a>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="px-4 min-h-[48px] rounded-xl border inline-flex items-center gap-2 font-medium"
            style={{ borderColor: "var(--eva-danger)", color: "var(--eva-danger)" }}
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete account</span>
          </button>
        </div>
      </section>
    </div>
  );
}

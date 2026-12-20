import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDbPool } from "@/lib/db/pool";
import { toUserErrorResponse } from "@/lib/security/errors";

const profileSchema = z.object({
  displayName: z.string().min(1).max(120).optional(),
  preferredRegion: z.string().min(2).max(10).optional(),
  accessibilityNote: z.string().max(500).optional(),
});

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const parsed = profileSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Please check your profile details." }, { status: 400 });
    }
    const pool = getDbPool();
    await pool.query(
      `INSERT INTO user_profiles (user_id, display_name, preferred_region, accessibility_note)
       VALUES ($1, COALESCE($2, ''), COALESCE($3, 'IN'), COALESCE($4, ''))
       ON CONFLICT (user_id) DO UPDATE SET
         display_name = COALESCE($2, user_profiles.display_name),
         preferred_region = COALESCE($3, user_profiles.preferred_region),
         accessibility_note = COALESCE($4, user_profiles.accessibility_note)`,
      [
        user.userId,
        parsed.data.displayName ?? null,
        parsed.data.preferredRegion ?? null,
        parsed.data.accessibilityNote ?? null,
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    const res = toUserErrorResponse(err, "Could not update profile.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

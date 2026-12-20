import { NextResponse } from "next/server";
import { destroySession, requireUser } from "@/lib/auth/session";
import { getDbPool } from "@/lib/db/pool";
import { toUserErrorResponse } from "@/lib/security/errors";

export async function DELETE() {
  try {
    const user = await requireUser();
    const pool = getDbPool();
    await pool.query("DELETE FROM users WHERE id = $1", [user.userId]);
    await destroySession();
    return NextResponse.json({ ok: true, message: "Your account and all saved data have been deleted." });
  } catch (err) {
    const res = toUserErrorResponse(err, "Could not delete your account right now.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { getDbPool } from "@/lib/db/pool";
import { verifyPassword } from "@/lib/auth/crypto";
import { createSession } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { EvaError, toUserErrorResponse } from "@/lib/security/errors";

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: Request) {
  try {
    const rl = await checkRateLimit(`login:${getClientIp(request)}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      throw new EvaError("Too many sign-in attempts. Please wait a few minutes.", 429, "RATE_LIMITED");
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      throw new EvaError("Please enter a valid email and password.", 400, "VALIDATION_ERROR");
    }

    const pool = getDbPool();
    const email = parsed.data.email.trim().toLowerCase();
    const { rows } = await pool.query(
      `SELECT id, password_hash FROM users WHERE email = $1 LIMIT 1`,
      [email]
    );

    if (rows.length === 0 || !rows[0].password_hash) {
      throw new EvaError("Invalid email or password. If you signed up with Google, please continue with Google.", 401, "INVALID_CREDENTIALS");
    }

    if (!verifyPassword(parsed.data.password, rows[0].password_hash)) {
      throw new EvaError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
    }

    await createSession(rows[0].id, request.headers.get("user-agent"));
    return NextResponse.json({ ok: true });
  } catch (err) {
    const res = toUserErrorResponse(err, "Could not sign in right now.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { getDbPool } from "@/lib/db/pool";
import { ensureUserSubRecords } from "@/lib/db/users";
import { hashPassword } from "@/lib/auth/crypto";
import { createSession } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { EvaError, toUserErrorResponse } from "@/lib/security/errors";

const registerSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  fullName: z.string().min(1).max(120),
});

export async function POST(request: Request) {
  try {
    const rl = await checkRateLimit(`register:${getClientIp(request)}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      throw new EvaError("Too many registration attempts. Please try again later.", 429, "RATE_LIMITED");
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      throw new EvaError("Please enter a valid name, email, and password (at least 8 characters).", 400, "VALIDATION_ERROR");
    }

    const pool = getDbPool();
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await pool.query(`SELECT id FROM users WHERE email = $1 LIMIT 1`, [email]);
    if (existing.rows.length > 0) {
      throw new EvaError("An account with this email already exists. Please sign in.", 409, "EMAIL_EXISTS");
    }

    const passwordHash = hashPassword(parsed.data.password);
    const inserted = await pool.query(
      `INSERT INTO users (email, password_hash, full_name) VALUES ($1, $2, $3) RETURNING id`,
      [email, passwordHash, parsed.data.fullName.trim()]
    );
    const userId = inserted.rows[0].id;
    await ensureUserSubRecords(userId, parsed.data.fullName.trim());
    await createSession(userId, request.headers.get("user-agent"));

    return NextResponse.json({ ok: true, userId }, { status: 201 });
  } catch (err) {
    const res = toUserErrorResponse(err, "Could not create your account right now.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

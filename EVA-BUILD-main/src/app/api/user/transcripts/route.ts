import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDbPool } from "@/lib/db/pool";
import { toUserErrorResponse } from "@/lib/security/errors";

const createSchema = z.object({
  sourceType: z.enum(["stt", "captions", "upload"]),
  language: z.string().min(2).max(12),
  title: z.string().min(1).max(160),
  content: z.string().min(1).max(100_000),
});

export async function GET() {
  try {
    const user = await requireUser();
    const pool = getDbPool();
    const { rows } = await pool.query(
      `SELECT id, source_type, language, title, content, created_at
       FROM saved_transcripts
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [user.userId]
    );
    return NextResponse.json({ transcripts: rows });
  } catch (err) {
    const res = toUserErrorResponse(err, "Could not load saved transcripts.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid transcript data." }, { status: 400 });
    }
    const pool = getDbPool();
    const { rows } = await pool.query(
      `INSERT INTO saved_transcripts (user_id, source_type, language, title, content)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, source_type, language, title, content, created_at`,
      [
        user.userId,
        parsed.data.sourceType,
        parsed.data.language,
        parsed.data.title,
        parsed.data.content,
      ]
    );
    return NextResponse.json({ transcript: rows[0] }, { status: 201 });
  } catch (err) {
    const res = toUserErrorResponse(err, "Could not save transcript.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    const id = new URL(request.url).searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing transcript ID." }, { status: 400 });
    }
    const pool = getDbPool();
    await pool.query(
      `DELETE FROM saved_transcripts WHERE id = $1 AND user_id = $2`,
      [id, user.userId]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    const res = toUserErrorResponse(err, "Could not delete transcript.");
    return NextResponse.json(res.body, { status: res.status });
  }
}

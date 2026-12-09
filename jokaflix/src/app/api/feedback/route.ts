import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ensureAppSchemaOnce, query } from "../../../lib/db";
import { requireUser } from "../../../lib/server-session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Sign in to leave feedback." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const rating = Number(body.rating);
  const review = typeof body.review === "string" ? body.review.trim().slice(0, 2000) : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return NextResponse.json({ error: "Choose a rating from 1 to 5 stars." }, { status: 400 });
  await ensureAppSchemaOnce();
  await query(`insert into user_feedback (id, user_id, rating, review) values ($1, $2, $3, $4)`, [randomUUID(), user.id, rating, review || null]);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}

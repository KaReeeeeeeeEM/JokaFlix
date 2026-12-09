import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getAdminUser } from "../../../../../lib/admin";
import { ensureAppSchemaOnce, query } from "../../../../../lib/db";
import { sendEmail } from "../../../../../lib/email";
import { jokaEmailTemplate } from "../../../../../lib/email-templates";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!await getAdminUser()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await ensureAppSchemaOnce();
  const result = await query(`select c.id, c.subject, c.recipient_count, c.failed_count, c.sent_at, coalesce(u.username, u.name, u.email, 'Admin') as sent_by from admin_campaigns c left join "user" u on u.id = c.sent_by order by c.sent_at desc limit 500`);
  return NextResponse.json({ campaigns: result.rows }, { headers: { "Cache-Control": "no-store" } });
}

const fallbackCampaignBackdrop = "https://image.tmdb.org/t/p/original/3Rfvhy1Nl6sSGJwyjb0QiZzZYlB.jpg";

type RecipientMode = "all" | "selected";
type PosterInput = { title?: unknown; type?: unknown; clicks?: unknown; imageUrl?: unknown };
type UserRow = { id: string; email: string; label: string };

function sanitizeText(value: unknown, fallback: string, max = 2000) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : fallback;
}

function sanitizeRecipientMode(value: unknown): RecipientMode {
  return value === "selected" ? "selected" : "all";
}

function sanitizeUrl(value: unknown) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return /^https:\/\/image\.tmdb\.org\/t\/p\//.test(trimmed) ? trimmed.slice(0, 400) : "";
}

function sanitizeIdArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 300);
}

function sanitizePosters(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 12).map((item: PosterInput) => ({
    title: sanitizeText(item?.title, "JokaFlix pick", 120),
    type: sanitizeText(item?.type, "Title", 40),
    clicks: Number(item?.clicks || 0),
    imageUrl: sanitizeUrl(item?.imageUrl),
  }));
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatCampaignInline(value: string) {
  return escapeHtml(value)
    .replace(/\*\*([^*]+)\*\*/g, '<strong style="color:#ffffff;font-weight:900">$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em style="color:rgba(255,255,255,0.92)">$1</em>')
    .replace(/&lt;u&gt;([\s\S]*?)&lt;\/u&gt;/g, '<u style="color:#ffffff;text-decoration-color:#e50914;text-decoration-thickness:2px;text-underline-offset:4px">$1</u>');
}

function formatCampaignBody(value: string) {
  const blocks = value.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  if (!blocks.length) return "";

  return blocks.map((block) => {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.every((line) => line.startsWith("- "))) {
      return `
        <ul style="margin:16px 0 0;padding-left:22px;color:rgba(255,255,255,0.82);font-size:18px;line-height:1.65">
          ${lines.map((line) => `<li style="margin:0 0 8px">${formatCampaignInline(line.slice(2))}</li>`).join("")}
        </ul>
      `;
    }

    return `<p style="margin:18px 0 0;max-width:760px;color:rgba(255,255,255,0.82);font-size:18px;line-height:1.65">${formatCampaignInline(lines.join(" "))}</p>`;
  }).join("");
}

function campaignEmailTemplate({ subject, body, cta, posters }: { subject: string; body: string; cta: string; posters: ReturnType<typeof sanitizePosters> }) {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.BETTER_AUTH_URL || "https://joka-flix.vercel.app").replace(/\/$/, "");
  const posterCards = posters.length ? posters : [{ title: "Trending picks", type: "JokaFlix", clicks: 0, imageUrl: "" }];
  const heroImage = posterCards.find((poster) => poster.imageUrl)?.imageUrl || fallbackCampaignBackdrop;
  return jokaEmailTemplate({
    eyebrow: "A note from JokaFlix",
    title: subject,
    preview: body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 140),
    body: formatCampaignBody(body),
    bodyIsHtml: true,
    ctaLabel: cta,
    ctaUrl: siteUrl,
    heroImage,
    sectionTitle: "Featured for your next watch",
    cards: posterCards.map((poster) => ({ title: poster.title, href: `${siteUrl}/movies`, imageUrl: poster.imageUrl || undefined, meta: poster.type })),
    footerNote: "You’re receiving this JokaFlix update based on your account and notification settings.",
  }).html;
}

export async function POST(request: Request) {
  await ensureAppSchemaOnce();
  const admin = await getAdminUser();

  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const subject = sanitizeText(body.subject, "", 160);
  const message = sanitizeText(body.body, "", 4000);
  const cta = sanitizeText(body.cta, "Watch now", 80);
  const recipientMode = sanitizeRecipientMode(body.recipientMode);
  const selectedUserIds = sanitizeIdArray(body.selectedUserIds);
  const posters = sanitizePosters(body.posters);

  if (!subject || !message) {
    return NextResponse.json({ error: "Subject and campaign message are required." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  if (recipientMode === "selected" && selectedUserIds.length === 0) {
    return NextResponse.json({ error: "Select at least one member before sending." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const recipients = recipientMode === "all"
    ? await query<UserRow>(`select id, email, coalesce(username, name, email) as label from "user" where email is not null and email <> '' order by "createdAt" desc limit 500`)
    : await query<UserRow>(
      `select id, email, coalesce(username, name, email) as label from "user" where id = any($1::text[]) and email is not null and email <> '' order by "createdAt" desc`,
      [selectedUserIds],
    );

  if (!recipients.rows.length) {
    return NextResponse.json({ error: "No reachable email recipients were found." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const html = campaignEmailTemplate({ subject, body: message, cta, posters });
  let sent = 0;
  const failed: string[] = [];

  for (const recipient of recipients.rows) {
    try {
      await sendEmail({
        to: recipient.email,
        subject,
        html,
        text: `${subject}\n\n${message}\n\n${cta}`,
      });
      sent += 1;
    } catch {
      failed.push(recipient.email);
    }
  }

  if (sent === 0) {
    return NextResponse.json({ error: "Campaign could not be sent to any recipient." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }

  await query(`insert into admin_campaigns (id, subject, recipient_count, failed_count, sent_by) values ($1, $2, $3, $4, $5)`, [randomUUID(), subject, sent, failed.length, admin.id]);

  return NextResponse.json({ sent, failed: failed.length }, { headers: { "Cache-Control": "no-store" } });
}

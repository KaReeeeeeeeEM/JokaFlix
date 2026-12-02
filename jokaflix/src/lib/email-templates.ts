type VerificationEmailInput = {
  otp: string;
  email?: string;
  type?: "sign-in" | "email-verification" | "forget-password" | "change-email";
};

export type JokaEmailCard = {
  title: string;
  href?: string;
  imageUrl?: string;
  meta?: string;
};

type JokaEmailInput = {
  eyebrow: string;
  title: string;
  preview: string;
  body: string;
  bodyIsHtml?: boolean;
  ctaLabel: string;
  ctaUrl: string;
  heroImage?: string;
  code?: string;
  sectionTitle?: string;
  cards?: JokaEmailCard[];
  footerNote?: string;
};

const escapeHtml = (value: string) => value
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");

function appAssetUrl(path: string) {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.BETTER_AUTH_URL || "https://joka-flix.vercel.app").replace(/\/$/, "");
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

function safeHref(value: string | undefined, fallback: string) {
  if (!value) return fallback;
  return /^(https:\/\/|\/)/i.test(value) ? value : fallback;
}

/** Shared responsive, table-based email shell based on the supplied campaign template. */
export function jokaEmailTemplate({
  eyebrow,
  title,
  preview,
  body,
  bodyIsHtml = false,
  ctaLabel,
  ctaUrl,
  heroImage = appAssetUrl("/illustrations/monthly-releases.jpg"),
  code,
  sectionTitle,
  cards = [],
  footerNote = "You’re receiving this email because you have a JokaFlix account.",
}: JokaEmailInput) {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.BETTER_AUTH_URL || "https://joka-flix.vercel.app").replace(/\/$/, "");
  const logoUrl = appAssetUrl("/jokaflix-mark.png");
  const safeCta = safeHref(ctaUrl, siteUrl);
  const safeHero = escapeHtml(safeHref(heroImage, appAssetUrl("/illustrations/monthly-releases.jpg")));
  const safeBody = bodyIsHtml ? body : escapeHtml(body).replace(/\n/g, "<br>");
  const cardMarkup = cards.length ? `
    <tr><td style="padding:30px 34px 10px;background:#101012">
      <h2 style="margin:0 0 18px;color:#fff;font-family:Arial,Helvetica,sans-serif;font-size:22px;line-height:1.25;font-weight:800">${escapeHtml(sectionTitle || "A few picks for your next watch")}</h2>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
        ${cards.slice(0, 4).map((card) => {
          const href = escapeHtml(safeHref(card.href, `${siteUrl}/movies`));
          const image = card.imageUrl ? escapeHtml(safeHref(card.imageUrl, "")) : "";
          return `<td width="${Math.floor(100 / Math.min(cards.length, 4))}%" valign="top" style="padding:0 7px 12px 0">
            <a href="${href}" style="color:#fff;text-decoration:none">
              ${image ? `<img src="${image}" alt="" width="130" style="display:block;width:100%;height:176px;border:0;border-radius:8px;background:#20191b;object-fit:cover" />` : `<div style="height:176px;border-radius:8px;background:#20191b"></div>`}
              <strong style="display:block;padding-top:9px;color:#fff;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.35">${escapeHtml(card.title)}</strong>
              ${card.meta ? `<span style="display:block;padding-top:4px;color:#aaa;font-size:11px;line-height:1.4">${escapeHtml(card.meta)}</span>` : ""}
            </a>
          </td>`;
        }).join("")}
      </tr></table>
    </td></tr>` : "";

  const html = `<!doctype html>
  <html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><title>${escapeHtml(title)}</title>
    <style>@media only screen and (max-width:650px){.email-shell{width:100%!important}.email-pad{padding-left:22px!important;padding-right:22px!important}.email-title{font-size:34px!important}.email-nav{font-size:11px!important}}</style>
  </head><body style="margin:0;padding:0;background:#080809;color:#fff;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preview)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#080809"><tr><td align="center" style="padding:22px 10px">
      <table class="email-shell" role="presentation" width="650" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:650px;background:#101012;border:1px solid #292326;border-collapse:separate;border-spacing:0">
        <tr><td class="email-pad" style="padding:26px 34px 12px;background:#12090b;border-top:4px solid #e50914">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
            <td valign="middle"><a href="${siteUrl}" style="display:inline-block;color:#e50914;text-decoration:none;font-size:19px;font-weight:900;letter-spacing:1px"><img src="${logoUrl}" alt="" width="42" height="42" style="display:inline-block;width:42px;height:42px;vertical-align:middle;border:0"><span style="padding-left:8px;vertical-align:middle">JOKAFLIX</span></a></td>
            <td class="email-nav" align="right" valign="middle" style="font-size:12px;font-weight:700;letter-spacing:.5px;white-space:nowrap"><a href="${siteUrl}/movies" style="color:#f5dadd;text-decoration:none">DISCOVER</a><span style="padding:0 7px;color:#e50914">·</span><a href="${siteUrl}/time-based" style="color:#f5dadd;text-decoration:none">COMING SOON</a><span style="padding:0 7px;color:#e50914">·</span><a href="${siteUrl}/profile" style="color:#f5dadd;text-decoration:none">MY LIST</a></td>
          </tr></table>
        </td></tr>
        <tr><td class="email-pad" align="center" style="padding:34px 34px 30px;background:#16090c">
          <p style="margin:0 0 11px;color:#ff6872;font-size:12px;font-weight:800;letter-spacing:3px;text-transform:uppercase">${escapeHtml(eyebrow)}</p>
          <h1 class="email-title" style="margin:0;color:#fff;font-size:42px;line-height:1.08;font-weight:900;letter-spacing:-1.3px;text-align:center">${escapeHtml(title)}</h1>
          <div style="height:3px;width:54px;margin:18px auto 0;background:#e50914;font-size:0;line-height:0">&nbsp;</div>
        </td></tr>
        <tr><td style="padding:0;background:#101012"><img src="${safeHero}" alt="A JokaFlix story picked for your next watch" width="650" style="display:block;width:100%;max-width:650px;height:auto;border:0"></td></tr>
        <tr><td class="email-pad" style="padding:28px 34px 32px;background:#101012">
          <div style="color:#e5e0e1;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75">${safeBody}</div>
          ${code ? `<div style="margin:24px 0 4px;padding:18px 16px;border:1px solid rgba(229,9,20,.55);border-radius:10px;background:#190d10;color:#fff;text-align:center"><span style="display:block;margin-bottom:7px;color:#ff7b83;font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase">Your one-time code</span><strong style="font-family:Arial,Helvetica,sans-serif;font-size:34px;line-height:1.2;letter-spacing:10px;color:#fff">${escapeHtml(code)}</strong></div>` : ""}
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:24px"><tr><td align="center" bgcolor="#e50914" style="border-radius:6px"><a href="${escapeHtml(safeCta)}" style="display:inline-block;padding:14px 24px;color:#fff;text-decoration:none;font-size:14px;font-weight:800;letter-spacing:.3px">${escapeHtml(ctaLabel)}</a></td></tr></table>
        </td></tr>
        ${cardMarkup}
        <tr><td class="email-pad" style="padding:24px 34px 28px;background:#0b0b0d;border-top:1px solid #292326">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
            <td width="55%" valign="top" style="padding-right:16px"><strong style="display:block;margin-bottom:8px;color:#fff;font-size:13px">Made for your next movie night</strong><span style="color:#aaa;font-size:12px;line-height:1.6">Discover movies, series, and new releases picked for you.</span></td>
            <td width="45%" valign="top" align="right"><a href="${siteUrl}/movies" style="color:#ff737b;font-size:12px;text-decoration:none">Movies</a><br><a href="${siteUrl}/series" style="color:#ff737b;font-size:12px;text-decoration:none">Series</a><br><a href="${siteUrl}/profile" style="color:#ff737b;font-size:12px;text-decoration:none">Notification settings</a></td>
          </tr></table>
          <p style="margin:20px 0 0;color:#777;font-size:11px;line-height:1.6">${escapeHtml(footerNote)}</p>
          <p style="margin:10px 0 0;color:#777;font-size:11px">© ${new Date().getFullYear()} JokaFlix</p>
        </td></tr>
      </table>
    </td></tr></table>
  </body></html>`;

  const plainBody = bodyIsHtml ? body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : body;
  const text = [title, plainBody, code ? `Code: ${code}` : "", `${ctaLabel}: ${safeCta}`, cards.length ? `${sectionTitle || "Picks for you"}: ${cards.map((card) => card.title).join(", ")}` : ""].filter(Boolean).join("\n\n");
  return { html, text };
}

export function verificationEmailTemplate({ otp, email, type = "email-verification" }: VerificationEmailInput) {
  const title = type === "sign-in" ? "Your sign-in code is ready" : type === "forget-password" ? "Reset your JokaFlix password" : "Your screen is almost ready";
  const body = type === "sign-in"
    ? "Use this code to sign in and get back to your watchlist, ratings, and recommendations. It expires in 10 minutes."
    : type === "forget-password"
      ? "Use this code to reset your password and return to your JokaFlix account. It expires in 10 minutes."
      : "Use this code to verify your email and finish setting up your JokaFlix account. It expires in 10 minutes.";
  const ctaLabel = type === "forget-password" ? "Continue password reset" : type === "sign-in" ? "Continue to JokaFlix" : "Verify your email";
  const template = jokaEmailTemplate({
    eyebrow: type === "forget-password" ? "Account security" : type === "sign-in" ? "Secure sign-in" : "Welcome to JokaFlix",
    title,
    preview: `Your JokaFlix code is ${otp}. It expires in 10 minutes.`,
    body,
    ctaLabel,
    ctaUrl: type === "forget-password"
      ? appAssetUrl("/forgot-password")
      : type === "sign-in"
        ? appAssetUrl("/signin")
        : `${appAssetUrl("/verify-email")}${email ? `?email=${encodeURIComponent(email)}` : ""}`,
    heroImage: appAssetUrl(type === "forget-password" ? "/illustrations/auth-recovery.jpg" : "/illustrations/auth-verification.jpg"),
    code: otp,
    footerNote: "If you didn’t request this code, you can ignore this email. Never share your verification code with anyone.",
  });
  return template;
}

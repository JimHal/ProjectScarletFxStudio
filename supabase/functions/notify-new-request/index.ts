// =========================================================================
// Scarlet FX Studio — Edge Function "notify-new-request"
// Emails the studio when a new custom request is saved.
// Called by the database (see supabase/notify.sql), not by the website.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   GMAIL_APP_PASSWORD  the Google app password (same one as the SMTP settings)
//   NOTIFY_SECRET       random text, the same as in the database vault
// Function setting: "Verify JWT" must be OFF (the secret protects it instead).
// =========================================================================

import nodemailer from "npm:nodemailer@6";

const GMAIL_USER = "scarletfxstudio@gmail.com";
const NOTIFY_TO = "scarletfxstudio@gmail.com";
const SITE = "https://scarletfxstudio.com";

const PIECE: Record<string, string> = {
  prosthetic: "Prosthetic appliance", hair: "Wig / hair piece", fx: "Blood & wound FX",
  full: "Full character look", other: "Something else",
};
const CLIENT: Record<string, string> = {
  production: "Production company", cosplay: "Cosplayer", hobby: "Personal Project",
};

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const oneLine = (s: unknown) => String(s ?? "").replace(/[\r\n]+/g, " ").slice(0, 120);
const fmtDate = (s: string | null) => s
  ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T00:00:00Z` : s)
      .toLocaleDateString("en-IE", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Athens" })
  : "Not given";

const transport = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: { user: GMAIL_USER, pass: Deno.env.get("GMAIL_APP_PASSWORD") },
});

Deno.serve(async (req) => {
  const secret = Deno.env.get("NOTIFY_SECRET");
  if (req.method !== "POST" || !secret || req.headers.get("x-notify-secret") !== secret) {
    return new Response("Forbidden", { status: 403 });
  }

  const r = (await req.json().catch(() => ({})))?.record;
  if (!r?.id) return new Response("No record", { status: 400 });

  const rows: [string, string][] = [
    ["Client", CLIENT[r.client_type] ?? r.client_type],
    ["What", PIECE[r.piece_type] ?? r.piece_type],
    ["Email", r.email],
    ["Needed by", fmtDate(r.needed_by)],
    ["Product", r.product_id ?? "—"],
    ["Photos", String(r.photos?.length ?? 0)],
    ["Account", r.user_id ? "Signed-in client" : "Guest (no account)"],
  ];

  const subject = `New custom request: ${oneLine(r.name)} (${PIECE[r.piece_type] ?? r.piece_type})`;
  const text = [
    `New custom request from ${r.name}`, "",
    ...rows.map(([k, v]) => `${k}: ${v}`), "",
    r.message, "",
    `Open the admin page: ${SITE}/#/admin`,
    "Reply to this email to answer the client directly.",
  ].join("\n");
  const html = `
    <div style="font-family:Arial,sans-serif;font-size:15px;color:#222;max-width:600px">
      <h2 style="color:#d3203a;margin:0 0 16px">New custom request from ${esc(r.name)}</h2>
      <table style="border-collapse:collapse;margin-bottom:18px">
        ${rows.map(([k, v]) => `<tr><td style="padding:4px 18px 4px 0;color:#777">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join("")}
      </table>
      <p style="white-space:pre-wrap;background:#f6f3f1;padding:14px 16px;border-radius:4px">${esc(r.message)}</p>
      <p><a href="${SITE}/#/admin" style="color:#d3203a">Open the admin page</a>${r.photos?.length ? " to see the photos" : ""}.</p>
      <p style="color:#777;font-size:13px">Reply to this email to answer ${esc(r.name)} directly.</p>
    </div>`;

  try {
    await transport.sendMail({
      from: `"Scarlet FX Studio website" <${GMAIL_USER}>`,
      to: NOTIFY_TO,
      replyTo: { name: oneLine(r.name), address: oneLine(r.email) },
      subject, text, html,
    });
  } catch (err) {
    console.error("Sending failed:", err);
    return new Response("Email failed", { status: 500 });
  }
  return new Response("ok");
});

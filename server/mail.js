/**
 * Sends email through the info@ mailbox (Truehost SMTP), so messages come
 * from the same address students already see. Server only.
 *
 * For local testing, leave SMTP_HOST unset and set MAIL_DEV_DIR: each email
 * is then saved there as a .eml file instead of being sent.
 */
import nodemailer from "nodemailer";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

let transport;

function getTransport() {
  if (transport) return transport;
  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT || 465);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  } else if (process.env.MAIL_DEV_DIR) {
    transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" });
  } else {
    throw new Error("Email is not set up: SMTP_HOST is missing");
  }
  return transport;
}

export async function sendMail({ to, subject, text, html, attachments }) {
  const from = process.env.MAIL_FROM || `Virtually Handled Co. <${process.env.SMTP_USER || "info@virtuallyhandledco.com"}>`;
  const info = await getTransport().sendMail({ from, to, subject, text, html, attachments });
  if (!process.env.SMTP_HOST && process.env.MAIL_DEV_DIR) {
    await mkdir(process.env.MAIL_DEV_DIR, { recursive: true });
    const file = join(process.env.MAIL_DEV_DIR, `${Date.now()}-${String(to).replace(/[^a-z0-9@.]/gi, "_")}.eml`);
    await writeFile(file, info.message);
  }
  return info;
}

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Simple branded email layout: paragraphs plus an optional button. */
export function emailHtml({ paragraphs, button }) {
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px;line-height:1.6">${esc(p)}</p>`).join("");
  const cta = button
    ? `<p style="margin:24px 0"><a href="${esc(button.href)}" style="display:inline-block;background:#E1262D;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:999px">${esc(button.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f7f3ec;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#1A1A1A">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;border-top:4px solid #E1262D">
${body}${cta}
<p style="margin:24px 0 0;color:#57524a;font-size:14px">Virtually Handled Co.<br>info@virtuallyhandledco.com</p>
</div></body></html>`;
}

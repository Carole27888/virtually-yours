/** Small helpers for the API functions in /api. Server only. */
import { createHash, timingSafeEqual } from "node:crypto";

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

export const fail = (message, status = 400) => json({ error: message }, status);

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function getCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

/** Compares two secrets without leaking their length or content through timing. */
export function safeEqual(a, b) {
  const ha = createHash("sha256").update(String(a ?? "")).digest();
  const hb = createHash("sha256").update(String(b ?? "")).digest();
  return timingSafeEqual(ha, hb) && a != null && b != null && String(a).length > 0;
}

/** The public website address, no trailing slash. */
export const siteUrl = () => (process.env.SITE_URL || "https://www.virtuallyhandledco.com").replace(/\/$/, "");

export const CERT_ID_RE = /^VH-\d{4}-\d{4,}$/;
export const normaliseCertId = (id) => String(id || "").trim().toUpperCase();

/**
 * Admin sign-in for /admin. There is one admin: whoever knows
 * ADMIN_PASSWORD. A signed, http-only cookie keeps them signed in for 12 hours.
 */
import { createHmac } from "node:crypto";
import { getCookie, safeEqual } from "./http.js";

const COOKIE = "vh_admin";
const HOURS = 12;

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("ADMIN_SESSION_SECRET must be set (at least 32 characters)");
  return s;
}

const sign = (value) => createHmac("sha256", secret()).update(value).digest("base64url");

export function passwordMatches(password) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || expected.length < 12) throw new Error("ADMIN_PASSWORD must be set (at least 12 characters)");
  return safeEqual(password, expected);
}

const secure = () => (process.env.NODE_ENV === "development" ? "" : " Secure;");

export function sessionCookie() {
  const expires = String(Date.now() + HOURS * 3600 * 1000);
  return `${COOKIE}=${expires}.${sign(expires)}; Path=/api/admin; HttpOnly;${secure()} SameSite=Strict; Max-Age=${HOURS * 3600}`;
}

export const clearCookie = () => `${COOKIE}=; Path=/api/admin; HttpOnly;${secure()} SameSite=Strict; Max-Age=0`;

export function isAdmin(request) {
  const value = getCookie(request, COOKIE);
  if (!value) return false;
  const [expires, sig] = value.split(".");
  if (!expires || !sig || !safeEqual(sig, sign(expires))) return false;
  return Number(expires) > Date.now();
}

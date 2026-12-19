/**
 * Receives each final exam submission from the Google Forms quiz
 * (its Apps Script posts here). Stores the attempt, pass or fail, and
 * emails the student their result. Certificates are issued from /admin.
 *
 * Needs EXAM_WEBHOOK_SECRET: the same value saved in the quiz's Apps Script.
 */
import { db, getSettings } from "../server/db.js";
import { fail, json, readJson, safeEqual } from "../server/http.js";
import { emailExamResult } from "../server/certificates.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request) {
  const secret = process.env.EXAM_WEBHOOK_SECRET;
  const auth = request.headers.get("authorization") || "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) return fail("Unauthorized", 401);

  const body = await readJson(request);
  const responseId = String(body?.responseId || "").slice(0, 200);
  const email = String(body?.email || "").trim().toLowerCase();
  const fullName = String(body?.fullName || "").normalize("NFC").replace(/\s+/g, " ").trim().slice(0, 80);
  const score = Number(body?.score);
  const maxScore = Number(body?.maxScore);
  const submittedAt = new Date(body?.submittedAt || Date.now());

  if (!responseId) return fail("responseId is required");
  if (!EMAIL_RE.test(email)) return fail("A valid email is required");
  if (fullName.length < 2) return fail("fullName is required");
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore)
    return fail("score and maxScore must be numbers, with 0 <= score <= maxScore");
  if (Number.isNaN(submittedAt.getTime())) return fail("submittedAt is not a valid date");

  const sql = db();
  const settings = await getSettings();
  const percent = Math.round((score / maxScore) * 10000) / 100;
  const passed = percent >= settings.passMark;

  const [attempt] = await sql`
    insert into exam_attempts
      (response_id, email, full_name, name_confirmed, score, max_score, percent, pass_mark, passed, cohort, submitted_at)
    values
      (${responseId}, ${email}, ${fullName}, ${Boolean(body?.nameConfirmed)}, ${score}, ${maxScore}, ${percent},
       ${settings.passMark}, ${passed}, ${settings.cohort}, ${submittedAt})
    on conflict (response_id) do nothing
    returning *`;

  if (!attempt) return json({ ok: true, duplicate: true });

  let emailed = true;
  try {
    await emailExamResult(attempt, typeof body?.retakeUrl === "string" ? body.retakeUrl : "");
  } catch (err) {
    emailed = false;
    console.error("Result email failed:", err.message);
  }
  return json({ ok: true, passed, percent, emailed });
}

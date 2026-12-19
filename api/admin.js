/**
 * Admin API for /admin. Every action needs the admin session cookie,
 * except signing in.
 *
 * GET  ?op=data            certificates, approvals waiting, attempts, settings
 * GET  ?op=pdf&id=VH-...   download any certificate
 * POST ?op=login           { password }
 * POST ?op=logout
 * POST ?op=issue           { attemptId, fullName }   create + email certificate
 * POST ?op=dismiss         { attemptId }             hide from the approval list
 * POST ?op=rename          { id, fullName }          reissue with a corrected name (+ email)
 * POST ?op=revoke          { id, reason }
 * POST ?op=restore         { id }
 * POST ?op=resend          { id }
 * POST ?op=settings        { passMark, cohort, courseName }
 */
import { db, getSettings } from "../server/db.js";
import { fail, json, readJson } from "../server/http.js";
import { clearCookie, isAdmin, passwordMatches, sessionCookie } from "../server/auth.js";
import {
  UserError,
  emailCertificate,
  issueCertificate,
  pdfFilename,
  pdfFor,
  renameCertificate,
  setRevoked,
} from "../server/certificates.js";

const op = (request) => new URL(request.url).searchParams.get("op");

export async function GET(request) {
  if (!isAdmin(request)) return fail("Please sign in.", 401);
  const sql = db();

  if (op(request) === "pdf") {
    const id = new URL(request.url).searchParams.get("id");
    const [cert] = await sql`select * from certificates where id = ${id}`;
    if (!cert) return fail("Certificate not found.", 404);
    return new Response(await pdfFor(cert), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${pdfFilename(cert)}"`,
        "cache-control": "private, no-store",
      },
    });
  }

  const [settings, certificates, pending, attempts] = await Promise.all([
    getSettings(),
    sql`select id, email, full_name, course, cohort, completed_on, score_percent, status, revoked_reason,
               name_history, emailed_at, issued_at, attempt_id
        from certificates order by issued_at desc`,
    sql`select a.* from exam_attempts a
        where a.passed and not a.dismissed
          and not exists (select 1 from certificates c where c.attempt_id = a.id)
          and not exists (select 1 from certificates c where lower(c.email) = lower(a.email) and c.status = 'valid')
        order by a.submitted_at`,
    sql`select * from exam_attempts order by submitted_at desc limit 500`,
  ]);
  return json({ settings, certificates, pending, attempts });
}

export async function POST(request) {
  const action = op(request);

  if (action === "login") {
    const body = await readJson(request);
    // A short pause makes guessing the password slow.
    await new Promise((r) => setTimeout(r, 600));
    if (!passwordMatches(body?.password)) return fail("That password is not right.", 401);
    return json({ ok: true }, 200, { "set-cookie": sessionCookie() });
  }
  if (action === "logout") return json({ ok: true }, 200, { "set-cookie": clearCookie() });

  if (!isAdmin(request)) return fail("Please sign in.", 401);
  // Only accept requests made by the admin page itself.
  if (!(request.headers.get("content-type") || "").includes("application/json")) return fail("Bad request.");
  const body = (await readJson(request)) || {};
  const sql = db();

  try {
    switch (action) {
      case "issue": {
        const cert = await issueCertificate(Number(body.attemptId), body.fullName);
        return json({ ok: true, certificate: cert, emailed: await tryEmail(cert) });
      }
      case "dismiss": {
        await sql`update exam_attempts set dismissed = true where id = ${Number(body.attemptId)}`;
        return json({ ok: true });
      }
      case "rename": {
        const cert = await renameCertificate(body.id, body.fullName);
        return json({ ok: true, certificate: cert, emailed: await tryEmail(cert, { corrected: true }) });
      }
      case "revoke":
        return json({ ok: true, certificate: await setRevoked(body.id, true, body.reason) });
      case "restore":
        return json({ ok: true, certificate: await setRevoked(body.id, false) });
      case "resend": {
        const [cert] = await sql`select * from certificates where id = ${body.id}`;
        if (!cert) throw new UserError("Certificate not found.", 404);
        if (cert.status !== "valid") throw new UserError("Restore this certificate before sending it.");
        await emailCertificate(cert);
        return json({ ok: true, emailed: true });
      }
      case "settings": {
        const passMark = Number(body.passMark);
        if (!Number.isFinite(passMark) || passMark < 1 || passMark > 100) throw new UserError("Pass mark must be between 1 and 100.");
        const cohort = String(body.cohort || "").trim().slice(0, 60);
        const courseName = String(body.courseName || "").trim().slice(0, 80);
        if (!cohort || !courseName) throw new UserError("Cohort and course name are required.");
        await sql`
          insert into settings (key, value) values
            ('pass_mark', ${String(passMark)}), ('cohort', ${cohort}), ('course_name', ${courseName})
          on conflict (key) do update set value = excluded.value`;
        return json({ ok: true, settings: await getSettings() });
      }
      default:
        return fail("Unknown action.", 404);
    }
  } catch (err) {
    if (err instanceof UserError) return fail(err.message, err.status);
    console.error(`Admin ${action} failed:`, err);
    return fail("Something went wrong. Please try again.", 500);
  }
}

/** Sends the certificate email, but never undoes the certificate if email fails. */
async function tryEmail(cert, options) {
  try {
    await emailCertificate(cert, options);
    return true;
  } catch (err) {
    console.error("Certificate email failed:", err.message);
    return false;
  }
}

/**
 * Certificates: issuing, renaming, revoking and emailing. Server only.
 *
 * A certificate can only be created from a stored, passing exam attempt.
 * Attempts only arrive from the Google Forms quiz (api/exam-attempt.js),
 * which signs each one with EXAM_WEBHOOK_SECRET.
 */
import { randomBytes } from "node:crypto";
import { db, getSettings } from "./db.js";
import { certificatePdf, formatDate } from "./certificate-pdf.js";
import { emailHtml, sendMail } from "./mail.js";
import { siteUrl } from "./http.js";

export class UserError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export const verifyUrl = (id) => `${siteUrl()}/verify/${id}`;
export const downloadUrl = (token) => `${siteUrl()}/api/certificate-pdf?token=${token}`;
const isoDate = (d) => (d instanceof Date ? d.toISOString() : String(d)).slice(0, 10);

/** Letters (any language), spaces, hyphens, apostrophes and full stops. */
export function cleanName(raw) {
  const name = String(raw ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 80) throw new UserError("Please give a full name between 2 and 80 characters.");
  if (!/^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u.test(name)) {
    throw new UserError("Names can only contain letters, spaces, hyphens, apostrophes and full stops.");
  }
  return name;
}

export const pdfFor = (cert) =>
  certificatePdf({
    id: cert.id,
    fullName: cert.full_name,
    course: cert.course,
    cohort: cert.cohort,
    completedOn: isoDate(cert.completed_on),
    verifyUrl: verifyUrl(cert.id),
  });

export const pdfFilename = (cert) =>
  `Certificate-${cert.id}-${cert.full_name.normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "")}.pdf`;

/** Creates a certificate from a passing attempt. Optionally with a corrected name. */
export async function issueCertificate(attemptId, fullName) {
  return db().begin(async (tx) => {
    const [a] = await tx`select * from exam_attempts where id = ${attemptId} for update`;
    if (!a) throw new UserError("Exam attempt not found.", 404);
    if (!a.passed) throw new UserError("This attempt did not pass, so no certificate can be issued.");
    const [same] = await tx`select id from certificates where attempt_id = ${a.id}`;
    if (same) throw new UserError(`A certificate was already issued for this attempt (${same.id}).`, 409);
    const [other] = await tx`
      select id from certificates where lower(email) = lower(${a.email}) and status = 'valid'`;
    if (other) throw new UserError(`This student already has a valid certificate (${other.id}).`, 409);

    const name = cleanName(fullName || a.full_name);
    const { courseName } = await getSettings(tx);
    const [{ completed_on }] = await tx`
      select (${a.submitted_at}::timestamptz at time zone 'Africa/Nairobi')::date as completed_on`;
    const year = Number(isoDate(completed_on).slice(0, 4));
    const [{ id }] = await tx`select next_certificate_id(${year}) as id`;
    const [cert] = await tx`
      insert into certificates
        (id, attempt_id, email, full_name, course, cohort, completed_on, score_percent, download_token)
      values
        (${id}, ${a.id}, ${a.email}, ${name}, ${courseName}, ${a.cohort}, ${completed_on},
         ${a.percent}, ${randomBytes(24).toString("base64url")})
      returning *`;
    return cert;
  });
}

/** Corrects the name on a certificate. The ID stays the same; the old name is kept in its history. */
export async function renameCertificate(id, fullName) {
  const name = cleanName(fullName);
  const [cert] = await db()`
    update certificates set
      name_history = name_history || jsonb_build_array(jsonb_build_object('name', full_name, 'changed_at', now())),
      full_name = ${name},
      updated_at = now()
    where id = ${id} and full_name <> ${name}
    returning *`;
  if (!cert) throw new UserError("Certificate not found, or the name is unchanged.", 404);
  return cert;
}

export async function setRevoked(id, revoked, reason = "") {
  const [cert] = revoked
    ? await db()`
        update certificates set status = 'revoked', revoked_reason = ${String(reason).slice(0, 300) || null},
          revoked_at = now(), updated_at = now()
        where id = ${id} returning *`
    : await db()`
        update certificates set status = 'valid', revoked_reason = null, revoked_at = null, updated_at = now()
        where id = ${id} returning *`;
  if (!cert) throw new UserError("Certificate not found.", 404);
  return cert;
}

/** Emails the student their certificate (PDF attached, plus a download link). */
export async function emailCertificate(cert, { corrected = false } = {}) {
  const pdf = await pdfFor(cert);
  const first = cert.full_name.split(" ")[0];
  const paragraphs = corrected
    ? [
        `Hi ${first},`,
        `Here is your corrected certificate for the ${cert.course}. It replaces the one we sent before, and the certificate ID stays the same: ${cert.id}.`,
        "Your certificate is attached, and you can download it again at any time with the button below.",
      ]
    : [
        `Congratulations, ${first}!`,
        `You passed the final exam of the ${cert.course} (${cert.cohort} cohort), and your certificate is attached.`,
        `Your certificate ID is ${cert.id}. Anyone can check it is genuine at ${verifyUrl(cert.id)}, and the QR code on the certificate links there too.`,
        "Add it to your LinkedIn profile and your portfolio, and keep this email: you can download your certificate again at any time with the button below.",
      ];
  await sendMail({
    to: cert.email,
    subject: corrected
      ? `Your corrected certificate (${cert.id})`
      : `Your Virtually Handled Co. certificate (${cert.id})`,
    text: [...paragraphs, `Download your certificate: ${downloadUrl(cert.download_token)}`, "Virtually Handled Co."].join("\n\n"),
    html: emailHtml({ paragraphs, button: { label: "Download my certificate", href: downloadUrl(cert.download_token) } }),
    attachments: [{ filename: pdfFilename(cert), content: Buffer.from(pdf), contentType: "application/pdf" }],
  });
  await db()`update certificates set emailed_at = now() where id = ${cert.id}`;
}

/** Tells the student their exam result straight after they submit. */
export async function emailExamResult(attempt, retakeUrl) {
  const first = attempt.full_name.split(" ")[0];
  const pct = Math.round(Number(attempt.percent));
  const paragraphs = attempt.passed
    ? [
        `Well done, ${first}!`,
        `You scored ${pct}% in the final exam and passed. The pass mark is ${Number(attempt.pass_mark)}%.`,
        `We will check your details and send your certificate to this email address, with the name: ${attempt.full_name}. If that name is not right, reply to this email before then.`,
      ]
    : [
        `Hi ${first}, thank you for sitting the final exam.`,
        `You scored ${pct}%. The pass mark is ${Number(attempt.pass_mark)}%, so you have not passed this time.`,
        "That is okay: you can go over the modules again and retake the exam. Every attempt is saved, and once you pass, we will send you your certificate.",
      ];
  const button = !attempt.passed && retakeUrl ? { label: "Retake the exam", href: retakeUrl } : null;
  await sendMail({
    to: attempt.email,
    subject: attempt.passed ? "You passed the final exam" : "Your final exam result",
    text: [...paragraphs, ...(button ? [`Retake the exam: ${retakeUrl}`] : []), "Virtually Handled Co."].join("\n\n"),
    html: emailHtml({ paragraphs, button }),
  });
}

/** What the public verification page may show. Nothing else about the student. */
export const publicView = (cert) => ({
  found: true,
  status: cert.status,
  id: cert.id,
  fullName: cert.full_name,
  course: cert.course,
  cohort: cert.cohort,
  completedOn: isoDate(cert.completed_on),
  completedOnText: formatDate(isoDate(cert.completed_on)),
});

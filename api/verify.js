/**
 * Public certificate check: GET /api/verify?id=VH-2027-0014
 * Returns only what the verification page shows (name, course, cohort,
 * completion date, ID and status). Never the email, score or anything else.
 */
import { db } from "../server/db.js";
import { CERT_ID_RE, fail, json, normaliseCertId } from "../server/http.js";
import { publicView } from "../server/certificates.js";

export async function GET(request) {
  const id = normaliseCertId(new URL(request.url).searchParams.get("id"));
  if (!CERT_ID_RE.test(id)) return json({ found: false, id });
  try {
    const [cert] = await db()`select * from certificates where id = ${id}`;
    return json(cert ? publicView(cert) : { found: false, id });
  } catch (err) {
    console.error("Verify failed:", err.message);
    return fail("Verification is not available right now. Please try again later.", 503);
  }
}

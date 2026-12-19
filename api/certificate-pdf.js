/**
 * Student download: GET /api/certificate-pdf?token=...
 * The token is a long random secret that is only sent to the student
 * (in their certificate email), so only they can download their PDF.
 */
import { db } from "../server/db.js";
import { fail } from "../server/http.js";
import { pdfFilename, pdfFor } from "../server/certificates.js";

export async function GET(request) {
  const token = new URL(request.url).searchParams.get("token") || "";
  if (!/^[\w-]{20,64}$/.test(token)) return fail("This download link is not valid.", 404);
  const [cert] = await db()`select * from certificates where download_token = ${token}`;
  if (!cert) return fail("This download link is not valid.", 404);
  if (cert.status !== "valid") return fail("This certificate has been revoked. Please contact info@virtuallyhandledco.com.", 410);

  const pdf = await pdfFor(cert);
  return new Response(pdf, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${pdfFilename(cert)}"`,
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
}

/**
 * Serves /verify/VH-2027-0014 (see "rewrites" in vercel.json).
 *
 * Takes the prerendered /verify page and gives it this certificate's
 * title and description, so a shared link shows a proper preview on
 * WhatsApp and LinkedIn. The page itself then loads the result in the
 * browser. Individual certificate pages are kept out of Google.
 */
import { db } from "../server/db.js";
import { CERT_ID_RE, normaliseCertId } from "../server/http.js";

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function setMeta(html, attr, key, value) {
  const re = new RegExp(`<meta ${attr}="${key}" content="[^"]*"\\s*/?>`);
  const tag = `<meta ${attr}="${key}" content="${esc(value)}" />`;
  return re.test(html) ? html.replace(re, tag) : html.replace("</head>", `  ${tag}\n  </head>`);
}

export async function GET(request) {
  const url = new URL(request.url);
  const id = normaliseCertId(url.searchParams.get("id"));
  const pageUrl = `${url.origin}/verify/${encodeURIComponent(id)}`;

  let title = "Certificate not found | Virtually Handled Co";
  let description = "We could not find a Virtually Handled Co. certificate with this ID.";
  if (CERT_ID_RE.test(id)) {
    try {
      const [cert] = await db()`select full_name, course, cohort, status from certificates where id = ${id}`;
      if (cert?.status === "valid") {
        title = `${cert.full_name}: verified certificate | Virtually Handled Co`;
        description = `${cert.full_name} completed the ${cert.course} (${cert.cohort} cohort) at Virtually Handled Co. Certificate ID ${id}.`;
      } else if (cert) {
        title = `Certificate ${id} has been revoked | Virtually Handled Co`;
        description = `Certificate ${id} is no longer valid.`;
      }
    } catch (err) {
      console.error("Verify page lookup failed:", err.message);
      title = `Verify certificate ${id} | Virtually Handled Co`;
      description = "Check a Virtually Handled Co. VA Training certificate.";
    }
  }

  const res = await fetch(`${url.origin}/verify`, { headers: { accept: "text/html" } });
  if (!res.ok) return Response.redirect(`${url.origin}/verify?id=${encodeURIComponent(id)}`, 302);
  let html = await res.text();

  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  html = html.replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(pageUrl)}" />`);
  html = setMeta(html, "name", "robots", "noindex");
  html = setMeta(html, "name", "description", description);
  html = setMeta(html, "property", "og:title", title);
  html = setMeta(html, "property", "og:description", description);
  html = setMeta(html, "property", "og:url", pageUrl);
  html = setMeta(html, "name", "twitter:title", title);
  html = setMeta(html, "name", "twitter:description", description);
  // The browser draws this page itself (the prerendered content is the search page).
  html = html.replace(/<div id="root">[\s\S]*<\/div>(\s*<\/body>)/, '<div id="root"></div>$1');

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=60",
      "x-robots-tag": "noindex",
    },
  });
}

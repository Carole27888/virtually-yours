/**
 * Draws the certificate as a landscape A4 PDF. Server only.
 *
 * To add a handwritten signature, save it as server/assets/signature.png
 * (transparent background, about 600 x 200 px). It is drawn above the
 * signature line when present.
 */
import { readFileSync, existsSync } from "node:fs";
import { PDFDocument, rgb, popGraphicsState, pushGraphicsState, setCharacterSpacing } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import QRCode from "qrcode";

// Listed one by one (not built from a variable) so Vercel bundles each file.
const ASSETS = {
  "playfair-display-latin-400-normal.woff": new URL("./assets/playfair-display-latin-400-normal.woff", import.meta.url),
  "playfair-display-latin-600-italic.woff": new URL("./assets/playfair-display-latin-600-italic.woff", import.meta.url),
  "playfair-display-latin-ext-600-italic.woff": new URL("./assets/playfair-display-latin-ext-600-italic.woff", import.meta.url),
  "inter-latin-400-normal.woff": new URL("./assets/inter-latin-400-normal.woff", import.meta.url),
  "inter-latin-600-normal.woff": new URL("./assets/inter-latin-600-normal.woff", import.meta.url),
  "logo.png": new URL("./assets/logo.png", import.meta.url),
  "signature.png": new URL("./assets/signature.png", import.meta.url),
};
const asset = (name) => ASSETS[name];
const read = (name) => readFileSync(asset(name));

const RED = rgb(225 / 255, 38 / 255, 45 / 255); // #E1262D
const BLACK = rgb(26 / 255, 26 / 255, 26 / 255); // #1A1A1A
const GREY = rgb(87 / 255, 82 / 255, 74 / 255);
const LINE = rgb(207 / 255, 199 / 255, 185 / 255);
const PAPER = rgb(251 / 255, 249 / 255, 245 / 255);

const W = 841.89; // A4 landscape, in points
const H = 595.28;

export const formatDate = (date) =>
  new Date(`${String(date).slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/**
 * cert: { id, fullName, course, cohort, completedOn (YYYY-MM-DD), verifyUrl }
 * Returns the PDF as a Uint8Array.
 */
export async function certificatePdf(cert) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`Certificate of Completion ${cert.id}`);
  doc.setAuthor("Virtually Handled Co.");
  doc.setSubject(`${cert.course}: ${cert.fullName}`);
  doc.setCreator("Virtually Handled Co.");

  const embed = (name) => doc.embedFont(read(name), { subset: true });
  const serif = await embed("playfair-display-latin-400-normal.woff");
  const nameLatin = await embed("playfair-display-latin-600-italic.woff");
  const nameExt = await embed("playfair-display-latin-ext-600-italic.woff");
  const sans = await embed("inter-latin-400-normal.woff");
  const sansBold = await embed("inter-latin-600-normal.woff");

  const page = doc.addPage([W, H]);

  // Measure and draw, with optional letter spacing.
  const width = (text, font, size, spacing = 0) =>
    font.widthOfTextAtSize(text, size) + spacing * Math.max(0, [...text].length - 1);
  function text(str, { font, size, color = BLACK, y, x, align = "center", spacing = 0 }) {
    const w = width(str, font, size, spacing);
    const left = align === "center" ? (x ?? W / 2) - w / 2 : align === "right" ? x - w : x;
    if (spacing) {
      page.pushOperators(pushGraphicsState(), setCharacterSpacing(spacing));
      page.drawText(str, { x: left, y, size, font, color });
      page.pushOperators(popGraphicsState());
    } else {
      page.drawText(str, { x: left, y, size, font, color });
    }
    return w;
  }

  // Background and frame.
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
  page.drawRectangle({ x: 22, y: 22, width: W - 44, height: H - 44, borderColor: BLACK, borderWidth: 1.5 });
  page.drawRectangle({ x: 30, y: 30, width: W - 60, height: H - 60, borderColor: RED, borderWidth: 0.6 });
  // Red corner accents, echoing the logo's angles.
  for (const [cx, cy, dx, dy] of [
    [30, H - 30, 1, -1],
    [W - 30, H - 30, -1, -1],
    [30, 30, 1, 1],
    [W - 30, 30, -1, 1],
  ]) {
    page.drawLine({ start: { x: cx, y: cy }, end: { x: cx + 46 * dx, y: cy }, thickness: 3, color: RED });
    page.drawLine({ start: { x: cx, y: cy }, end: { x: cx, y: cy + 46 * dy }, thickness: 3, color: RED });
  }

  // Logo and agency name.
  const logo = await doc.embedPng(read("logo.png"));
  const logoH = 50;
  const logoW = (logo.width / logo.height) * logoH;
  page.drawImage(logo, { x: W / 2 - logoW / 2, y: H - 62 - logoH, width: logoW, height: logoH });
  text("VIRTUALLY HANDLED CO.", { font: sansBold, size: 9, y: H - 128, spacing: 2.6 });

  // Title.
  text("Certificate of Completion", { font: serif, size: 40, y: H - 190 });
  page.drawLine({ start: { x: W / 2 - 30, y: H - 208 }, end: { x: W / 2 + 30, y: H - 208 }, thickness: 1.5, color: RED });

  text("THIS CERTIFIES THAT", { font: sans, size: 9.5, color: GREY, y: H - 238, spacing: 2 });

  // Student name: largest size that fits, using the extended font for
  // letters like ũ or ğ, and a plain letter as a last resort.
  const nameRuns = splitRuns(cert.fullName, [nameLatin, nameExt]);
  const runsWidth = (size) => nameRuns.reduce((sum, r) => sum + r.font.widthOfTextAtSize(r.text, size), 0);
  let nameSize = 46;
  while (nameSize > 22 && runsWidth(nameSize) > 600) nameSize -= 1;
  let nx = W / 2 - runsWidth(nameSize) / 2;
  const nameY = H - 296;
  for (const r of nameRuns) {
    page.drawText(r.text, { x: nx, y: nameY, size: nameSize, font: r.font, color: BLACK });
    nx += r.font.widthOfTextAtSize(r.text, nameSize);
  }
  page.drawLine({ start: { x: W / 2 - 220, y: nameY - 16 }, end: { x: W / 2 + 220, y: nameY - 16 }, thickness: 0.75, color: LINE });

  text("has successfully completed the", { font: sans, size: 12, color: GREY, y: H - 344 });
  text(cert.course, { font: sansBold, size: 17, y: H - 370 });
  text(`Cohort: ${cert.cohort}`, { font: sans, size: 11, color: GREY, y: H - 392 });

  // Bottom row: signature (left), date (centre), verification (right).
  const lineY = 112;
  const sigX = 92;
  const sigW = 190;
  if (existsSync(asset("signature.png"))) {
    const sig = await doc.embedPng(read("signature.png"));
    const sh = 44;
    const sw = Math.min(sigW, (sig.width / sig.height) * sh);
    page.drawImage(sig, { x: sigX + sigW / 2 - sw / 2, y: lineY + 4, width: sw, height: sh });
  }
  page.drawLine({ start: { x: sigX, y: lineY }, end: { x: sigX + sigW, y: lineY }, thickness: 0.75, color: BLACK });
  text("Carole Mutemi", { font: sansBold, size: 11, x: sigX + sigW / 2, y: lineY - 17 });
  text("Founder, Virtually Handled Co", { font: sans, size: 9.5, color: GREY, x: sigX + sigW / 2, y: lineY - 31 });

  const dateX = W / 2;
  text(formatDate(cert.completedOn), { font: sansBold, size: 12, x: dateX, y: lineY + 8 });
  page.drawLine({ start: { x: dateX - 85, y: lineY }, end: { x: dateX + 85, y: lineY }, thickness: 0.75, color: BLACK });
  text("Date of completion", { font: sans, size: 9.5, color: GREY, x: dateX, y: lineY - 17 });

  const qrSize = 74;
  const qrX = W - 92 - qrSize;
  const qrY = 62;
  const qrPng = await QRCode.toBuffer(cert.verifyUrl, {
    type: "png",
    margin: 0,
    width: 360,
    errorCorrectionLevel: "M",
    color: { dark: "#1A1A1AFF", light: "#FBF9F5FF" },
  });
  page.drawImage(await doc.embedPng(qrPng), { x: qrX, y: qrY, width: qrSize, height: qrSize });
  const tx = qrX - 12;
  text("CERTIFICATE ID", { font: sans, size: 7.5, color: GREY, x: tx, y: qrY + 52, align: "right", spacing: 1.2 });
  text(cert.id, { font: sansBold, size: 12, x: tx, y: qrY + 35, align: "right" });
  text("Scan or visit", { font: sans, size: 8, color: GREY, x: tx, y: qrY + 16, align: "right" });
  text(cert.verifyUrl.replace(/^https?:\/\/(www\.)?/, ""), { font: sans, size: 8, color: RED, x: tx, y: qrY + 5, align: "right" });

  return doc.save();
}

/** Splits text into runs drawable by the first font that has each letter. */
function splitRuns(str, fonts) {
  const has = (font, ch) => font.embedder.font.hasGlyphForCodePoint(ch.codePointAt(0));
  const runs = [];
  for (const raw of [...String(str).normalize("NFC")]) {
    let ch = raw;
    let font = fonts.find((f) => has(f, ch));
    if (!font) {
      // Drop accents the fonts cannot draw (keeps the base letter).
      ch = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      font = fonts.find((f) => [...ch].every((c) => has(f, c))) || fonts[0];
      if (!ch) continue;
    }
    const last = runs[runs.length - 1];
    if (last && last.font === font) last.text += ch;
    else runs.push({ font, text: ch });
  }
  return runs;
}

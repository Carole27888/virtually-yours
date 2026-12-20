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
  "playfair-display-latin-700-normal.woff": new URL("./assets/playfair-display-latin-700-normal.woff", import.meta.url),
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
  const serifBold = await embed("playfair-display-latin-700-normal.woff");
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

  // Background, angled corners (echoing the logo) and frame.
  // drawSvgPath with x 0, y H uses top-left coordinates, like SVG.
  const svg = (path, opts) => page.drawSvgPath(path, { x: 0, y: H, ...opts });
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
  svg(`M0 0 H150 L0 150 Z`, { color: BLACK });
  svg(`M164 0 H178 L0 178 V164 Z`, { color: RED });
  svg(`M${W} ${H} H${W - 150} L${W} ${H - 150} Z`, { color: BLACK });
  svg(`M${W - 164} ${H} H${W - 178} L${W} ${H - 178} V${H - 164} Z`, { color: RED });
  page.drawRectangle({ x: 28, y: 28, width: W - 56, height: H - 56, borderColor: BLACK, borderWidth: 0.8 });
  page.drawRectangle({ x: 34, y: 34, width: W - 68, height: H - 68, borderColor: RED, borderWidth: 0.5 });

  // Faint logo watermark behind the text.
  const logo = await doc.embedPng(read("logo.png"));
  const markH = 300;
  const markW = (logo.width / logo.height) * markH;
  page.drawImage(logo, { x: W / 2 - markW / 2, y: H / 2 - markH / 2 - 20, width: markW, height: markH, opacity: 0.04 });

  // Logo and agency name.
  const logoH = 46;
  const logoW = (logo.width / logo.height) * logoH;
  page.drawImage(logo, { x: W / 2 - logoW / 2, y: H - 58 - logoH, width: logoW, height: logoH });
  text("VIRTUALLY HANDLED CO.", { font: sansBold, size: 9, y: H - 120, spacing: 2.6 });

  // Title.
  text("CERTIFICATE", { font: serifBold, size: 44, y: H - 176, spacing: 7 });
  const sub = "OF COMPLETION";
  const subW = width(sub, sansBold, 11, 4.5);
  text(sub, { font: sansBold, size: 11, color: RED, y: H - 200, spacing: 4.5 });
  for (const dir of [-1, 1]) {
    const x0 = W / 2 + dir * (subW / 2 + 14);
    page.drawLine({ start: { x: x0, y: H - 196 }, end: { x: x0 + dir * 60, y: H - 196 }, thickness: 0.8, color: RED });
  }

  text("THIS IS PROUDLY PRESENTED TO", { font: sansBold, size: 9.5, color: GREY, y: H - 238, spacing: 2 });

  // Student name: largest size that fits, using the extended font for
  // letters like ũ or ğ, and a plain letter as a last resort.
  const nameRuns = splitRuns(cert.fullName, [nameLatin, nameExt]);
  const runsWidth = (size) => nameRuns.reduce((sum, r) => sum + r.font.widthOfTextAtSize(r.text, size), 0);
  let nameSize = 48;
  while (nameSize > 22 && runsWidth(nameSize) > 580) nameSize -= 1;
  let nx = W / 2 - runsWidth(nameSize) / 2;
  const nameY = H - 296;
  for (const r of nameRuns) {
    page.drawText(r.text, { x: nx, y: nameY, size: nameSize, font: r.font, color: BLACK });
    nx += r.font.widthOfTextAtSize(r.text, nameSize);
  }
  // Rule under the name with a small red diamond in the middle.
  const ruleY = nameY - 18;
  page.drawLine({ start: { x: W / 2 - 230, y: ruleY }, end: { x: W / 2 - 8, y: ruleY }, thickness: 0.75, color: LINE });
  page.drawLine({ start: { x: W / 2 + 8, y: ruleY }, end: { x: W / 2 + 230, y: ruleY }, thickness: 0.75, color: LINE });
  svg(`M${W / 2} ${H - ruleY - 4} L${W / 2 + 4} ${H - ruleY} L${W / 2} ${H - ruleY + 4} L${W / 2 - 4} ${H - ruleY} Z`, { color: RED });

  text("for successfully completing the", { font: sans, size: 12, color: GREY, y: H - 344 });
  text(cert.course, { font: sansBold, size: 19, y: H - 371 });
  // Cohort and date in bold, with plain connecting words.
  const parts = [
    [cert.cohort, sansBold],
    [" cohort  ·  Completed on ", sans],
    [formatDate(cert.completedOn), sansBold],
  ];
  const partsW = parts.reduce((sum, [t, f]) => sum + width(t, f, 10.5), 0);
  let px = W / 2 - partsW / 2;
  for (const [t, f] of parts) {
    px += text(t, { font: f, size: 10.5, color: f === sansBold ? BLACK : GREY, x: px, y: H - 393, align: "left" });
  }

  // Bottom row: signature (left), seal (centre), verification (right).
  const lineY = 104;
  const sigX = 110;
  const sigW = 190;
  if (existsSync(asset("signature.png"))) {
    const sig = await doc.embedPng(read("signature.png"));
    const sh = 62;
    const sw = Math.min(sigW, (sig.width / sig.height) * sh);
    page.drawImage(sig, { x: sigX + sigW / 2 - sw / 2, y: lineY + 4, width: sw, height: sh });
  }
  page.drawLine({ start: { x: sigX, y: lineY }, end: { x: sigX + sigW, y: lineY }, thickness: 0.75, color: BLACK });
  text("Carole Mutemi", { font: sansBold, size: 12, x: sigX + sigW / 2, y: lineY - 17 });
  text("Founder, Virtually Handled Co", { font: sans, size: 9.5, color: GREY, x: sigX + sigW / 2, y: lineY - 31 });

  drawSeal(svg, text, { cx: W / 2, cy: H - 112, year: String(cert.completedOn).slice(0, 4), sans, sansBold });

  const qrSize = 70;
  const qrX = 604;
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
  text("CERTIFICATE ID", { font: sansBold, size: 7.5, color: GREY, x: tx, y: qrY + 50, align: "right", spacing: 1.2 });
  text(cert.id, { font: sansBold, size: 13, x: tx, y: qrY + 33, align: "right" });
  text("Scan the code or check it at", { font: sans, size: 8, color: GREY, x: tx, y: qrY + 14, align: "right" });
  text("virtuallyhandledco.com/verify", { font: sansBold, size: 8, color: RED, x: tx, y: qrY + 3, align: "right" });

  return doc.save();
}

/** Red rosette seal with ribbon tails. cy is measured from the top, like SVG. */
function drawSeal(svg, text, { cx, cy, year, sans, sansBold }) {
  const DARK_RED = rgb(163 / 255, 24 / 255, 30 / 255); // #A3181E
  // Ribbon tails.
  svg(`M${cx - 26} ${cy + 20} L${cx - 40} ${cy + 72} L${cx - 27} ${cy + 63} L${cx - 18} ${cy + 76} L${cx - 6} ${cy + 26} Z`, { color: DARK_RED });
  svg(`M${cx + 26} ${cy + 20} L${cx + 40} ${cy + 72} L${cx + 27} ${cy + 63} L${cx + 18} ${cy + 76} L${cx + 6} ${cy + 26} Z`, { color: DARK_RED });
  // Scalloped edge: a star with many short points.
  const points = 36;
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? 40 : 44;
    const a = (Math.PI * i) / points;
    d += `${i ? "L" : "M"}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)} `;
  }
  svg(d + "Z", { color: RED });
  const circle = (r) => `M${cx - r} ${cy} A${r} ${r} 0 1 0 ${cx + r} ${cy} A${r} ${r} 0 1 0 ${cx - r} ${cy} Z`;
  svg(circle(34), { borderColor: PAPER, borderWidth: 0.8 });
  svg(circle(30), { borderColor: PAPER, borderWidth: 0.4 });
  const y = H - cy; // back to PDF coordinates for text
  text("CERTIFIED", { font: sansBold, size: 7.5, color: PAPER, x: cx, y: y + 6, spacing: 1.2 });
  text(year, { font: sansBold, size: 13, color: PAPER, x: cx, y: y - 9 });
  text("VA TRAINING", { font: sans, size: 5.5, color: PAPER, x: cx, y: y - 18, spacing: 0.8 });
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

// Draws the certificate on a canvas, and wraps the canvas in a one-page PDF. Runs in the browser
// only; nothing leaves the learner's machine.

export const CERT_W = 2000;
export const CERT_H = Math.round(CERT_W / Math.SQRT2); // A4 landscape proportions

const NAVY = "#1a3263";
const INK = "#12224a";
const CREAM = "#fcf7f3";
const AMBER = "#fab95b";
const MUTED = "#5b6478";

const SAIL =
  "M457.192 481.78C500.075 352.231 497.886 271.239 468.271 145.981C465.039 132.31 446.892 129.636 439.289 141.567C352.657 277.505 282.146 357.897 146.558 462.131C134.311 471.546 140.577 491.299 155.948 491.374L441.868 492.778C448.786 492.812 455.012 488.367 457.192 481.78Z";

export type CertificateText = {
  name: string;
  courseTitle: string;
  organization: string;
  date: string;
  detail: string;
  url: string;
  sample: boolean;
};

/** The page's own fonts, by the family names next/font gave them. */
function families() {
  const css = getComputedStyle(document.body);
  const pick = (v: string, fallback: string) => css.getPropertyValue(v).trim() || fallback;
  return { sans: pick("--font-zen", "system-ui, sans-serif"), serif: pick("--font-cormorant", "Georgia, serif") };
}

export async function drawCertificate(canvas: HTMLCanvasElement, t: CertificateText) {
  const f = families();
  await Promise.all(
    [`400 40px ${f.sans}`, `700 40px ${f.sans}`, `600 40px ${f.serif}`, `italic 600 40px ${f.serif}`].map((spec) =>
      document.fonts.load(spec).catch(() => []),
    ),
  );

  canvas.width = CERT_W;
  canvas.height = CERT_H;
  const ctx = canvas.getContext("2d")!;
  const cx = CERT_W / 2;

  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, CERT_W, CERT_H);

  // Frame: a navy rule, a hairline inside it, amber corners.
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, CERT_W - 96, CERT_H - 96);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(68, 68, CERT_W - 136, CERT_H - 136);
  ctx.fillStyle = AMBER;
  for (const [x, y] of [
    [48, 48],
    [CERT_W - 48, 48],
    [48, CERT_H - 48],
    [CERT_W - 48, CERT_H - 48],
  ])
    ctx.fillRect(x - 14, y - 14, 28, 28);

  // Sail and organization, centered together as the site's logo is set.
  ctx.font = `600 50px ${f.serif}`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const org = t.organization.toUpperCase().split("").join(String.fromCharCode(8202));
  const sailW = 382 * 0.2;
  const groupW = sailW + 26 + ctx.measureText(org).width;
  const left = cx - groupW / 2;
  ctx.save();
  ctx.translate(left, 146);
  ctx.scale(0.2, 0.2);
  ctx.translate(-122, -116);
  ctx.fillStyle = NAVY;
  ctx.fill(new Path2D(SAIL));
  ctx.restore();
  ctx.fillStyle = NAVY;
  ctx.fillText(org, left + sailW + 26, 213);

  ctx.textAlign = "center";
  ctx.fillStyle = MUTED;
  ctx.font = `700 30px ${f.sans}`;
  ctx.fillText("CERTIFICATE OF COMPLETION", cx, 340);

  ctx.fillStyle = INK;
  ctx.font = `400 36px ${f.sans}`;
  ctx.fillText("This certifies that", cx, 430);

  // The name, shrunk to fit.
  let size = 120;
  ctx.font = `italic 600 ${size}px ${f.serif}`;
  while (ctx.measureText(t.name).width > CERT_W - 360 && size > 48) {
    size -= 4;
    ctx.font = `italic 600 ${size}px ${f.serif}`;
  }
  ctx.fillStyle = NAVY;
  ctx.fillText(t.name, cx, 570);
  ctx.fillStyle = AMBER;
  ctx.fillRect(cx - 360, 605, 720, 5);

  ctx.fillStyle = INK;
  ctx.font = `400 36px ${f.sans}`;
  ctx.fillText("has completed the self-paced course", cx, 690);
  ctx.font = `700 60px ${f.sans}`;
  ctx.fillStyle = NAVY;
  ctx.fillText(t.courseTitle, cx, 780);
  ctx.font = `400 32px ${f.sans}`;
  ctx.fillStyle = MUTED;
  ctx.fillText(t.detail, cx, 850);

  // Footer: date, link, and what this is not.
  ctx.font = `700 30px ${f.sans}`;
  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.fillText(t.date, 150, CERT_H - 220);
  ctx.textAlign = "right";
  ctx.fillText(t.url, CERT_W - 150, CERT_H - 220);
  ctx.font = `400 24px ${f.sans}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = "left";
  ctx.fillText("Date completed", 150, CERT_H - 180);
  ctx.textAlign = "right";
  ctx.fillText("Course page", CERT_W - 150, CERT_H - 180);
  ctx.textAlign = "center";
  ctx.font = `400 22px ${f.sans}`;
  ctx.fillText(
    "Completion is recorded by the learner's own browser. This certificate is not independently verified.",
    cx,
    CERT_H - 110,
  );

  if (t.sample) {
    ctx.save();
    ctx.translate(cx, CERT_H / 2);
    ctx.rotate(-Math.PI / 9);
    ctx.font = `700 220px ${f.sans}`;
    ctx.fillStyle = "rgba(26, 50, 99, 0.10)";
    ctx.fillText("SAMPLE", 0, 80);
    ctx.restore();
  }
}

export function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not draw the certificate"))), type, quality),
  );
}

/**
 * A one-page PDF (A4 landscape) holding the canvas as a JPEG. Hand-built: a catalog, a page tree,
 * one page, one image and a content stream that paints the image across the page.
 */
export async function canvasToPdf(canvas: HTMLCanvasElement, title: string): Promise<Blob> {
  const jpeg = new Uint8Array(await (await canvasBlob(canvas, "image/jpeg", 0.92)).arrayBuffer());
  const pageW = 841.89;
  const pageH = 595.28;
  const enc = new TextEncoder();
  const safeTitle = title.replace(/[\\()]/g, (c) => `\\${c}`).replace(/[^\x20-\x7e]/g, "?");
  const content = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`;

  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Uint8Array) => {
    const bytes = typeof chunk === "string" ? enc.encode(chunk) : chunk;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (n: number, body: string | (string | Uint8Array)[]) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
    for (const piece of Array.isArray(body) ? body : [body]) push(piece);
    push("\nendobj\n");
  };

  push("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  object(4, [
    `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    "\nendstream",
  ]);
  object(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  object(6, `<< /Title (${safeTitle}) /Producer (Course certificate, drawn in the browser) >>`);

  const xref = length;
  push(`xref\n0 7\n0000000000 65535 f \n`);
  for (let n = 1; n <= 6; n++) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

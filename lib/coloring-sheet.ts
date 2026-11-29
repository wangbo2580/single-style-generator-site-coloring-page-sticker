// The A4 print sheet and the PDF writer both tools share. Pure functions over
// canvases and byte arrays — no DOM beyond the canvas types — so the photo
// tool and the text tool compose the same printable page from their result.
//
// A4 at 300 DPI is 2480 x 3508 pixels; the PDF places that image on a true
// A4 page (595.28 x 841.89 pt), which is exactly 300 DPI.

export const A4 = { width: 2480, height: 3508 };
const PDF_PAGE_W = 595.28;
const PDF_PAGE_H = 841.89;

/**
 * Compose the finished line art onto a white A4 sheet: the art drawn as large
 * as it fits inside comfortable margins, a faint cutting-margin guide, and a
 * Name / Date line for classroom use. Returns the sheet canvas.
 */
export function composeSheet(art: CanvasImageSource, artWidth: number, artHeight: number): HTMLCanvasElement {
  const sheet = document.createElement("canvas");
  sheet.width = A4.width;
  sheet.height = A4.height;
  const ctx = sheet.getContext("2d");
  if (!ctx) return sheet;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, A4.width, A4.height);

  // Cutting-margin guide: a faint dashed rectangle marking the printable area.
  const margin = 96;
  ctx.save();
  ctx.strokeStyle = "#D8D3C6";
  ctx.lineWidth = 3;
  ctx.setLineDash([24, 20]);
  ctx.strokeRect(margin, margin, A4.width - margin * 2, A4.height - margin * 2);
  ctx.restore();

  // The line art, contained inside the guide with room to spare.
  const innerMargin = 190;
  const boxW = A4.width - innerMargin * 2;
  const boxH = A4.height - innerMargin * 2 - 210; // leave the bottom strip for the writing line
  const scale = Math.min(boxW / artWidth, boxH / artHeight);
  const drawW = Math.max(1, Math.round(artWidth * scale));
  const drawH = Math.max(1, Math.round(artHeight * scale));
  const dx = Math.round((A4.width - drawW) / 2);
  const dy = innerMargin + Math.round((boxH - drawH) / 2);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(art, dx, dy, drawW, drawH);

  // Name / Date writing line: the bit classroom pages always carry.
  const baseline = A4.height - 150;
  ctx.fillStyle = "#1C1A17";
  ctx.strokeStyle = "#1C1A17";
  ctx.lineWidth = 4;
  ctx.font = "600 62px 'Nunito', 'Segoe UI', sans-serif";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("Name", 190, baseline - 16);
  ctx.beginPath();
  ctx.moveTo(370, baseline);
  ctx.lineTo(1330, baseline);
  ctx.stroke();
  ctx.fillText("Date", 1430, baseline - 16);
  ctx.beginPath();
  ctx.moveTo(1580, baseline);
  ctx.lineTo(2290, baseline);
  ctx.stroke();
  return sheet;
}

function canvasToJpegBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) { reject(new Error("jpeg_encode_failed")); return; }
      blob.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject);
    }, "image/jpeg", 0.92);
  });
}

/**
 * Build a one-page PDF (true A4 in points) embedding the sheet as a JPEG at
 * its native 2480x3508 pixels — 300 DPI on the page. Written as PDF bytes by
 * hand: the document is a catalog, one page tree, one image XObject
 * (DCTDecode) and one content stream that draws it full-page.
 */
export async function sheetPdfBlob(sheet: HTMLCanvasElement): Promise<Blob> {
  const jpeg = await canvasToJpegBytes(sheet);
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? new TextEncoder().encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const beginObj = (id: number) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
  };
  const header = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  push(header);
  beginObj(1);
  push("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  beginObj(2);
  push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  beginObj(3);
  push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_PAGE_W} ${PDF_PAGE_H}] /Resources << /XObject << /Im0 4 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 5 0 R >>\nendobj\n`);
  beginObj(4);
  push(`<< /Type /XObject /Subtype /Image /Width ${sheet.width} /Height ${sheet.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  push(jpeg);
  push("\nendstream\nendobj\n");
  const content = `q ${PDF_PAGE_W} 0 0 ${PDF_PAGE_H} 0 0 cm /Im0 Do Q\n`;
  beginObj(5);
  push(`<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);
  const xrefOffset = length;
  let xref = "xref\n0 6\n0000000000 65535 f \n";
  for (let id = 1; id <= 5; id += 1) {
    xref += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  push(xref);
  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

// The photo → line-art pipeline, run with OpenCV.js in the visitor's browser.
// Six preset styles share one edge-detection base; the printable page is a
// Letter or A4 sheet at 300 DPI with a drawing margin, composed in code.

import type { CvModule } from "./opencv-loader";

export type LineStyle = "classic" | "bold" | "fine" | "sketch" | "comic" | "simplified";

export const LINE_STYLES: ReadonlyArray<{ value: LineStyle; label: string }> = [
  { value: "classic", label: "Classic outline" },
  { value: "bold", label: "Bold lines" },
  { value: "fine", label: "Fine detail" },
  { value: "sketch", label: "Sketch" },
  { value: "comic", label: "Comic" },
  { value: "simplified", label: "Simplified" },
];

// Processing resolution: the OpenCV chain runs at this long edge.
const PROCESS_MAX_SIDE = 1200;
// Printable pages: exactly 300 DPI sheets.
export const PAPER_SIZES = {
  letter: { w: 2550, h: 3300, label: "Letter" },
  a4: { w: 2480, h: 3508, label: "A4" },
} as const;
export type PaperSize = keyof typeof PAPER_SIZES;

export function isLineStyle(value: string | null | undefined): value is LineStyle {
  return !!value && LINE_STYLES.some((s) => s.value === value);
}

export function isPaperSize(value: string | null | undefined): value is PaperSize {
  return value === "letter" || value === "a4";
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function computeDrawSize(bmpWidth: number, bmpHeight: number, maxSide = PROCESS_MAX_SIDE): { w: number; h: number } {
  const long = Math.max(bmpWidth, bmpHeight);
  if (long <= 0) return { w: 1, h: 1 };
  const scale = long > maxSide ? maxSide / long : Math.max(maxSide / long, 1); // tiny sources are upscaled
  const target = Math.max(maxSide, Math.round(long * scale));
  const ratio = bmpWidth / bmpHeight;
  let w: number;
  let h: number;
  if (ratio >= 1) {
    w = target;
    h = Math.max(1, Math.round(target / ratio));
  } else {
    h = target;
    w = Math.max(1, Math.round(target * ratio));
  }
  return { w, h };
}

export async function bitmapToDrawCanvas(bmp: ImageBitmap): Promise<HTMLCanvasElement> {
  const { w, h } = computeDrawSize(bmp.width, bmp.height);
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, w, h);
  return c;
}

function matFromCanvas(cv: CvModule, c: HTMLCanvasElement) {
  const ctx = c.getContext("2d")!;
  const data = ctx.getImageData(0, 0, c.width, c.height);
  return cv.matFromImageData(data);
}

function matToCanvas(cv: CvModule, mat: any): HTMLCanvasElement {
  const c = makeCanvas(mat.cols, mat.rows);
  const ctx = c.getContext("2d")!;
  if (mat.type() === cv.CV_8UC4) {
    ctx.putImageData(new ImageData(new Uint8ClampedArray(mat.data), mat.cols, mat.rows), 0, 0);
  } else {
    const rgba = new cv.Mat();
    cv.cvtColor(mat, rgba, cv.COLOR_GRAY2RGBA);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba.data), mat.cols, mat.rows), 0, 0);
    rgba.delete();
  }
  return c;
}

function whiteMinus(cv: CvModule, mask: any): any {
  const white = new cv.Mat.ones(mask.rows, mask.cols, cv.CV_8UC1);
  white.setTo(new cv.Scalar(255));
  const art = new cv.Mat();
  cv.subtract(white, mask, art);
  white.delete();
  return art;
}

function dilate(cv: CvModule, mask: any, size: number, iterations: number): any {
  const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(size, size));
  const out = new cv.Mat();
  cv.dilate(mask, out, kernel, new cv.Point(-1, -1), iterations);
  kernel.delete();
  return out;
}

function canny(cv: CvModule, gray: any, low: number, high: number, blurSize: number): any {
  const blurred = new cv.Mat();
  cv.GaussianBlur(gray, blurred, new cv.Size(blurSize, blurSize), 0);
  const edges = new cv.Mat();
  cv.Canny(blurred, edges, low, high);
  blurred.delete();
  return edges;
}

/**
 * Returns the finished art for one style: grayscale (0-255), black lines on
 * white, same size as the draw canvas. `onEdges` fires as soon as the raw
 * edge mask of the style exists, so the tool can show a first look while
 * the rest of the pipeline finishes.
 */
export function artForStyle(
  cv: CvModule,
  srcGray: any,
  style: LineStyle,
  onEdges?: (edges: any) => void,
): any {
  const gray = srcGray;
  switch (style) {
    case "classic": {
      const edges = canny(cv, gray, 60, 140, 3);
      onEdges?.(edges);
      const thick = dilate(cv, edges, 3, 1);
      edges.delete();
      const art = whiteMinus(cv, thick);
      thick.delete();
      return art;
    }
    case "bold": {
      const edges = canny(cv, gray, 70, 160, 5);
      onEdges?.(edges);
      const thick = dilate(cv, edges, 5, 2);
      edges.delete();
      const art = whiteMinus(cv, thick);
      thick.delete();
      return art;
    }
    case "fine": {
      const edges = canny(cv, gray, 25, 80, 3);
      onEdges?.(edges);
      const art = whiteMinus(cv, edges);
      edges.delete();
      return art;
    }
    case "sketch": {
      // Pencil sketch: color-dodge blend of the gray image with its blurred inverse.
      const inv = new cv.Mat();
      cv.subtract(new cv.Scalar(255), gray, inv); // 255 - gray
      const blurred = new cv.Mat();
      cv.GaussianBlur(inv, blurred, new cv.Size(0, 0), 9);
      onEdges?.(blurred);
      inv.delete();
      const sketch = new cv.Mat();
      cv.divide(gray, blurred, sketch, 256, -1);
      blurred.delete();
      // Push near-white noise to pure white so the page prints cleanly.
      const clean = new cv.Mat();
      cv.threshold(sketch, clean, 245, 255, cv.THRESH_BINARY);
      cv.max(sketch, clean, sketch);
      clean.delete();
      return sketch;
    }
    case "comic": {
      const blurred = new cv.Mat();
      cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0);
      const shapes = new cv.Mat();
      cv.adaptiveThreshold(blurred, shapes, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, 21, 9);
      const edges = canny(cv, gray, 80, 170, 3);
      blurred.delete();
      onEdges?.(edges);
      const thick = dilate(cv, edges, 3, 1);
      edges.delete();
      const mask = new cv.Mat();
      cv.max(shapes, thick, mask);
      shapes.delete();
      thick.delete();
      const art = whiteMinus(cv, mask);
      mask.delete();
      return art;
    }
    case "simplified": {
      // Only the big structures survive: halve twice, find edges, bring back.
      let small = new cv.Mat();
      cv.pyrDown(gray, small);
      const half = new cv.Mat();
      cv.pyrDown(small, half);
      small.delete();
      small = half;
      const edgesSmall = canny(cv, small, 90, 180, 5);
      const edges = new cv.Mat();
      cv.pyrUp(edgesSmall, edges, new cv.Size(gray.cols, gray.rows));
      edgesSmall.delete();
      small.delete();
      onEdges?.(edges);
      const thick = dilate(cv, edges, 5, 2);
      edges.delete();
      const art = whiteMinus(cv, thick);
      thick.delete();
      return art;
    }
  }
}

/** The printable page: white sheet at 300 DPI, drawing margin, thin frame. */
export function composePage(cv: CvModule, art: any, paper: PaperSize): HTMLCanvasElement {
  const { w, h } = PAPER_SIZES[paper];
  const page = makeCanvas(w, h);
  const ctx = page.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  const marginX = Math.round(w * 0.075);
  const marginY = Math.round(w * 0.075);
  const frameW = Math.max(3, Math.round(w / 640));
  ctx.strokeStyle = "#1f1d1a";
  ctx.lineWidth = frameW;
  ctx.strokeRect(marginX, marginY, w - marginX * 2, h - marginY * 2);
  const innerX = marginX + frameW * 2;
  const innerY = marginY + frameW * 2;
  const innerW = w - innerX * 2;
  const innerH = h - innerY * 2;
  const artRatio = art.cols / art.rows;
  let dw = innerW;
  let dh = Math.round(innerW / artRatio);
  if (dh > innerH) {
    dh = innerH;
    dw = Math.round(innerH * artRatio);
  }
  const dx = Math.round((w - dw) / 2);
  const dy = Math.round((h - dh) / 2);
  const artCanvas = matToCanvas(cv, art);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(artCanvas, dx, dy, dw, dh);
  artCanvas.width = 0; // release
  return page;
}

export function grayMatFromCanvas(cv: CvModule, c: HTMLCanvasElement): { gray: any; release: () => void } {
  const rgba = matFromCanvas(cv, c);
  const gray = new cv.Mat();
  cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
  return { gray, release: () => { rgba.delete(); gray.delete(); } };
}

export function canvasToBlob(c: HTMLCanvasElement, type = "image/png"): Promise<Blob> {
  return new Promise((resolve, reject) => {
    c.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("encode_failed"));
      },
      type,
      0.92,
    );
  });
}

export function makeThumb(cv: CvModule, art: any, width = 150): HTMLCanvasElement {
  const scale = width / art.cols;
  const c = makeCanvas(width, Math.max(1, Math.round(art.rows * scale)));
  const ctx = c.getContext("2d")!;
  const src = matToCanvas(cv, art);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  src.width = 0;
  return c;
}

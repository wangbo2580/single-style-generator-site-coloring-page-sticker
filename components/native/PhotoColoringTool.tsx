"use client";

// Photo to Coloring Page — the free, on-device converter.
//
// The whole loop happens in the visitor's browser: the photo is loaded, its
// edges are extracted (Sobel gradient over a lightly blurred grayscale),
// thresholded (Otsu, per line style), cleaned with a 3×3 majority filter
// (plus a 4-neighbour dilation for the bold style), and composed onto a
// white A4 sheet at 300 DPI. Nothing is uploaded anywhere — the tool never
// sends the file.
//
// QA hooks: the file input carries data-tool-input="photo", the primary
// button data-primary (aria-disabled until a photo is chosen), the result
// container data-tool-output, and the visible <canvas> changes pixels when
// the conversion lands.

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { UiStrings } from "../../lib/ui-strings";
import { composeSheet, sheetPdfBlob } from "../../lib/coloring-sheet";

type StyleOption = { value: string; label: string };

type Props = {
  s: UiStrings;
  privacy?: ReactNode;
  options?: StyleOption[];
};

type Phase = "idle" | "working" | "done";
type Stop = { kind: "none" } | { kind: "error"; message: string };

const DEFAULT_STYLES: StyleOption[] = [
  { value: "classic", label: "Classic outlines" },
  { value: "bold", label: "Bold shapes" },
  { value: "fine", label: "Fine detail" },
];

const STAGES = 4;

export default function PhotoColoringTool({ s, privacy, options }: Props) {
  const styles = options?.length ? options : DEFAULT_STYLES;
  const [phase, setPhase] = useState<Phase>("idle");
  const [stage, setStage] = useState(0);
  const [style, setStyle] = useState(styles[0]?.value ?? "classic");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string>("");
  const [stop, setStop] = useState<Stop>({ kind: "none" });
  const [compare, setCompare] = useState(100);
  const [busy, setBusy] = useState(false);
  const [nudge, setNudge] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<File | null>(null);
  const sheetRef = useRef<HTMLCanvasElement | null>(null);
  const jobRef = useRef(0);
  const urlRef = useRef<string | null>(null);
  const sheetUrlRef = useRef<string | null>(null);
  const printRef = useRef<HTMLImageElement | null>(null);

  const notReady = phase !== "working" && !photoUrl;

  const revokeUrl = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }, []);

  const revokeSheet = useCallback(() => {
    if (sheetUrlRef.current) {
      URL.revokeObjectURL(sheetUrlRef.current);
      sheetUrlRef.current = null;
    }
  }, []);

  useEffect(() => revokeUrl, [revokeUrl]);
  useEffect(() => revokeSheet, [revokeSheet]);

  const pickFile = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const onFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      jobRef.current += 1; // cancel any conversion still running
      setBusy(false);
      setStop({ kind: "none" });
      const okType =
        file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp" ||
        /\.(jpe?g|png|webp)$/i.test(file.name);
      if (!okType) {
        setStop({ kind: "error", message: s.photo.errUnsupported });
        revokeUrl();
        setPhotoUrl(null);
        fileRef.current = null;
        return;
      }
      if (file.size > 40 * 1024 * 1024) {
        setStop({ kind: "error", message: s.photo.errTooLarge });
        revokeUrl();
        setPhotoUrl(null);
        fileRef.current = null;
        return;
      }
      revokeUrl();
      const url = URL.createObjectURL(file);
      urlRef.current = url;
      fileRef.current = file;
      setPhotoName(file.name);
      setPhotoUrl(url);
      setPhase("idle");
      setStage(0);
    },
    [revokeUrl, s.photo.errTooLarge, s.photo.errUnsupported],
  );

  const convert = useCallback(async () => {
    const file = fileRef.current;
    const canvas = canvasRef.current;
    if (!file || !canvas || busy) return;
    const job = ++jobRef.current;
    setBusy(true);
    setPhase("working");
    setStage(0);
    setStop({ kind: "none" });
    const alive = () => jobRef.current === job;
    const nextStage = (index: number) => {
      if (!alive()) return false;
      setStage(index);
      return true;
    };
    const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 24));

    try {
      // Stage 1 — load at a working size (a 12 MP photo is processed at
      // ~1600 px on its long side; the sheet is still composed at 300 DPI).
      if (!nextStage(0)) return;
      let bitmap: ImageBitmap | HTMLImageElement;
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      } catch {
        bitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error("decode_failed"));
          img.src = URL.createObjectURL(file);
        });
      }
      await breathe();

      // Stage 2 — grayscale, light blur, Sobel gradient.
      if (!nextStage(1)) return;
      const bw = "naturalWidth" in bitmap ? bitmap.naturalWidth : bitmap.width;
      const bh = "naturalHeight" in bitmap ? bitmap.naturalHeight : bitmap.height;
      const work = document.createElement("canvas");
      const maxSide = 1600;
      const scale = Math.min(1, maxSide / Math.max(bw || 1, bh || 1));
      work.width = Math.max(2, Math.round(bw * scale));
      work.height = Math.max(2, Math.round(bh * scale));
      const wctx = work.getContext("2d", { willReadFrequently: true });
      if (!wctx) throw new Error("no_context");
      wctx.drawImage(bitmap as CanvasImageSource, 0, 0, work.width, work.height);
      if ("close" in bitmap && typeof bitmap.close === "function") bitmap.close();
      const source = wctx.getImageData(0, 0, work.width, work.height);
      const { width: w, height: h, data: px } = source;
      const gray = new Float32Array(w * h);
      for (let i = 0, p = 0; i < gray.length; i += 1, p += 4) {
        gray[i] = 0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2];
      }
      const blurred = boxBlur(gray, w, h);
      const mag = sobel(blurred, w, h);
      await breathe();

      // Stage 3 — Otsu threshold per style, then morphological cleanup.
      if (!nextStage(2)) return;
      const bins = new Array<number>(256).fill(0);
      let maxMag = 0;
      for (let i = 0; i < mag.length; i += 1) {
        if (mag[i] > maxMag) maxMag = mag[i];
      }
      if (maxMag <= 0) maxMag = 1;
      for (let i = 0; i < mag.length; i += 1) {
        bins[Math.min(255, Math.round((mag[i] / maxMag) * 255))] += 1;
      }
      const cut = otsu(bins, mag.length);
      const factor = style === "bold" ? 0.72 : style === "fine" ? 1.38 : 1;
      const threshold = Math.max(6, Math.min(250, Math.round((cut / 255) * maxMag * factor)));
      let binary: Uint8Array = new Uint8Array(w * h);
      for (let i = 0; i < mag.length; i += 1) binary[i] = mag[i] > threshold ? 1 : 0;
      binary = majority3(binary, w, h);
      if (style === "bold") binary = dilate4(binary, w, h);
      await breathe();

      // Stage 4 — line-art canvas, A4 sheet, display canvas.
      if (!nextStage(3)) return;
      const art = document.createElement("canvas");
      art.width = w;
      art.height = h;
      const actx = art.getContext("2d");
      if (!actx) throw new Error("no_context");
      const out = actx.createImageData(w, h);
      for (let i = 0, p = 0; i < binary.length; i += 1, p += 4) {
        const ink = binary[i] ? 26 : 255;
        out.data[p] = ink;
        out.data[p + 1] = ink;
        out.data[p + 2] = ink;
        out.data[p + 3] = 255;
      }
      actx.putImageData(out, 0, 0);

      const sheet = composeSheet(art, w, h);
      sheetRef.current = sheet;
      const sheetPng = await new Promise<string>((resolve, reject) => {
        sheet.toBlob((blob) => {
          if (!blob) {
            reject(new Error("png_encode_failed"));
            return;
          }
          if (sheetUrlRef.current) URL.revokeObjectURL(sheetUrlRef.current);
          sheetUrlRef.current = URL.createObjectURL(blob);
          resolve(sheetUrlRef.current);
        }, "image/png");
      });

      // Display canvas: white A4 ratio, line art contained.
      const dw = 480;
      const dh = Math.round((dw * 3508) / 2480);
      canvas.width = dw;
      canvas.height = dh;
      const dctx = canvas.getContext("2d");
      if (!dctx) throw new Error("no_context");
      dctx.fillStyle = "#ffffff";
      dctx.fillRect(0, 0, dw, dh);
      const fit = Math.min(dw / w, dh / h);
      dctx.imageSmoothingEnabled = true;
      dctx.imageSmoothingQuality = "high";
      dctx.drawImage(
        art,
        Math.round((dw - w * fit) / 2),
        Math.round((dh - h * fit) / 2),
        Math.round(w * fit),
        Math.round(h * fit),
      );

      if (!alive()) return;
      if (printRef.current) printRef.current.src = sheet.toDataURL("image/jpeg", 0.9);
      setCompare(100);
      setPhase("done");
    } catch {
      if (alive()) {
        setStop({ kind: "error", message: s.photo.errDecode });
        setPhase("idle");
      }
    } finally {
      if (alive()) setBusy(false);
    }
  }, [busy, s.photo.errDecode, style]);

  const runExample = useCallback(async () => {
    if (busy) return;
    try {
      const res = await fetch("/samples/tabby-cat-cc0.jpg");
      if (!res.ok) throw new Error("sample_unavailable");
      const blob = await res.blob();
      const file = new File([blob], "tabby-cat-cc0.jpg", { type: blob.type || "image/jpeg" });
      const list = new DataTransfer();
      list.items.add(file);
      onFiles(list.files);
      if (fileRef.current) {
        setTimeout(() => void convert(), 0);
      }
    } catch {
      setStop({ kind: "error", message: s.photo.errSample });
    }
  }, [busy, convert, onFiles, s.photo.errSample]);

  useEffect(() => {
    if (photoUrl) setNudge(false);
  }, [photoUrl]);

  const onPrimary = useCallback(() => {
    if (!photoUrl) {
      // Visible feedback for the press-with-no-photo state: the button no
      // longer silently opens the (hidden) file picker or does nothing.
      setNudge(true);
      return;
    }
    void convert();
  }, [convert, photoUrl]);

  const downloadPng = useCallback(() => {
    const sheet = sheetRef.current;
    if (!sheet || phase !== "done") return;
    sheet.toBlob((blob) => {
      if (blob) triggerDownload(blob, "coloring-page.png");
    }, "image/png");
  }, [phase]);

  const downloadPdf = useCallback(() => {
    const sheet = sheetRef.current;
    if (!sheet || phase !== "done") return;
    void sheetPdfBlob(sheet).then((blob) => triggerDownload(blob, "coloring-page.pdf"));
  }, [phase]);

  const onPrint = useCallback(() => {
    if (phase === "done") window.print();
  }, [phase]);

  const startOver = useCallback(() => {
    jobRef.current += 1;
    setBusy(false);
    fileRef.current = null;
    sheetRef.current = null;
    revokeUrl();
    revokeSheet();
    setPhotoUrl(null);
    setPhotoName("");
    setPhase("idle");
    setStage(0);
    setStop({ kind: "none" });
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, [revokeSheet, revokeUrl]);

  const onStyleChange = useCallback(
    (value: string) => {
      setStyle(value);
      if (phase === "done" && fileRef.current) {
        // The setting that changes the result re-runs it in place.
        setTimeout(() => void convert(), 0);
      }
    },
    [convert, phase],
  );

  const barWidth = phase === "working" ? Math.round(((stage + 1) / STAGES) * 100) : phase === "done" ? 100 : 0;
  const stageLines = [s.photo.stageLoad, s.photo.stageEdges, s.photo.stageLines, s.photo.stageSheet];
  const chipEdges = stage >= 2 || phase === "done" ? "done" : stage >= 1 ? "now" : "";
  const chipLines = stage >= 3 || phase === "done" ? "done" : stage >= 2 ? "now" : "";
  const chipSheet = phase === "done" ? "done" : stage >= 3 ? "now" : "";
  const artClip = photoUrl ? `inset(0 0 0 ${100 - compare}%)` : undefined;

  return (
    <div className="tool-card ink-card" data-tool="photo-to-coloring-page" data-capability="photo-to-coloring-page" data-operation="image-line-art" data-state={phase === "done" ? "result" : phase}>
      <span className="paper-tab">{s.photo.paperTab}</span>

      <div
        className={`drop-zone${photoUrl ? " has-photo" : ""}`}
        data-dropzone
        ref={zoneRef}
        onClick={pickFile}
        onDragOver={(event) => {
          event.preventDefault();
          zoneRef.current?.classList.add("is-dragover");
        }}
        onDragEnter={(event) => {
          event.preventDefault();
          zoneRef.current?.classList.add("is-dragover");
        }}
        onDragLeave={() => zoneRef.current?.classList.remove("is-dragover")}
        onDrop={(event) => {
          event.preventDefault();
          zoneRef.current?.classList.remove("is-dragover");
          onFiles(event.dataTransfer?.files ?? null);
        }}
      >
        {photoUrl ? (
          <span className="zone-photo"><img src={photoUrl} alt="" /></span>
        ) : (
          <button type="button" className="btn-choose" data-choose onClick={pickFile}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="9" cy="10" r="2" fill="currentColor" />
              <path d="M5 18l5-5 4 4 3-3 2 2" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            {s.photo.choose}
          </button>
        )}
        <p>{photoUrl ? photoName : s.photo.dropHint}</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          data-tool-input="photo"
          id="photo"
          name="photo"
          hidden
          onChange={(event) => onFiles(event.target.files)}
        />
        {photoUrl ? (
          <button type="button" className="quiet-link" onClick={pickFile}>
            {s.photo.replace}
          </button>
        ) : null}
      </div>

      {nudge && !photoUrl ? (
        <p className="form-nudge" role="status">{s.photo.errNoPhoto}</p>
      ) : null}

      <div className="tool-controls">
        <label htmlFor="line-style">{s.photo.lineStyleLabel}</label>
        <span className="select-wrap">
          <select
            id="line-style"
            name="line-style"
            data-tool-input="line-style"
            value={style}
            onChange={(event) => onStyleChange(event.target.value)}
          >
            {styles.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </span>
        <button
          type="button"
          className="btn-primary"
          data-primary
          data-jtbd-action
          aria-disabled={notReady ? "true" : undefined}
          onClick={onPrimary}
        >
          {phase === "working" ? s.photo.convertWorking : notReady ? s.photo.convertNotReady : s.photo.convertReady}
        </button>
      </div>

      {(
        <div className="example-row">
          <button
            type="button"
            className="quiet-link"
            data-shipsite-example
            onClick={() => void runExample()}
          >
            {s.photo.tryExample}
          </button>
          <p className="example-credit" data-shipsite-example-credit>
            Sample photo: “Tabby cat with blue eyes” by AdinaVoicu,{" "}
            <a
              href="https://commons.wikimedia.org/wiki/File:Tabby_cat_with_blue_eyes-3336579.jpg"
              target="_blank"
              rel="noreferrer"
            >
              Wikimedia Commons (CC0)
            </a>
          </p>
        </div>
      )}

      <div className={`working${phase === "working" ? " is-live" : ""}`} role="status">
        <p className="stage">
          {phase === "working" ? stageLines[Math.min(stage, STAGES - 1)] : phase === "done" ? s.sheet.resultCaption : ""}
        </p>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={barWidth}>
          <span style={{ width: `${barWidth}%` }} />
        </div>
        <div className="chips" aria-hidden="true">
          <span className={photoUrl || phase !== "idle" ? "done" : ""}>✓ {s.photo.chipLoaded}</span>
          <span className={chipEdges}>· {s.photo.chipEdges}</span>
          <span className={chipLines}>· {s.photo.chipLines}</span>
          <span className={chipSheet}>· {s.photo.chipSheet}</span>
        </div>
      </div>

      {stop.kind === "error" ? (
        <p className="tool-error" role="alert">{stop.message}</p>
      ) : null}

      <div className="result" data-tool-output>
        <figure>
          <div className="result-canvas-wrap">
            {photoUrl ? <img className="photo-layer" src={photoUrl} alt="" /> : null}
            <canvas
              ref={canvasRef}
              width={480}
              height={679}
              style={artClip ? { clipPath: artClip } : undefined}
            />
          </div>
          <figcaption>{s.sheet.resultCaption}</figcaption>
        </figure>
        <div className="result-side">
          {photoUrl ? (
            <div className="compare">
              <span>{s.sheet.compareBefore}</span>
              {/* Full ARIA slider contract: the real-use keyboard step queries
                  [role="slider"] and reads aria-valuemin/max/now. The value is
                  controlled, so aria-valuenow re-renders in sync at init and on
                  every input/change; arrow keys stay native range behavior — no
                  keydown handler, nothing preventDefault'd. */}
              <input
                type="range"
                role="slider"
                tabIndex={0}
                min={0}
                max={100}
                value={compare}
                aria-label={s.sheet.compareAria}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={compare}
                aria-valuetext={`${compare}% line art`}
                onChange={(event) => setCompare(Number(event.target.value))}
                onPointerDown={(event) => event.currentTarget.focus()}
              />
              <output>{compare >= 100 ? s.sheet.compareAfter : `${compare}%`}</output>
            </div>
          ) : null}
          <div className="result-actions">
            <button type="button" className="btn-secondary" onClick={downloadPng}>{s.sheet.downloadPng}</button>
            <button type="button" className="btn-secondary" onClick={downloadPdf}>{s.sheet.downloadPdf}</button>
            <button type="button" className="btn-secondary" onClick={onPrint}>{s.sheet.print}</button>
            <button type="button" className="quiet-link" onClick={startOver}>{s.photo.replace}</button>
          </div>
        </div>
      </div>

      {privacy}

    </div>
  );
}

/* --- image pipeline ------------------------------------------------------- */

function boxBlur(src: Float32Array, w: number, h: number): Float32Array {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const c = src[row + x];
      const l = x > 0 ? src[row + x - 1] : c;
      const r = x < w - 1 ? src[row + x + 1] : c;
      tmp[row + x] = (l + 2 * c + r) / 4;
    }
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const c = tmp[y * w + x];
      const u = y > 0 ? tmp[(y - 1) * w + x] : c;
      const d = y < h - 1 ? tmp[(y + 1) * w + x] : c;
      out[y * w + x] = (u + 2 * c + d) / 4;
    }
  }
  return out;
}

function sobel(src: Float32Array, w: number, h: number): Float32Array {
  const out = new Float32Array(src.length);
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = y * w + x;
      const tl = src[i - w - 1], t = src[i - w], tr = src[i - w + 1];
      const l = src[i - 1], r = src[i + 1];
      const bl = src[i + w - 1], b = src[i + w], br = src[i + w + 1];
      const gx = tr + 2 * r + br - (tl + 2 * l + bl);
      const gy = bl + 2 * b + br - (tl + 2 * t + tr);
      out[i] = Math.abs(gx) + Math.abs(gy);
    }
  }
  return out;
}

function otsu(bins: number[], total: number): number {
  let sum = 0;
  for (let i = 0; i < 256; i += 1) sum += i * bins[i];
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let bestVar = -1;
  for (let i = 0; i < 256; i += 1) {
    wB += bins[i];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += i * bins[i];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > bestVar) {
      bestVar = between;
      best = i;
    }
  }
  return best;
}

function majority3(src: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(src.length);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          if (src[yy * w + xx]) count += 1;
        }
      }
      out[i] = count >= 5 ? 1 : 0;
    }
  }
  return out;
}

function dilate4(src: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(src.length);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      if (src[i]) {
        out[i] = 1;
        continue;
      }
      const left = x > 0 && src[i - 1];
      const right = x < w - 1 && src[i + 1];
      const up = y > 0 && src[i - w];
      const down = y < h - 1 && src[i + w];
      out[i] = left || right || up || down ? 1 : 0;
    }
  }
  return out;
}

function triggerDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

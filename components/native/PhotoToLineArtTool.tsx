"use client";

// The photo → coloring page tool: OpenCV.js traces the photo's edges in the
// visitor's browser — no upload, no sign-up, works offline once loaded.
// Six preset styles share one edge pipeline (lib/line-art.ts).

import { useCallback, useEffect, useRef, useState } from "react";
import type { DragEvent as ReactDragEvent } from "react";
import { createPortal } from "react-dom";
import { jsPDF } from "jspdf";
import { loadOpenCv } from "@/lib/opencv-loader";
import {
  LINE_STYLES,
  computeDrawSize,
  bitmapToDrawCanvas,
  grayMatFromCanvas,
  artForStyle,
  composePage,
  makeThumb,
  canvasToBlob,
} from "@/lib/line-art";
import type { LineStyle, PaperSize } from "@/lib/line-art";
import type { UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/events";

type Phase = "idle" | "working" | "done";
type EngineState = "idle" | "loading" | "ready" | "failed";
type PhotoError = "noPhoto" | "type" | "size";

const MAX_FILE_BYTES = 40 * 1024 * 1024;

/** cv.imshow into a canvas, downscaled — for the edge preview and thumbnails. */
function matToDataUrl(cv: any, mat: any, maxSide: number): string {
  let m = mat;
  const scale = Math.min(1, maxSide / Math.max(mat.cols, mat.rows));
  if (scale < 1) {
    const small = new cv.Mat();
    cv.resize(mat, small, new cv.Size(Math.round(mat.cols * scale), Math.round(mat.rows * scale)), 0, 0, cv.INTER_AREA);
    m = small;
  }
  const c = document.createElement("canvas");
  c.width = m.cols;
  c.height = m.rows;
  cv.imshow(c, m);
  const url = c.toDataURL("image/png");
  if (m !== mat) m.delete();
  return url;
}

export function PhotoToLineArtTool({ strings: s }: { strings: UiStrings }) {
  const t = s.photoTool;
  const [engine, setEngine] = useState<EngineState>("idle");
  const [phase, setPhase] = useState<Phase>("idle");
  const [stage, setStage] = useState(0);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const [style, setStyle] = useState<LineStyle>("classic");
  const [paper, setPaper] = useState<PaperSize>("letter");
  const [edgeUrl, setEdgeUrl] = useState<string | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string | "pending">>({});
  const [error, setError] = useState<PhotoError | null>(null);
  const [copied, setCopied] = useState(false);
  const [comparePos, setComparePos] = useState(50);
  const [downloadHref, setDownloadHref] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [printUrl, setPrintUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const artCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const cvRef = useRef<any | null>(null);
  const grayRef = useRef<any | null>(null);
  const grayReleaseRef = useRef<(() => void) | null>(null);
  const artRef = useRef<any | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<File | null>(null);
  const paperRef = useRef<PaperSize>("letter");
  const downloadUrlRef = useRef<string | null>(null);
  const jobRef = useRef(0);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("style");
    if (q && LINE_STYLES.some((l) => l.value === q)) setStyle(q as LineStyle);
  }, []);

  useEffect(
    () => () => {
      jobRef.current += 1;
      try {
        grayReleaseRef.current?.();
        artRef.current?.delete();
        if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
      } catch {
        /* already freed */
      }
    },
    [],
  );

  const refreshDownload = useCallback((canvas: HTMLCanvasElement) => {
    canvasToBlob(canvas)
      .then((blob) => {
        if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
        const url = URL.createObjectURL(blob);
        downloadUrlRef.current = url;
        setDownloadHref(url);
      })
      .catch(() => setDownloadHref(null));
  }, []);

  const recompose = useCallback(
    (cv: any, p: PaperSize) => {
      if (!artRef.current) return;
      pageCanvasRef.current = composePage(cv, artRef.current, p);
      refreshDownload(pageCanvasRef.current);
    },
    [refreshDownload],
  );

  const buildThumbs = useCallback(async (cv: any, job: number, first: LineStyle) => {
    const order = [first, ...LINE_STYLES.map((l) => l.value).filter((v) => v !== first)];
    for (const id of order) {
      if (job !== jobRef.current) return;
      try {
        const gray = grayRef.current;
        if (!gray) return;
        const art = artForStyle(cv, gray, id);
        const raw = makeThumb(cv, art, 300);
        const url = typeof raw === "string" ? raw : raw.toDataURL("image/png");
        art.delete();
        if (job !== jobRef.current) return;
        setThumbs((prev) => ({ ...prev, [id]: url }));
      } catch {
        /* leave as pending */
      }
      await new Promise((r) => setTimeout(r, 0));
    }
  }, []);

  const convert = useCallback(
    async (styleId?: LineStyle) => {
      const chosen = styleId ?? style;
      if (!fileRef.current) {
        setError("noPhoto");
        track("convert_error", { reason: "noPhoto" });
        return;
      }
      setError(null);
      setCopied(false);
      const job = ++jobRef.current;
      setPhase("working");
      setStage(0);
      setProgress(0.05);
      setEdgeUrl(null);
      setThumbs({});
      setDownloadHref(null);
      track("convert_started", { style: chosen });
      try {
        if (!cvRef.current) setEngine("loading");
        const cv = cvRef.current ?? (await loadOpenCv());
        if (job !== jobRef.current) return;
        cvRef.current = cv;
        setEngine("ready");
        setProgress(0.15);

        // 1 · read the photo onto the drawing canvas
        const bitmap = await createImageBitmap(fileRef.current, { imageOrientation: "from-image" });
        const drawCanvas = await bitmapToDrawCanvas(bitmap);
        bitmap.close();
        if (job !== jobRef.current) return;
        drawCanvasRef.current = drawCanvas;
        if (photoCanvasRef.current) {
          photoCanvasRef.current.width = drawCanvas.width;
          photoCanvasRef.current.height = drawCanvas.height;
          photoCanvasRef.current.getContext("2d")?.drawImage(drawCanvas, 0, 0);
        }
        setStage(1);
        setProgress(0.35);

        // 2 · edges, shown as soon as they exist · 3 · the line style on top
        if (grayReleaseRef.current) grayReleaseRef.current();
        const g = grayMatFromCanvas(cv, drawCanvas);
        grayRef.current = g.gray;
        grayReleaseRef.current = g.release;
        if (artRef.current) {
          artRef.current.delete();
          artRef.current = null;
        }
        const art = artForStyle(cv, g.gray, chosen, (edges) => {
          if (job !== jobRef.current || !edges) return;
          setEdgeUrl(matToDataUrl(cv, edges, 720));
          setStage(2);
          setProgress(0.6);
        });
        if (job !== jobRef.current) {
          art.delete();
          return;
        }
        artRef.current = art;
        setStage(2);
        setProgress(0.78);
        if (artCanvasRef.current) {
          artCanvasRef.current.width = art.cols;
          artCanvasRef.current.height = art.rows;
          cv.imshow(artCanvasRef.current, art);
        }

        // 4 · compose the printable page
        setStage(3);
        setProgress(0.9);
        recompose(cv, paperRef.current);
        setProgress(1);
        setComparePos(50);
        setPhase("done");
        track("convert_result", { style: chosen });
        void buildThumbs(cv, job, chosen);
      } catch {
        if (job !== jobRef.current) return;
        setPhase("idle");
        if (!cvRef.current) setEngine("failed");
        track("convert_error", { reason: "exception" });
      }
    },
    [style, recompose, buildThumbs],
  );

  const onPickFile = useCallback((file: File | null) => {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("type");
      track("convert_error", { reason: "type" });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("size");
      track("convert_error", { reason: "size" });
      return;
    }
    fileRef.current = file;
    setFileName(file.name);
  }, []);

  const onDrop = (e: ReactDragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onPickFile(file);
  };

  const switchStyle = (id: LineStyle) => {
    setStyle(id);
    if (phase === "done" && fileRef.current) void convert(id);
  };

  const share = async () => {
    const url = `${window.location.origin}/photo-to-coloring-page/?style=${style}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 4000);
      track("share_copied", { style });
    } catch {
      setCopied(false);
    }
  };

  const printPage = () => {
    const url = pageCanvasRef.current?.toDataURL("image/png");
    if (url) setPrintUrl(url);
  };

  useEffect(() => {
    if (!printUrl) return;
    const done = () => setPrintUrl(null);
    window.addEventListener("afterprint", done);
    const id = window.setTimeout(() => window.print(), 120);
    return () => {
      window.removeEventListener("afterprint", done);
      window.clearTimeout(id);
    };
  }, [printUrl]);

  const savePdf = async () => {
    if (!pageCanvasRef.current) return;
    setPdfBusy(true);
    try {
      const url = pageCanvasRef.current.toDataURL("image/png");
      const doc = new jsPDF({ unit: "in", format: paper === "letter" ? "letter" : "a4" });
      const pw = doc.internal.pageSize.getWidth();
      const ph = doc.internal.pageSize.getHeight();
      const side = Math.min(pw, ph) - 0.8;
      doc.addImage(url, "PNG", (pw - side) / 2, (ph - side) / 2, side, side);
      doc.save(`coloring-page-${paper}.pdf`);
      track("pdf_saved", { paper, style });
    } finally {
      setPdfBusy(false);
    }
  };

  const triggerDownload = async () => {
    if (!pageCanvasRef.current) return;
    const blob = await canvasToBlob(pageCanvasRef.current);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `coloring-page-${style}-${paper}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    track("download", { format: "png", paper, style });
  };

  const stageNames = [t.stageRead, t.stageEdges, t.stageLines, t.stagePage];

  return (
    <section className="tool-card photo-tool" data-capability="photo-to-line-art" data-operation="convert" aria-label={t.choose} data-state={error ? "error" : phase === "done" ? "success" : phase === "working" ? "working" : "empty"}>
      <div
        className={`upload-zone${dragOver ? " drag-over" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false" className="upload-icon">
          <path
            d="M4 17.5V19a1.5 1.5 0 001.5 1.5h13A1.5 1.5 0 0020 19v-1.5M12 4v10m0-10L8.5 7.5M12 4l3.5 3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {fileName ? (
          <>
            <p className="upload-file">{fileName}</p>
            <button type="button" className="btn-secondary" onClick={() => fileInputRef.current?.click()}>
              {t.changePhoto}
            </button>
          </>
        ) : (
          <>
            <p className="upload-title">{t.choose}</p>
            <p className="field-hint">{t.chooseHint}</p>
            <button type="button" className="btn-secondary" onClick={() => fileInputRef.current?.click()}>
              {t.chooseButton}
            </button>
          </>
        )}
        <input
          ref={fileInputRef}
          id="photo-input" data-tool-input="photo"
          type="file"
          accept="image/*"
          aria-label={t.choose}
          className="visually-hidden-input"
          onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
        />
      </div>
      <p className="engine-note" role="status">
        {engine === "idle" ? t.engineIdle : engine === "loading" ? t.engineLoading : engine === "failed" ? t.engineFailed : ""}
      </p>

      <div className="convert-row">
        <label className="field-label" htmlFor="photo-style">
          {t.stylesLabel}
        </label>
        <select
          id="photo-style" data-tool-input="style"
          className="tool-select"
          value={LINE_STYLES.find((x) => x.value === style)?.label ?? LINE_STYLES[0].label}
          onChange={(e) => {
            const hit = LINE_STYLES.find((x) => x.label === e.target.value);
            if (hit) switchStyle(hit.value as LineStyle);
          }}
        >
          {LINE_STYLES.map((l) => (
            <option key={l.value} value={l.label}>
              {l.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn-primary convert-btn"
          data-jtbd-action
          aria-disabled={phase === "working" || !fileName ? "true" : undefined}
          onClick={() => {
            if (phase === "working") return;
            void convert();
          }}
        >
          {phase === "working" ? t.working : phase === "done" ? t.convertAgain : fileName ? t.ready : t.notReady}
        </button>
      </div>

      {error ? (
        <p className="tool-error" role="alert">
          {error === "noPhoto" ? t.errorNoPhoto : error === "type" ? t.errorType : t.errorSize}
        </p>
      ) : null}

      {phase === "working" ? (
        <div className="result progressing" data-state="progressing">
          <p className="stage-current">{stageNames[Math.min(stage, 3)]}…</p>
          <div
            className="bar"
            role="progressbar"
            aria-label={t.ariaProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <span style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <ol className="stage-list">
            {stageNames.map((n, i) => (
              <li key={n} className={i < stage ? "done" : i === stage ? "current" : ""}>
                {n}
              </li>
            ))}
          </ol>
          {edgeUrl ? (
            <figure className="edge-preview">
              <img src={edgeUrl} alt={t.edgePreview} />
              <figcaption>{t.edgePreview}</figcaption>
            </figure>
          ) : null}
        </div>
      ) : null}

      <div className="compare-wrap" data-tool-output hidden={phase !== "done"}>
        <div className="compare">
          <canvas ref={photoCanvasRef} className="compare-img" role="img" aria-label={t.photoLabel} />
          <div className="compare-art" style={{ clipPath: `inset(0 0 0 ${comparePos}%)` }}>
            <canvas ref={artCanvasRef} className="compare-img" role="img" aria-label={t.artLabel} />
          </div>
          <span className="compare-divider" style={{ left: `${comparePos}%` }} aria-hidden="true" />
          <span className="compare-tag left">{t.photoLabel}</span>
          <span className="compare-tag right">{t.artLabel}</span>
          <input
            type="range"
            className="compare-range"
            min={0}
            max={100}
            value={comparePos}
            onChange={(e) => setComparePos(Number(e.target.value))}
            aria-label={t.compareLabel}
            aria-valuetext={`${comparePos}%`}
          />
        </div>

        <div className="result-toolbar">
          <a
            className="btn-primary"
            href={downloadHref ?? undefined}
            download={downloadHref ? `coloring-page-${style}-${paper}.png` : undefined}
            aria-disabled={downloadHref ? undefined : "true"}
            onClick={(e) => {
              if (!downloadHref) {
                e.preventDefault();
                void triggerDownload();
              } else {
                track("download", { format: "png", paper, style });
              }
            }}
          >
            {t.download}
          </a>
          <button type="button" className="btn-secondary" onClick={printPage}>
            {t.print}
          </button>
          <button type="button" className="btn-secondary" onClick={() => void savePdf()} disabled={pdfBusy}>
            {t.pdf}
          </button>
          <button type="button" className="btn-secondary" onClick={() => void share()}>
            {copied ? t.shareCopied : t.share}
          </button>
          <label className="paper-label" htmlFor="photo-paper">
            {t.paperLabel}
            <select
              id="photo-paper"
              className="tool-select"
              value={paper}
              onChange={(e) => {
                const p = e.target.value as PaperSize;
                paperRef.current = p;
                setPaper(p);
                if (cvRef.current) recompose(cvRef.current, p);
              }}
            >
              <option value="letter">{t.paperLetter}</option>
              <option value="a4">{t.paperA4}</option>
            </select>
          </label>
        </div>
        <p className="result-note">{t.downloadNote}</p>
        {copied ? (
          <p className="share-note" role="status">
            {t.shareCopied}
          </p>
        ) : null}

        <div className="thumb-strip">
          <p className="thumb-title">{t.thumbsLabel}</p>
          <div className="thumb-row">
            {LINE_STYLES.map((l) => {
              const th = thumbs[l.value];
              return (
                <button
                  key={l.value}
                  type="button"
                  className={`thumb${style === l.value ? " selected" : ""}`}
                  aria-pressed={style === l.value}
                  onClick={() => switchStyle(l.value)}
                >
                  {typeof th === "string" && th !== "pending" ? (
                    <img src={th} alt="" />
                  ) : (
                    <span className="thumb-pending">{t.thumbLoading}</span>
                  )}
                  <span className="thumb-name">{l.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {printUrl ? createPortal(<div id="print-sheet"><img src={printUrl} alt="" /></div>, document.body) : null}
    </section>
  );
}

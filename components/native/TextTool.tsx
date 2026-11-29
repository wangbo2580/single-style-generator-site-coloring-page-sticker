"use client";

// Text to Coloring Page — describes a scene, the server draws the page.
//
// The description is sent to this site's own Worker (/api/generate/text),
// which draws the page with the cloud model when it is connected. Until the
// owner adds the Replicate key the Worker answers 503 replicate_not_connected
// and this
// tool shows its honest not-connected state (with the free photo converter
// pointed at), never a fake result.
//
// QA hooks: the description input carries data-tool-input="description", the primary
// button data-primary, the result/error container data-tool-output.

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { UiStrings } from "../../lib/ui-strings";
import { composeSheet, sheetPdfBlob } from "../../lib/coloring-sheet";

type Props = {
  s: UiStrings;
  placeholder?: string;
  privacy?: ReactNode;
};

type Phase = "idle" | "working" | "done";
type Notice =
  | { kind: "none" }
  | { kind: "not-connected" }
  | { kind: "plan-soon" }
  | { kind: "error"; message: string }
  | { kind: "quota" };

export default function TextTool({ s, placeholder, privacy }: Props) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [description, setDescription] = useState("");
  const [notice, setNotice] = useState<Notice>({ kind: "none" });
  const [elapsed, setElapsed] = useState(0);
  const [sheetNote, setSheetNote] = useState<string | null>(null);

  const areaRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetRef = useRef<HTMLCanvasElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const printRef = useRef<HTMLImageElement | null>(null);

  const notReady = phase !== "working" && description.trim().length === 0;

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => stopTimer, [stopTimer]);

  const drawResult = useCallback(async (base64: string, remaining: number | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const img = new Image();
    img.src = `data:image/png;base64,${base64}`;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("image_decode_failed"));
    });
    const sheet = composeSheet(img, img.width, img.height);
    sheetRef.current = sheet;
    if (printRef.current) printRef.current.src = sheet.toDataURL("image/jpeg", 0.9);
    const dw = 480;
    const dh = Math.round((dw * 3508) / 2480);
    canvas.width = dw;
    canvas.height = dh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, dw, dh);
    const fit = Math.min(dw / img.width, dh / img.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img,
      Math.round((dw - img.width * fit) / 2),
      Math.round((dh - img.height * fit) / 2),
      Math.round(img.width * fit),
      Math.round(img.height * fit),
    );
    setSheetNote(remaining === null ? null : `${remaining} ${s.text.remaining}`);
    setPhase("done");
  }, [s.text.remaining]);

  const submit = useCallback(async () => {
    const text = description.trim();
    if (!text) {
      areaRef.current?.focus();
      return;
    }
    if (phase === "working") return;
    setPhase("working");
    setNotice({ kind: "none" });
    setSheetNote(null);
    setElapsed(0);
    stopTimer();
    timerRef.current = setInterval(() => setElapsed((value) => value + 1), 1000);
    try {
      const response = await fetch("/api/generate/text", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ description: text, size: "portrait" }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string; image_png_base64?: string; pages_remaining?: number; tier?: string }
        | null;
      stopTimer();
      if (response.ok && payload?.image_png_base64) {
        await drawResult(payload.image_png_base64, typeof payload.pages_remaining === "number" ? payload.pages_remaining : null);
        return;
      }
      const code = payload?.error ?? "";
      if (response.status === 503 && code === "replicate_not_connected") {
        setNotice({ kind: "not-connected" });
      } else if (response.status === 401 || code === "upgrade_required") {
        setNotice({ kind: "plan-soon" });
      } else if (code === "quota_exhausted") {
        setNotice({ kind: "quota" });
      } else if (response.status === 400 && code === "moderation_blocked") {
        setNotice({ kind: "error", message: s.text.errModeration });
      } else if (response.status === 429) {
        setNotice({ kind: "error", message: s.text.errRateLimited });
      } else if (response.status === 400) {
        setNotice({ kind: "error", message: s.text.errInvalid });
      } else {
        setNotice({ kind: "error", message: s.text.errProvider });
      }
      setPhase("idle");
    } catch {
      stopTimer();
      setNotice({ kind: "error", message: s.text.errProvider });
      setPhase("idle");
    }
  }, [description, drawResult, phase, s.text.errInvalid, s.text.errModeration, s.text.errProvider, s.text.errQuota, s.text.errRateLimited, stopTimer]);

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

  const [emptyNudge, setEmptyNudge] = useState(false);

  const onPrimary = useCallback(() => {
    if (notReady) {
      setEmptyNudge(true);
      areaRef.current?.focus();
      return;
    }
    void submit();
  }, [notReady, submit]);

  const stageLine = elapsed < 3 ? s.text.stageSend : s.text.stageDraw;
  const progressWidth = phase === "working" ? Math.min(96, 12 + elapsed * 2) : phase === "done" ? 100 : 0;

  // data-state names the honest terminal states too: after a start that the
  // server cannot serve (the key is not connected yet), the tool must not read
  // as its arrival "waiting" state again — the real-use run measures the state
  // after a start, and a blocked tool is neither waiting nor done.
  const stateName =
    phase === "done"
      ? "result"
      : notice.kind === "none"
        ? phase
        : notice.kind === "not-connected"
          ? "not-connected"
          : notice.kind === "plan-soon"
            ? "plan-soon"
            : "error";

  return (
    <div className="tool-card ink-card" data-tool="text-to-coloring-page" data-capability="text-to-coloring-page" data-operation="text-line-art" data-state={stateName}>
      <span className="paper-tab">{s.text.paperTab}</span>

      <label className="field-label" htmlFor="description">{s.text.label}</label>
      <input
        ref={areaRef}
        id="description"
        name="description"
        type="text"
        data-tool-input="description"
        value={description}
        placeholder={placeholder ?? "a sailboat on a calm lake with two seagulls"}
        onChange={(event) => {
          setDescription(event.target.value);
          setEmptyNudge(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            void submit();
          }
        }}
      />

      {emptyNudge ? (
        <p className="form-nudge" role="status">{s.text.errInvalid}</p>
      ) : null}

      <div className="tool-controls">
        <button
          type="button"
          className="btn-primary"
          data-primary
          data-jtbd-action
          aria-disabled={notReady ? "true" : undefined}
          onClick={onPrimary}
        >
          {phase === "working" ? s.text.startWorking : notReady ? s.text.startNotReady : s.text.startReady}
        </button>
      </div>

      <div className="example-row">
        <button
          type="button"
          className="quiet-link"
          data-shipsite-example
          onClick={() => {
            setDescription(s.text.examplePrompt);
            areaRef.current?.focus();
          }}
        >
          {s.text.tryExample}
        </button>
        <p className="example-credit" data-shipsite-example-credit>
          {s.text.exampleCredit}{" "}
          <a href="https://en.wikisource.org/wiki/A_Child%27s_Garden_of_Verses" target="_blank" rel="noreferrer">
            {s.text.exampleCreditSource}
          </a>
        </p>
      </div>

      <div className={`working${phase === "working" ? " is-live" : ""}`} role="status">
        <p className="stage">{phase === "working" ? `${stageLine} (${elapsed}s)` : phase === "done" ? s.text.resultCaption : ""}</p>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressWidth}>
          <span style={{ width: `${progressWidth}%` }} />
        </div>
      </div>

      {notice.kind === "not-connected" ? (
        <div className="tool-notice" role="status">
          <h3>{s.text.notConnectedTitle}</h3>
          <p>{s.text.notConnectedBody}</p>
          <a className="quiet-link" href="/photo-to-coloring-page/">{s.text.photoToolCta}</a>
        </div>
      ) : notice.kind === "plan-soon" ? (
        <div className="tool-notice" role="status">
          <h3>{s.text.planSoonTitle}</h3>
          <p>{s.text.planSoonBody}</p>
          <a className="quiet-link" href="/photo-to-coloring-page/">{s.text.photoToolCta}</a>
        </div>
      ) : notice.kind === "quota" ? (
        <div className="tool-notice" role="status">
          <h3>{s.text.errQuota}</h3>
          <a className="quiet-link" href="/pricing/">{s.pricing.comingSoon}</a>
        </div>
      ) : notice.kind === "error" ? (
        <div className="tool-notice" role="alert">
          <p>{notice.message}</p>
        </div>
      ) : null}

      <div className="result" data-tool-output>
        <figure>
          <div className="result-canvas-wrap">
            <canvas ref={canvasRef} width={480} height={679} />
          </div>
          <figcaption>{phase === "done" ? s.text.resultCaption : ""}{sheetNote ? ` — ${sheetNote}` : ""}</figcaption>
        </figure>
        <div className="result-side">
          <div className="result-actions">
            {phase === "done" ? (
              <>
                <button type="button" className="btn-secondary" onClick={downloadPng}>{s.sheet.downloadPng}</button>
                <button type="button" className="btn-secondary" onClick={downloadPdf}>{s.sheet.downloadPdf}</button>
                <button type="button" className="btn-secondary" onClick={onPrint}>{s.sheet.print}</button>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {privacy}

      <img ref={printRef} className="print-sheet" alt="" aria-hidden="true" src={PRINT_BLANK} />
    </div>
  );
}

const PRINT_BLANK =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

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

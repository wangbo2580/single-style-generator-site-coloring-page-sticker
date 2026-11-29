"use client";

// The home tool: a typed description becomes a printable black-and-white
// line-art page, drawn by the cloud model behind /api/generate (paid plans).
// Every word the visitor reads here comes from ui-strings.

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { jsPDF } from "jspdf";
import type { UiStrings } from "@/lib/ui-strings";
import { onExample, track } from "@/lib/events";

type Phase = "idle" | "working" | "done";
type ErrorKind = "empty" | "auth" | "quota" | "rate" | "key" | "moderation" | "server";

export function TextToColoringTool({ strings: s }: { strings: UiStrings }) {
  const t = s.textTool;
  const [value, setValue] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [stage, setStage] = useState(0);
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [resultDesc, setResultDesc] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError] = useState<ErrorKind | null>(null);
  const [paper, setPaper] = useState<"letter" | "a4">("letter");
  const [printing, setPrinting] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  const ready = value.trim().length > 0;
  const stageNames = [t.stageSend, t.stageDraw, t.stageFinish];

  const run = useCallback(
    async (input?: string) => {
      const desc = (input ?? value).trim().slice(0, 500);
      if (!desc) {
        setError("empty");
        track("generate_error", { reason: "empty" });
        return;
      }
      setError(null);
      setResultUrl(null);
      setDownloadUrl(null);
      setRemaining(null);
      setPhase("working");
      setStage(0);
      setProgress(0.08);
      track("generate_started", { chars: desc.length });
      setStage(1);
      const bump = window.setInterval(() => setProgress((p) => Math.min(p + 0.04, 0.9)), 700);
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ description: desc, size: "1024x1024" }),
        });
        const data = (await res.json().catch(() => null)) as
          | { image_png_base64?: string; remaining?: number; error?: string }
          | null;
        window.clearInterval(bump);
        if (res.ok && data?.image_png_base64) {
          setStage(2);
          setProgress(1);
          setResultUrl(`data:image/png;base64,${data.image_png_base64}`);
          setResultDesc(desc);
          if (typeof data.remaining === "number") setRemaining(data.remaining);
          setPhase("done");
          track("generate_result", {});
        } else {
          const code = data?.error ?? "";
          const kind: ErrorKind =
            code === "moderation_blocked"
              ? "moderation"
              : res.status === 401
                ? "auth"
                : res.status === 402
                  ? "quota"
                  : res.status === 429
                    ? "rate"
                    : res.status === 503
                      ? "key"
                      : code === "invalid_request"
                        ? "empty"
                        : "server";
          setError(kind);
          setPhase("idle");
          track("generate_error", { status: res.status, code });
        }
      } catch {
        window.clearInterval(bump);
        setError("server");
        setPhase("idle");
        track("generate_error", { reason: "network" });
      }
    },
    [value],
  );

  useEffect(
    () =>
      onExample((text: string) => {
        setValue(text);
        void run(text);
      }),
    [run],
  );

  // Blob URL for the download: data: URLs don't download reliably in WebKit.
  useEffect(() => {
    if (!resultUrl) {
      setDownloadUrl(null);
      return;
    }
    let url: string | null = null;
    fetch(resultUrl)
      .then((r) => r.blob())
      .then((b) => {
        url = URL.createObjectURL(b);
        setDownloadUrl(url);
      })
      .catch(() => setDownloadUrl(resultUrl));
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [resultUrl]);

  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    const id = window.setTimeout(() => window.print(), 80);
    return () => {
      window.removeEventListener("afterprint", done);
      window.clearTimeout(id);
    };
  }, [printing]);

  const onPrimary = () => {
    if (phase === "working") return;
    if (!ready) {
      setError("empty");
      track("generate_error", { reason: "empty" });
      return;
    }
    void run();
  };

  const doPdf = async () => {
    if (!resultUrl) return;
    setPdfBusy(true);
    try {
      const doc = new jsPDF({ unit: "in", format: paper === "letter" ? "letter" : "a4" });
      const pw = doc.internal.pageSize.getWidth();
      const ph = doc.internal.pageSize.getHeight();
      const side = Math.min(pw, ph) - 1.1;
      doc.addImage(resultUrl, "PNG", (pw - side) / 2, (ph - side) / 2, side, side);
      doc.save(`coloring-page-${paper}.pdf`);
    } finally {
      setPdfBusy(false);
    }
  };

  const errorBody: Record<Exclude<ErrorKind, "empty">, { title: string; body: string }> = {
    auth: { title: t.errorAuthTitle, body: t.errorAuth },
    quota: { title: t.errorQuotaTitle, body: t.errorQuota },
    rate: { title: t.errorRateTitle, body: t.errorRate },
    server: { title: t.errorServerTitle, body: t.errorServer },
    key: { title: t.errorKeyTitle, body: t.errorKey },
    moderation: { title: t.errorModerationTitle, body: t.errorModeration },
  };

  return (
    <section className="tool-card" aria-label={t.cardLabel}>
      <label className="field-label" htmlFor="cg-description">
        {t.cardLabel}
      </label>
      <textarea
        id="cg-description"
        className="tool-textarea"
        placeholder={t.placeholder}
        maxLength={500}
        rows={4}
        value={value}
        aria-describedby="cg-desc-hint"
        onChange={(e) => {
          setValue(e.target.value);
          if (error === "empty") setError(null);
        }}
      />
      <p className="field-hint" id="cg-desc-hint">
        {value.length >= 500 ? t.truncatedNote : t.examplesHint}
      </p>
      <div className="example-chips">
        {s.home.examples.map((ex) => (
          <button key={ex} type="button" className="chip" onClick={() => { setValue(ex); void run(ex); }}>
            {ex}
          </button>
        ))}
      </div>
      <div className="generate-row">
        <button
          type="button"
          className="btn-primary generate-btn"
          data-tool-primary
          aria-disabled={phase === "working" || !ready ? "true" : undefined}
          onClick={onPrimary}
        >
          {phase === "working" ? t.working : ready ? t.ready : t.notReady}
        </button>
      </div>
      <p className="free-facts">{t.freeFacts}</p>

      {phase === "working" ? (
        <div className="result progressing" data-state="progressing">
          <p className="stage-current">{stageNames[stage]}</p>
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
            {stageNames.map((name, i) => (
              <li key={name} className={i < stage ? "done" : i === stage ? "current" : undefined}>
                {name}
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {error === "empty" ? (
        <p className="tool-error" role="alert">
          {t.errorEmpty}
        </p>
      ) : null}
      {error && error !== "empty" ? (
        <div className="result error" data-state="error" role="alert">
          <h3 className="error-title">{errorBody[error].title}</h3>
          <p>{errorBody[error].body}</p>
          <div className="error-actions">
            {error === "auth" ? (
              <>
                <a
                  className="btn-secondary"
                  href={`/api/auth/google/start?return_to=${encodeURIComponent("/")}`}
                  data-shipsite-google-login
                >
                  {t.signInCta}
                </a>
                <a className="quiet-link" href="/pricing/">
                  {t.seePlans}
                </a>
              </>
            ) : null}
            {error === "quota" ? (
              <>
                <a className="btn-primary" href="/api/pay/checkout?plan=starter" data-shipsite-checkout data-product="starter">
                  {t.upgradeCta}
                </a>
                <a className="quiet-link" href="/pricing/">
                  {t.getMore}
                </a>
              </>
            ) : null}
            {error === "key" ? (
              <a className="quiet-link" href="/photo-to-coloring-page/">
                {t.photoLink}
              </a>
            ) : null}
          </div>
        </div>
      ) : null}

      {phase === "done" && resultUrl ? (
        <div className="result done" data-state="result">
          <h3 className="result-title">{t.resultTitle}</h3>
          <figure className="result-figure">
            <img src={resultUrl} alt={`${t.resultAltPrefix}: ${resultDesc}`} width={1024} height={1024} />
          </figure>
          <div className="result-toolbar">
            <a className="btn-primary" download="coloring-page.png" href={downloadUrl ?? resultUrl}>
              {t.download}
            </a>
            <button type="button" className="btn-secondary" onClick={() => setPrinting(true)}>
              {t.print}
            </button>
            <button type="button" className="btn-secondary" onClick={() => void doPdf()} disabled={pdfBusy}>
              {t.pdf}
            </button>
            <label className="paper-label">
              {t.paperLabel}
              <select value={paper} onChange={(e) => setPaper(e.target.value as "letter" | "a4")}>
                <option value="letter">{t.paperLetter}</option>
                <option value="a4">{t.paperA4}</option>
              </select>
            </label>
          </div>
          <p className="result-note">{t.resultNote}</p>
          {remaining !== null ? (
            <p className="remaining">
              {remaining === 1 ? t.remainingOne : t.remainingMany.replace("{n}", String(remaining))}
            </p>
          ) : null}
          <a className="quiet-link" href="/photo-to-coloring-page/">
            {t.photoLink}
          </a>
        </div>
      ) : null}

      {printing && resultUrl
        ? createPortal(
            <div id="print-sheet">
              <img src={resultUrl} alt="" />
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}

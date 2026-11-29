"use client";

// The contact form. Posts to this site's own Worker, which validates the
// payload, rate-limits to 5 messages per hour and stores the message in the
// site's D1 table (contact_messages). The status line below the form is the
// contract's <p data-shipsite-status role="status" aria-live="polite"> and
// always ends up saying whether the message was stored.

import { useCallback, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { UiStrings } from "../../lib/ui-strings";

type Status = { kind: "idle" | "working" | "sent" | "error"; text: string };

export default function ContactForm({ s }: { s: UiStrings }) {
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });
  const formRef = useRef<HTMLFormElement | null>(null);

  const onSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (status.kind === "working") return;
      const form = formRef.current;
      if (!form) return;
      const data = new FormData(form);
      const name = String(data.get("name") ?? "").trim();
      const email = String(data.get("email") ?? "").trim();
      const topic = String(data.get("topic") ?? "other");
      const message = String(data.get("message") ?? "").trim();
      if (!email.includes("@")) {
        setStatus({ kind: "error", text: s.contact.errEmail });
        return;
      }
      if (!message) {
        setStatus({ kind: "error", text: s.contact.errRequired });
        return;
      }
      setStatus({ kind: "working", text: s.contact.sending });
      try {
        const response = await fetch("/api/_site/contact", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name, email, topic, message }),
        });
        if (response.ok) {
          setStatus({ kind: "sent", text: s.contact.sent });
          form.reset();
          void fetch("/api/_site/events", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ name: "contact-submit", path: "/contact/" }),
          }).catch(() => {});
          return;
        }
        if (response.status === 429) {
          setStatus({ kind: "error", text: s.contact.errRate });
          return;
        }
        setStatus({ kind: "error", text: s.contact.errGeneric });
      } catch {
        setStatus({ kind: "error", text: s.contact.errGeneric });
      }
    },
    [s.contact.errEmail, s.contact.errGeneric, s.contact.errRate, s.contact.errRequired, s.contact.sending, s.contact.sent, status.kind],
  );

  return (
    <form className="contact-form" data-shipsite-contact ref={formRef} onSubmit={(event) => void onSubmit(event)} noValidate>
      <div className="form-row">
        <label htmlFor="contact-name">{s.contact.name}</label>
        <input id="contact-name" name="name" type="text" autoComplete="name" placeholder={s.contact.namePlaceholder} />
      </div>
      <div className="form-row">
        <label htmlFor="contact-email">{s.contact.email} <span aria-hidden="true">*</span></label>
        <input id="contact-email" name="email" type="email" autoComplete="email" required placeholder={s.contact.emailPlaceholder} />
      </div>
      <div className="form-row">
        <label htmlFor="contact-topic">{s.contact.topic}</label>
        <span className="select-wrap wide">
          <select id="contact-topic" name="topic" defaultValue="result">
            <option value="result">{s.contact.topicResult}</option>
            <option value="billing">{s.contact.topicBilling}</option>
            <option value="privacy">{s.contact.topicPrivacy}</option>
            <option value="other">{s.contact.topicOther}</option>
          </select>
        </span>
      </div>
      <div className="form-row">
        <label htmlFor="contact-message">{s.contact.message} <span aria-hidden="true">*</span></label>
        <textarea id="contact-message" name="message" rows={6} required placeholder={s.contact.messagePlaceholder} />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn-primary">
          {status.kind === "working" ? s.contact.sending : s.contact.send}
        </button>
        <p className="status-line" data-shipsite-status role="status" aria-live="polite">
          {status.kind === "sent" ? `✓ ${status.text}` : status.text}
        </p>
      </div>
    </form>
  );
}

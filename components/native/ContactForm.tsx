"use client";

import { useState, type FormEvent } from "react";
import type { UiStrings } from "@/lib/ui-strings";

// The contact form. Posts to the site's own Worker (/api/_site/contact),
// which stores the message in D1; the status line reports the result.

const TOPICS = ["wrong-result", "feature-idea", "billing", "privacy"] as const;

export function ContactForm({ strings: s }: { strings: UiStrings }) {
  const [topic, setTopic] = useState<string>("wrong-result");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");

  const topicLabel = (value: string): string => {
    if (value === "wrong-result") return s.contact.topicResult;
    if (value === "feature-idea") return s.contact.topicFeature;
    if (value === "billing") return s.contact.topicBilling;
    return s.contact.topicPrivacy;
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic: topicLabel(topic), email, message }),
      });
      if (res.ok) {
        setState("ok");
        setMessage("");
      } else {
        setState("error");
      }
    } catch {
      setState("error");
    }
  }

  return (
    <form data-shipsite-contact className="outline-card contact-card" onSubmit={submit}>
      <h2>{s.contact.formTitle}</h2>
      <div className="field">
        <label className="field-label" htmlFor="contact-topic">
          {s.contact.topicLabel}
        </label>
        <select id="contact-topic" name="topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {TOPICS.map((value) => (
            <option key={value} value={value}>
              {topicLabel(value)}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label className="field-label" htmlFor="contact-email">
          {s.contact.emailLabel}
        </label>
        <input
          id="contact-email"
          type="email"
          name="email"
          required
          value={email}
          placeholder={s.contact.emailPlaceholder}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="contact-message">
          {s.contact.messageLabel}
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          required
          value={message}
          placeholder={s.contact.messagePlaceholder}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>
      <div className="tool-actions">
        <button className="btn-primary" type="submit" disabled={state === "sending"}>
          {state === "sending" ? s.contact.sending : s.contact.sendLabel}
        </button>
      </div>
      <p
        data-shipsite-status
        role="status"
        aria-live="polite"
        className="status-line"
        data-state={state === "ok" ? "ok" : state === "error" ? "error" : undefined}
      >
        {state === "ok" ? s.contact.sent : state === "error" ? s.contact.failed : ""}
      </p>
    </form>
  );
}

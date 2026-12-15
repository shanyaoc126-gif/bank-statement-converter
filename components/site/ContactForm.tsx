"use client";

import { useState, type FormEvent } from "react";

import type { UiStrings } from "@/lib/ui-strings";
import { formatMessage } from "@/lib/ui-strings";

// The contact form: the site's own code posts it to the site's own Worker
// (POST /api/_site/contact), which stores the message in D1 and answers so
// this form can report whether the message was stored.

type ContactState = "" | "sending" | "ok" | "bad";

export function ContactForm({ strings: t }: { strings: UiStrings }) {
  const [state, setState] = useState<ContactState>("");
  const [replyTo, setReplyTo] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!email || !message) {
      setState("bad");
      return;
    }
    setState("sending");
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: window.location.pathname,
          email,
          message,
        }),
      });
      if (!response.ok) throw new Error(`status ${response.status}`);
      setReplyTo(email);
      setState("ok");
      form.reset();
    } catch {
      setState("bad");
    }
  }

  const statusText =
    state === "sending"
      ? t.contactSending
      : state === "ok"
        ? formatMessage(t.contactStored, { email: replyTo })
        : state === "bad"
          ? t.contactFailed
          : "";
  const statusClass =
    state === "ok" ? " ss-contact-status ok" : state === "bad" ? " ss-contact-status bad" : " ss-contact-status";

  return (
    <form data-shipsite-contact className="ss-contact-form" onSubmit={onSubmit}>
      <div className="ss-field">
        <label htmlFor="contact-email">{t.contactEmailLabel}</label>
        <input
          className="ss-input"
          id="contact-email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
        <p className="ss-file-hint">{t.contactEmailHint}</p>
      </div>
      <div className="ss-field">
        <label htmlFor="contact-message">{t.contactMessageLabel}</label>
        <textarea
          className="ss-input"
          id="contact-message"
          name="message"
          rows={6}
          required
        />
        <p className="ss-file-hint">{t.contactMessageHint}</p>
      </div>
      <button className="ss-primary" type="submit" aria-busy={state === "sending" || undefined}>
        {state === "sending" ? t.contactSending : t.contactSend}
      </button>
      <p data-shipsite-status role="status" aria-live="polite" className={statusClass}>
        {statusText}
      </p>
    </form>
  );
}

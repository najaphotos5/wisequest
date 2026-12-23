"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { site } from "@/lib/site";

type Status = "idle" | "sending" | "sent" | "error";

/** Shows the contact address with a Copy button, for visitors whose email app does not open. */
function CopyAddress({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-3 text-sm">
      <span className="text-muted">Email app did not open? Write to us at</span>
      <a href={`mailto:${email}`} className="font-semibold underline">{email}</a>
      <button type="button" onClick={copy} className="rounded-lg border border-line px-3 py-1 text-sm font-semibold hover:bg-brand-soft" aria-label={`Copy the email address ${email}`}>
        {copied ? "Copied ✓" : "Copy"}
      </button>
      <span role="status" className="sr-only">{copied ? "Email address copied" : ""}</span>
    </div>
  );
}

/**
 * Posts form fields as JSON to site.formEndpoint (Formspree, Web3Forms, …).
 * With no endpoint configured, it opens the visitor's email app instead.
 */
export function Form({ subject, children, submitLabel = "Send" }: { subject: string; children: ReactNode; submitLabel?: string }) {
  const [status, setStatus] = useState<Status>("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (data._gotcha) return; // honeypot

    if (!site.formEndpoint) {
      const body = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n");
      window.location.href = `mailto:${(site.formRecipients.length ? site.formRecipients : [site.contact.email]).join(",")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch(site.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ _subject: subject, ...data }),
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  const fallbackEmail = site.contact.email || site.formRecipients[0] || "";

  if (status === "sent") {
    return (
      <div role="status" className="rounded-2xl bg-brand-soft p-8 text-center">
        <p className="font-serif text-2xl font-semibold">Thank you!</p>
        <p className="mt-2 text-muted">We’ve received your message and will be in touch soon. {site.contact.hours}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {children}
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {status === "error" && (
        <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          Sorry, something went wrong. Please try again{site.contact.email ? ` or email us at ${site.contact.email}` : ""}.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn-primary px-7 py-3 text-base" disabled={status === "sending"}>
          {status === "sending" ? "Sending…" : submitLabel}
        </button>
        <p className="text-xs text-muted">
          We only use your details to reply to you. <Link href="/privacy" className="underline">Privacy</Link>
        </p>
      </div>
      {!site.formEndpoint && fallbackEmail && <CopyAddress email={fallbackEmail} />}
    </form>
  );
}

const inputCls = "mt-1 block w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-ink placeholder:text-muted/70 focus:border-brand";

export function Field({ label, name, type = "text", required, hint, ...rest }: { label: string; name: string; type?: string; required?: boolean; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">
        {label} {required ? <span className="text-accent" aria-hidden="true">*</span> : <span className="font-normal text-muted">(optional)</span>}
      </span>
      <input type={type} name={name} required={required} className={inputCls} {...rest} />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, name, required, rows = 4, placeholder }: { label: string; name: string; required?: boolean; rows?: number; placeholder?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">
        {label} {required ? <span className="text-accent" aria-hidden="true">*</span> : <span className="font-normal text-muted">(optional)</span>}
      </span>
      <textarea name={name} required={required} rows={rows} placeholder={placeholder} className={inputCls} />
    </label>
  );
}

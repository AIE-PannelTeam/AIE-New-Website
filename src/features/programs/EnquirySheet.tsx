"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useScrollLock } from "@/hooks/useScrollLock";
import { track } from "@/lib/analytics/track";
import { formatPhone, telHref } from "@/lib/format";
import { CONSENT_TEXT, enquirySchema, type EnquiryInput } from "@/lib/validation/enquiry";
import styles from "./Sheet.module.css";

export type Channel = "whatsapp" | "callback" | "form";

type Payload = Omit<EnquiryInput, "name" | "mobile" | "isMinor" | "guardianName" | "guardianMobile" | "consent" | "company" | "channel">;

const TITLES: Record<Channel, string> = {
  whatsapp: "Send your ticket",
  form: "Send your admission request",
  callback: "Request a callback",
};

/**
 * Two-field enquiry sheet (+ guardian block for under-18s). Saves the enquiry
 * first; for WhatsApp, a tab is opened during the tap (so popup blockers allow
 * it) and pointed at wa.me once the enquiry is saved.
 */
export function EnquirySheet({
  open,
  channel,
  payload,
  waHref,
  phone,
  onClose,
  onSent,
  source = "programs_ticket",
  title,
  intro,
  waAlt = null,
}: {
  open: boolean;
  channel: Channel;
  payload: Payload;
  waHref: string | null;
  phone: string | null;
  onClose: () => void;
  /** called right after the enquiry is saved (ticket tear) */
  onSent?: (channel: Channel) => void;
  /** analytics "source" for enquiry_start / enquiry_submit */
  source?: string;
  /** heading instead of the default for the channel */
  title?: string;
  /** line under the heading, e.g. the prefilled exam */
  intro?: ReactNode;
  /** form / callback: "Prefer WhatsApp?" link to chat instead (user request 2026-12-24) */
  waAlt?: string | null;
}) {
  const alt = channel !== "whatsapp" ? waAlt : null;
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [minor, setMinor] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [publicId, setPublicId] = useState<string | null>(null);
  const [waOpened, setWaOpened] = useState(false);

  useScrollLock(open);
  useFocusTrap(panel, open, onClose);

  useEffect(() => {
    if (!open) return;
    track("enquiry_start", { source, channel });
    /* eslint-disable react-hooks/set-state-in-effect */
    setErrors({});
    setFailure(null);
    setPublicId(null);
    setWaOpened(false);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, channel, source]);

  if (!open) return null;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const input: EnquiryInput = {
      ...payload,
      name: String(f.get("name") ?? ""),
      mobile: String(f.get("mobile") ?? ""),
      isMinor: minor,
      guardianName: String(f.get("guardianName") ?? ""),
      guardianMobile: String(f.get("guardianMobile") ?? ""),
      consent: f.get("consent") === "on",
      company: String(f.get("company") ?? ""),
      channel,
    } as EnquiryInput;

    const check = enquirySchema.safeParse(input);
    if (!check.success) {
      const next: Record<string, string> = {};
      for (const i of check.error.issues) next[String(i.path[0])] ??= i.message;
      setErrors(next);
      e.currentTarget.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    setErrors({});
    setFailure(null);

    // Open the WhatsApp tab inside the tap; filled in after the save.
    const win = channel === "whatsapp" && waHref ? window.open("", "_blank") : null;
    setBusy(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as { publicId?: string; error?: string; fields?: Record<string, string> };
      if (!res.ok || !data.publicId) {
        win?.close();
        if (data.fields) setErrors(data.fields);
        setFailure(data.error ?? "We could not send your request. Please call us.");
        return;
      }
      setPublicId(data.publicId);
      track("enquiry_submit", { source, channel });
      onSent?.(channel);
      if (channel === "whatsapp" && waHref) {
        track("whatsapp_click", { source });
        if (win) {
          win.opener = null;
          win.location.href = waHref;
          setWaOpened(true);
        }
      }
    } catch {
      win?.close();
      setFailure("No connection. Please try again, or call us.");
    } finally {
      setBusy(false);
    }
  };

  const err = (k: string) =>
    errors[k] ? (
      <span id={`${titleId}-${k}`} className={styles.error}>
        {errors[k]}
      </span>
    ) : null;
  const invalid = (k: string) => ({
    "aria-invalid": Boolean(errors[k]) || undefined,
    "aria-describedby": errors[k] ? `${titleId}-${k}` : undefined,
  });

  return createPortal(
    <div className={styles.root}>
      <div className={styles.scrim} onClick={onClose} aria-hidden="true" />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} className={styles.panel}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {publicId ? "Request received" : (title ?? TITLES[channel])}
          </h2>
          <button type="button" className={styles.close} onClick={onClose}>
            <span className="visually-hidden">Close</span>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {publicId ? (
          <div className={styles.success} role="status">
            <p>
              Request received. Your enquiry number is <strong className={styles.publicId}>{publicId}</strong>.
            </p>
            <p className={styles.muted}>
              {channel === "callback" ? "Our team will call you soon." : "Our team will contact you with batch details."}
            </p>
            <div className={styles.actions}>
              {channel === "whatsapp" && waHref && (
                <Button href={waHref} variant="whatsapp" size="md">
                  {waOpened ? "Open WhatsApp again" : "Open WhatsApp"}
                </Button>
              )}
              {alt && (
                <Button href={alt} variant="whatsapp" size="md" onClick={() => track("whatsapp_click", { source })}>
                  Chat on WhatsApp
                </Button>
              )}
              <Button variant="outline" size="md" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className={styles.form}>
            <p className={styles.muted}>{intro ?? "So our team can confirm your batch. Takes 10 seconds."}</p>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Your name</span>
              <input name="name" autoComplete="name" className={styles.input} maxLength={80} required {...invalid("name")} />
              {err("name")}
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Mobile number</span>
              <span className={styles.phoneWrap}>
                <span className={styles.prefix} aria-hidden="true">
                  +91
                </span>
                <input
                  name="mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  className={styles.input}
                  maxLength={14}
                  required
                  {...invalid("mobile")}
                />
              </span>
              {err("mobile")}
            </label>

            <label className={styles.check}>
              <input type="checkbox" checked={minor} onChange={(e) => setMinor(e.target.checked)} />
              <span>I am under 18</span>
            </label>

            {minor && (
              <fieldset className={styles.guardian}>
                <legend className={styles.fieldLabel}>Parent or guardian</legend>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Their name</span>
                  <input name="guardianName" className={styles.input} maxLength={80} {...invalid("guardianName")} />
                  {err("guardianName")}
                </label>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Their mobile number</span>
                  <input name="guardianMobile" type="tel" inputMode="numeric" className={styles.input} maxLength={14} {...invalid("guardianMobile")} />
                  {err("guardianMobile")}
                </label>
              </fieldset>
            )}

            <label className={styles.check}>
              <input name="consent" type="checkbox" {...invalid("consent")} />
              <span>{minor ? CONSENT_TEXT.minor : CONSENT_TEXT.adult}</span>
            </label>
            {err("consent")}

            {/* honeypot */}
            <div className={styles.hp} aria-hidden="true">
              <label>
                Company
                <input name="company" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            {failure && (
              <p className={styles.failure} role="alert">
                {failure}
                {phone && (
                  <>
                    {" "}
                    <a href={telHref(phone)}>{formatPhone(phone)}</a>
                  </>
                )}
              </p>
            )}

            <Button type="submit" variant={channel === "whatsapp" ? "whatsapp" : "accent"} size="lg" loading={busy}>
              {channel === "whatsapp" ? "Save and open WhatsApp" : channel === "callback" ? "Request a callback" : "Send request"}
            </Button>
            {alt && (
              <p className={styles.waAlt}>
                <span>Prefer WhatsApp?</span>
                <Button href={alt} variant="whatsapp" size="sm" onClick={() => track("whatsapp_click", { source })}>
                  Chat with us
                </Button>
              </p>
            )}
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}

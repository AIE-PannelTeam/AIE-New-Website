import type { Ref } from "react";
import { messagePieces, type Sentence } from "./admission";
import styles from "./Admission.module.css";

export interface Reply {
  publicId: string;
  duplicate: boolean;
}

/**
 * The message as it is being written, in a phone. A draft until the enquiry is
 * really saved; then the reply with the enquiry number comes in. These are this
 * website's own messages, not a WhatsApp auto-reply, and nothing here says so.
 */
export function PhonePreview({
  sentence,
  stage,
  typing,
  reply,
  callbackTime,
  demoSlot,
  waHref,
  onWhatsApp,
  bubbleRef,
  phoneRef,
}: {
  sentence: Sentence;
  stage: "draft" | "sending" | "sent";
  typing: boolean;
  reply: Reply | null;
  callbackTime: string | null;
  demoSlot: string | null;
  waHref: string | null;
  onWhatsApp: () => void;
  bubbleRef: Ref<HTMLDivElement>;
  phoneRef: Ref<HTMLElement>;
}) {
  return (
    <section ref={phoneRef} className={styles.phone} aria-label="Your message" data-stage={stage}>
      <p className={styles.phoneHead}>Ahmed&apos;s Institute · Admissions</p>
      <div className={styles.chat}>
        {stage === "draft" && (
          <p className={`${styles.msg} ${styles.msgIn} ${styles.hello}`}>Fill the blanks. Your message writes itself here.</p>
        )}
        <div ref={bubbleRef} className={`${styles.msg} ${styles.msgOut}`} data-stage={stage}>
          <p>
            {messagePieces(sentence).map((p, i) =>
              typeof p === "string" ? (
                p
              ) : p.value ? (
                <strong key={i}>{p.value}</strong>
              ) : (
                <span key={i} className={styles.gap}>
                  {p.blank}
                </span>
              ),
            )}
          </p>
          <span className={styles.msgState}>{stage === "draft" ? "Draft" : stage === "sending" ? "Sending…" : "Sent ✓"}</span>
        </div>
        {typing && (
          <div className={`${styles.msg} ${styles.msgIn} ${styles.typing}`} aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        )}
        {reply && (
          <>
            <div className={`${styles.msg} ${styles.msgIn} ${styles.pop}`}>
              <p>
                {reply.duplicate ? "We already have this request." : "Thank you."} Your enquiry number is <strong className={styles.noBreak}>{reply.publicId}</strong>. Our
                counsellor will call {callbackTime ? `within ${callbackTime}` : "you soon"}.
              </p>
            </div>
            {demoSlot && (
              <div className={`${styles.msg} ${styles.msgIn} ${styles.pop}`}>
                <p>Demo class: {demoSlot}</p>
              </div>
            )}
            {waHref && (
              <a href={waHref} target="_blank" rel="noopener noreferrer" className={styles.waBtn} onClick={onWhatsApp}>
                Also send on WhatsApp
              </a>
            )}
          </>
        )}
      </div>
    </section>
  );
}

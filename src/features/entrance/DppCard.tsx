"use client";

import { useRef, useState } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { track } from "@/lib/analytics/track";
import type { DppQuestion } from "./exams";
import styles from "./Entrance.module.css";

const LETTERS = ["A", "B", "C", "D"];

type Phase = "idle" | "retry" | "correct" | "revealed";

/**
 * Today's free question. Nothing is selected at first. Right answer: green +
 * drawn tick. Wrong: card shakes, hint slides in, one retry; a second miss
 * shows the answer and solution. The result is announced to screen readers.
 */
export function DppCard({
  question,
  examName,
  examSlug,
  portalUrl,
}: {
  question: DppQuestion | null;
  examName: string;
  examSlug: string;
  portalUrl: string;
}) {
  const card = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [wrong, setWrong] = useState<number[]>([]);
  const [message, setMessage] = useState("");

  if (!question) {
    return (
      <div className={styles.dpp}>
        <p className={`label ${styles.dppKicker}`}>Today&apos;s DPP · Free · No login</p>
        <p className={styles.dppEmptyTitle}>Practice paper coming soon</p>
        <p className={styles.dppMuted}>Daily {examName} questions are being prepared by our faculty.</p>
        {portalUrl && (
          <a href={portalUrl} className={styles.dppMore} target="_blank" rel="noopener noreferrer">
            Open the DPP portal <span aria-hidden="true">→</span>
          </a>
        )}
      </div>
    );
  }

  const done = phase === "correct" || phase === "revealed";

  const shake = () => {
    if (!motionAllowed()) return;
    card.current?.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-8px)" },
        { transform: "translateX(8px)" },
        { transform: "translateX(-4px)" },
        { transform: "translateX(4px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 320, easing: "ease-out" },
    );
  };

  const choose = (i: number) => {
    if (done || wrong.includes(i)) return;
    const correct = i === question.correctIndex;
    track("dpp_answer", { exam: examSlug, topic: question.topic, correct, attempt: wrong.length + 1 });
    if (correct) {
      setPhase("correct");
      setMessage(`Correct. ${LETTERS[i]} is the answer.`);
      return;
    }
    setWrong([...wrong, i]);
    shake();
    if (phase === "idle") {
      setPhase("retry");
      setMessage("Not quite. Read the hint and try once more.");
    } else {
      setPhase("revealed");
      setMessage(`Not quite. The answer is ${LETTERS[question.correctIndex]}.`);
    }
  };

  return (
    <div ref={card} className={styles.dpp} data-phase={phase}>
      <p className={`label ${styles.dppKicker}`}>Today&apos;s DPP · Free · No login</p>
      <p className={styles.dppTopic}>
        {question.subject} · {question.topic}
      </p>
      <h2 className={styles.dppQuestion} dangerouslySetInnerHTML={{ __html: question.questionHtml }} />

      <div role="group" aria-label="Answer options" className={styles.options}>
        {question.optionsHtml.map((html, i) => {
          const isRight = done && i === question.correctIndex;
          const isWrong = wrong.includes(i);
          return (
            <button
              key={i}
              type="button"
              className={styles.option}
              data-state={isRight ? "right" : isWrong ? "wrong" : undefined}
              aria-disabled={done || isWrong || undefined}
              onClick={() => choose(i)}
            >
              <span className={styles.optionLetter}>{LETTERS[i]} ·</span>
              <span dangerouslySetInnerHTML={{ __html: html }} />
              {isRight && (
                <span className={styles.optionResult}>
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className={styles.tick}>
                    <path d="M2.5 8.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
                  </svg>
                  Correct
                </span>
              )}
              {isWrong && <span className={styles.optionResult}>Not this one</span>}
            </button>
          );
        })}
      </div>

      <p className="visually-hidden" aria-live="polite">
        {message}
      </p>

      {phase === "retry" && question.hintHtml && (
        <p className={styles.hint}>
          <strong>Hint: </strong>
          <span dangerouslySetInnerHTML={{ __html: question.hintHtml }} />
        </p>
      )}

      {done && (
        <div className={styles.solution}>
          <p>
            <strong>Solution: </strong>
            <span dangerouslySetInnerHTML={{ __html: question.solutionHtml }} />
          </p>
          {portalUrl && (
            <a href={portalUrl} className={styles.dppMore} target="_blank" rel="noopener noreferrer">
              Solve 5 more inside the DPP portal <span aria-hidden="true">→</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
}

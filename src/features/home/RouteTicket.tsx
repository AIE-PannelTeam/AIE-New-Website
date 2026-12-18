"use client";

import Link from "next/link";
import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { useInView } from "@/hooks/useInView";
import { track } from "@/lib/analytics/track";
import type { InterStream, Stage } from "@/lib/data/types";
import { admissionHref, ticketStops } from "./ticket";
import { useStage } from "./StageContext";
import styles from "./RouteTicket.module.css";

const FROM: Array<{ stage: Stage; stream: InterStream; label: string }> = [
  { stage: "class10", stream: "mpc", label: "Class 10" },
  { stage: "intermediate", stream: "mpc", label: "Inter MPC" },
  { stage: "intermediate", stream: "mec-cec", label: "Inter CEC" },
  { stage: "diploma", stream: "mpc", label: "Diploma" },
  { stage: "be", stream: "mpc", label: "B.E / B.Tech" },
  { stage: "skill", stream: "mpc", label: "Job skills" },
];

/** The four lines end here: a ticket for the chosen route, which opens the admission form. */
export function RouteTicket() {
  const { stage, stream, route, choose } = useStage();
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, "-15% 0px");
  const stops = ticketStops(route);
  const from = FROM.findIndex((f) => f.stage === stage && (stage !== "intermediate" || f.stream === stream));

  return (
    <section className={styles.section} aria-labelledby="ticket-title">
      <span className={styles.interchange} aria-hidden="true" />
      <div className="container">
        <h2 id="ticket-title" className={styles.title}>
          Where do you get on?
        </h2>
        <p className={styles.lead}>Set your ticket and take it to the admission form.</p>

        <div ref={ref} className={styles.ticket} data-seen={seen || undefined}>
          <div className={styles.main}>
            <div className={styles.fields}>
              <div>
                <label className={styles.label} htmlFor="ticket-from">
                  I am at
                </label>
                <span className={styles.selectWrap}>
                  <select
                    id="ticket-from"
                    className={styles.select}
                    value={from}
                    onChange={(e) => {
                      const f = FROM[Number(e.target.value)]!;
                      choose(f.stage, f.stream);
                      track("route_chip_select", { stage: f.stage, source: "ticket" });
                    }}
                  >
                    {FROM.map((f, i) => (
                      <option key={f.label} value={i}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true">
                    <path d="M2 2l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
              <div aria-live="polite">
                <p className={styles.label}>My next stop</p>
                <p key={route.key} className={styles.next} data-next-stop>
                  {stops[1]}
                </p>
              </div>
            </div>

            <div className={styles.route} key={route.key}>
              <span className={styles.rail} aria-hidden="true">
                <span className={styles.runner}>
                  <span className={styles.train} />
                </span>
              </span>
              <ol className={styles.stops} aria-label="Stops on this ticket">
                {stops.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          </div>

          <div className={styles.stub}>
            <span className={styles.bars} aria-hidden="true" />
            <Button href={admissionHref(route)} variant="brand" className={styles.go}>
              Start my admission
            </Button>
            <Link href={route.batchHref} className={styles.batch}>
              See the batches first
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

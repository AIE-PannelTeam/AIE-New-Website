"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { track } from "@/lib/analytics/track";
import { formatPhone, telHref } from "@/lib/format";
import { directionsUrl, embedUrl, type Branch } from "./admission";
import { BranchSketch } from "./BranchSketch";
import styles from "./Admission.module.css";

/** One branch: landmark sketch (Google's live map loads only when asked for), address, timings, Directions, Call. */
function BranchCard({ branch, chosen, phone }: { branch: Branch; chosen: boolean; phone: string | null }) {
  const card = useRef<HTMLLIElement>(null);
  const [live, setLive] = useState(false);
  const call = branch.phone ?? phone;
  const directions = directionsUrl(branch);
  const embed = embedUrl(branch);

  // the pin drops in when the card comes into view; without motion it is simply there
  useEffect(() => {
    const el = card.current;
    if (!el || !motionAllowed() || el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.pin = "pending";
    return onceInView(el, () => {
      el.dataset.pin = "drop";
    });
  }, []);

  return (
    <li ref={card} className={styles.card} data-chosen={chosen || undefined}>
      <div className={styles.map}>
        {live && embed ? (
          <iframe src={embed} title={`Map of the ${branch.name} branch`} className={styles.frame} loading="lazy" allowFullScreen />
        ) : (
          <>
            <BranchSketch branch={branch} />
            {embed && (
              <button type="button" className={styles.liveBtn} onClick={() => setLive(true)} aria-label={`Open live map of ${branch.name}`}>
                Open live map
              </button>
            )}
          </>
        )}
      </div>
      <div className={styles.cardBody}>
        <div className={styles.cardText}>
          <h3 className={styles.cardTitle}>{branch.name}</h3>
          {chosen && <span className={styles.chosenTag}>Your choice</span>}
          {branch.address ? <address className={styles.address}>{branch.address}</address> : <p className={styles.address}>{directions ? "Tap Directions for the way to this branch." : "Call us for the address of this branch."}</p>}
          {branch.timings && <p className={styles.address}>{branch.timings}</p>}
          {/* the branch's own number always; the institute's number only where there is no address */}
          {(branch.phone ?? (branch.address ? null : call)) && <p className={styles.cardPhone}>{formatPhone((branch.phone ?? call)!)}</p>}
        </div>
        <div className={styles.cardBtns}>
          {directions && (
            <Button href={directions} variant="brand" size="sm" aria-label={`Directions to ${branch.name}`} onClick={() => track("directions_click", { branch: branch.slug })}>
              Directions
            </Button>
          )}
          {call && (
            <Button href={telHref(call)} variant="outline" size="sm" aria-label={`Call ${branch.name}`} onClick={() => track("call_click", { source: "admission_branch" })}>
              Call
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}

export function VisitUs({ branches, chosen, phones }: { branches: Branch[]; chosen: string | null; phones: string[] }) {
  return (
    <section id="visit" className={styles.visit} aria-labelledby="visit-title">
      <div className="container">
        <h2 id="visit-title" className={styles.h2}>
          Visit us
        </h2>
        <ul role="list" className={styles.cards}>
          {branches.map((b) => (
            <BranchCard key={b.slug} branch={b} chosen={b.slug === chosen} phone={phones[0] ?? null} />
          ))}
        </ul>
      </div>
    </section>
  );
}

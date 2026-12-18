"use client";

import Image from "next/image";
import { STORAGE_IMAGE } from "@/lib/images";
import { useEffect, useRef } from "react";
import { motionAllowed, useMotionAllowed } from "@/hooks/useMotionAllowed";
import type { CampusMedia } from "./campus";
import styles from "./Campus.module.css";

/**
 * "A day at AIE". With a title photo / video the letters are a window onto it;
 * without one they are white and a band of daylight runs through them as the
 * page scrolls. --t (0 to 1) is how far the title has scrolled away.
 */
export function CampusTitle({ media }: { media: CampusMedia | null }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const motion = useMotionAllowed(); // false on slow phones and with Data Saver: still picture only

  useEffect(() => {
    const el = ref.current;
    if (!el || !motionAllowed()) return;
    const gone = () => el.getBoundingClientRect().bottom + window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      el.style.setProperty("--t", Math.min(1, Math.max(0, window.scrollY / gone())).toFixed(3));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  if (!media) {
    return (
      <h1 ref={ref} id="campus-title" className={styles.h1}>
        <span className={styles.daylight}>A day at AIE</span>
      </h1>
    );
  }
  const still = media.kind === "video" ? media.poster : media.url;
  return (
    <h1 ref={ref} id="campus-title" className={`${styles.h1} ${styles.masked}`}>
      <span className={styles.titleMedia} aria-hidden="true">
        {media.kind === "video" && motion ? (
          <video src={media.url} poster={still ?? undefined} muted loop autoPlay playsInline disablePictureInPicture tabIndex={-1} />
        ) : (
          still && <Image {...STORAGE_IMAGE} src={still} alt="" fill sizes="(min-width: 768px) 700px, 100vw" priority />
        )}
      </span>
      <span className={styles.titleMask}>A day at AIE</span>
    </h1>
  );
}

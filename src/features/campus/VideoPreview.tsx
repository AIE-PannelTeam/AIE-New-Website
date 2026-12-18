"use client";

import Image from "next/image";
import { STORAGE_IMAGE } from "@/lib/images";
import { useEffect, useRef, useState } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import type { CampusMedia } from "./campus";
import styles from "./Campus.module.css";

/** Only one preview plays at a time. */
let playing: HTMLVideoElement | null = null;

/**
 * Still picture that turns into a silent preview when 60% of the tile is on
 * screen. The video file is only requested when the tile is close; with
 * reduced motion, Data Saver or a slow phone it never is.
 */
export function VideoPreview({ media }: { media: CampusMedia }) {
  const box = useRef<HTMLSpanElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || !motionAllowed()) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        setNear(true);
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = box.current;
    const v = video.current;
    if (!near || !el || !v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e && e.intersectionRatio >= 0.6) {
          if (playing !== v) playing?.pause();
          playing = v;
          v.play().catch(() => {}); // autoplay refused: the still picture stays
        } else {
          v.pause();
        }
      },
      { threshold: [0, 0.6] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      v.pause();
      if (playing === v) playing = null;
    };
  }, [near]);

  return (
    <span ref={box} className={styles.media}>
      {media.poster && <Image {...STORAGE_IMAGE} src={media.poster} alt={media.alt} fill sizes="(min-width: 1200px) 420px, 50vw" className={styles.img} />}
      {near && (
        <video
          ref={video}
          src={media.url}
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          tabIndex={-1}
          aria-hidden="true"
          className={styles.preview}
          data-on={on || undefined}
          onPlaying={() => setOn(true)}
          onPause={() => setOn(false)}
        />
      )}
    </span>
  );
}

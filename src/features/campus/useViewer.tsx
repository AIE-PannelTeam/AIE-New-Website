"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Lightbox, type LightboxItem } from "@/components/ui/Lightbox";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { mediaDate, type CampusMedia } from "./campus";

interface Open {
  items: CampusMedia[];
  index: number;
  thumb: string | undefined;
  fade: boolean;
}

/** The picture frame on the page that shows this photo (the viewer grows out of it and back into it). */
const tileOf = (id: string) => document.querySelector<HTMLElement>(`[data-media="${CSS.escape(id)}"]`);

const canGrow = () => motionAllowed() && typeof document.startViewTransition === "function";

/**
 * Full-screen viewer for campus photos and videos. Opening adds one history
 * entry, so the browser's back button closes the viewer and stays on the page.
 */
export function useViewer(): { show: (items: CampusMedia[], id: string) => void; viewer: ReactNode } {
  const [open, setOpen] = useState<Open | null>(null);
  const current = useRef<Open | null>(null);
  useEffect(() => {
    current.current = open;
  }, [open]);

  const show = useCallback((items: CampusMedia[], id: string) => {
    const tile = tileOf(id);
    const thumb = tile?.querySelector("img")?.currentSrc || undefined;
    const grow = canGrow() && !!tile;
    const next: Open = { items, index: Math.max(0, items.findIndex((m) => m.id === id)), thumb, fade: !grow };
    // keep Next's own history state: the router needs it to recognise this entry on "back"
    window.history.pushState({ ...window.history.state, aieViewer: true }, "");
    if (!grow) {
      setOpen(next);
      return;
    }
    tile.style.viewTransitionName = "aie-photo";
    document.startViewTransition(() => {
      tile.style.viewTransitionName = "";
      flushSync(() => setOpen(next));
    });
  }, []);

  useEffect(() => {
    const onPop = () => {
      const o = current.current;
      if (!o) return;
      const tile = tileOf(o.items[o.index]!.id);
      const finish = () => {
        flushSync(() => setOpen(null));
        tile?.focus({ preventScroll: true }); // back to the picture the viewer was on
      };
      if (!canGrow() || !tile) {
        finish();
        return;
      }
      const vt = document.startViewTransition(() => {
        finish();
        tile.style.viewTransitionName = "aie-photo";
      });
      void vt.finished.finally(() => {
        tile.style.viewTransitionName = "";
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const viewer = open && (
    <Lightbox
      label="Campus photos and videos"
      index={open.index}
      fade={open.fade}
      items={open.items.map(
        (m, i): LightboxItem => ({
          key: m.id,
          url: m.url,
          alt: m.alt,
          poster: m.kind === "video" ? (m.poster ?? undefined) : undefined,
          caption: m.caption,
          date: mediaDate(m.takenOn),
          thumb: i === open.index && m.kind === "photo" ? open.thumb : undefined,
        }),
      )}
      onIndex={(index) => setOpen((o) => o && { ...o, index, thumb: undefined })}
      onClose={() => window.history.back()}
    />
  );
  return { show, viewer };
}

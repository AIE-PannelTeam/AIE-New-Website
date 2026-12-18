"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getRoute, routeLine, type RouteDef } from "@/components/line-map/data";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { isInterStream, isStage, type InterStream, type Stage } from "@/lib/data/types";

const STORAGE_KEY = "aie.stage";

interface StageState {
  stage: Stage;
  stream: InterStream;
  route: RouteDef;
  /** user choice: stops the auto tour and is remembered */
  setStage: (s: Stage) => void;
  setStream: (s: InterStream) => void;
  /** both at once (the ticket) */
  choose: (s: Stage, stream: InterStream) => void;
  /** true while the map plays every route by itself */
  auto: boolean;
  setAuto: (on: boolean) => void;
  /** auto tour: move to the next route (not remembered) */
  autoNext: () => void;
}

/** Order of the auto tour: every route, Intermediate in both groups. */
const TOUR: Array<{ stage: Stage; stream: InterStream }> = [
  { stage: "class10", stream: "mpc" },
  { stage: "intermediate", stream: "mpc" },
  { stage: "intermediate", stream: "mec-cec" },
  { stage: "diploma", stream: "mpc" },
  { stage: "be", stream: "mpc" },
  { stage: "skill", stream: "mpc" },
];

const Ctx = createContext<StageState | null>(null);

export function useStage(): StageState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStage must be used inside <StageProvider>");
  return v;
}

/** Writes the choice to the URL (?stage=&stream=) and localStorage. */
function persist(stage: Stage, stream: InterStream) {
  const url = new URL(window.location.href);
  url.searchParams.set("stage", stage);
  if (stage === "intermediate") url.searchParams.set("stream", stream);
  else url.searchParams.delete("stream");
  window.history.replaceState(window.history.state, "", url);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ stage, stream }));
  } catch {
    /* private mode: URL still works */
  }
}

/**
 * Chosen stage for the Home page. Priority: URL ?stage= > localStorage >
 * admin default (settings.default_stage). The page is static, so the URL is
 * read after hydration; the server renders the admin default.
 */
export function StageProvider({ defaultStage, children }: { defaultStage: Stage; children: ReactNode }) {
  const [stage, setStageState] = useState<Stage>(defaultStage);
  const [stream, setStreamState] = useState<InterStream>("mpc");
  const [auto, setAutoState] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let next: { stage?: unknown; stream?: unknown } = {};
    const fromLink = isStage(params.get("stage"));
    if (fromLink) {
      next = { stage: params.get("stage"), stream: params.get("stream") };
      try {
        // a shared link also becomes the remembered choice
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ stage: next.stage, stream: isInterStream(next.stream) ? next.stream : "mpc" }));
      } catch {
        /* private mode */
      }
    } else {
      try {
        next = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as typeof next;
      } catch {
        next = {};
      }
    }
    // One-time sync from browser-only sources (URL / storage) after hydration.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (isStage(next.stage)) setStageState(next.stage);
    if (isInterStream(next.stream)) setStreamState(next.stream);
    // A shared ?stage= link shows that route and stays; otherwise the map
    // tours every route until the visitor picks one. No tour with reduced motion.
    if (!fromLink && motionAllowed()) setAutoState(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const choose = useCallback((s: Stage, g: InterStream) => {
    setAutoState(false);
    setStageState(s);
    setStreamState(g);
    persist(s, g);
  }, []);
  const setStage = useCallback((s: Stage) => choose(s, stream), [choose, stream]);
  const setStream = useCallback((g: InterStream) => choose(stage, g), [choose, stage]);

  const autoNext = useCallback(() => {
    const i = TOUR.findIndex((t) => t.stage === stage && (stage !== "intermediate" || t.stream === stream));
    const next = TOUR[(i + 1) % TOUR.length]!;
    setStageState(next.stage);
    setStreamState(next.stream);
  }, [stage, stream]);

  const value = useMemo(
    () => ({ stage, stream, route: getRoute(stage, stream), setStage, setStream, choose, auto, setAuto: setAutoState, autoNext }),
    [stage, stream, setStage, setStream, choose, auto, autoNext],
  );

  // data-route-line gives everything inside the chosen line's colour (--route)
  return (
    <Ctx.Provider value={value}>
      <div data-route-line={routeLine(value.route)}>{children}</div>
    </Ctx.Provider>
  );
}

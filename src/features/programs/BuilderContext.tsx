"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Catalog, LevelSlug, TimingKey } from "./catalog";
import { CUSTOM_MAX, defaultSelection, parseSelection, selectionToQuery, ticketLines, visibleSubjects, type Selection, type TicketLine } from "./ticket";

/** A subject name "flying" from its card into the ticket. */
export interface Flight {
  id: number;
  text: string;
  from: DOMRect;
  n: number;
}

interface BuilderState {
  catalog: Catalog;
  sel: Selection;
  lines: TicketLine[];
  whatsapp: string | null;
  phone: string | null;
  setLevel: (l: LevelSlug) => void;
  setStream: (s: string) => void;
  setSemester: (n: number | null) => void;
  toggleSubject: (id: number, from?: { rect: DOMRect; text: string }) => void;
  selectAll: (ids: number[]) => void;
  setCustom: (text: string) => void;
  setTiming: (t: TimingKey) => void;
  setBranch: (b: string) => void;
  flight: Flight | null;
}

const Ctx = createContext<BuilderState | null>(null);

const HASH_LEVELS: Record<string, LevelSlug> = {
  engg: "engineering",
  engineering: "engineering",
  btech: "engineering",
  diploma: "diploma",
  inter: "intermediate",
  intermediate: "intermediate",
  school: "school",
  ssc: "school",
};

export function useBuilder(): BuilderState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useBuilder must be used inside <BuilderProvider>");
  return v;
}

/**
 * Batch-builder state. The page is static, so the server renders the default
 * level; the URL (?level=&stream=&sem=&s=&c=&t=&b=) is read after hydration
 * and every change is written back with replaceState (share / refresh safe).
 */
export function BuilderProvider({
  catalog,
  defaultLevel,
  whatsapp,
  phone,
  children,
}: {
  catalog: Catalog;
  defaultLevel: LevelSlug;
  whatsapp: string | null;
  phone: string | null;
  children: ReactNode;
}) {
  const [sel, setSel] = useState<Selection>(() => defaultSelection(catalog, defaultLevel));
  const [flight, setFlight] = useState<Flight | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    // One-time sync from the URL after hydration. Old site links arrive as
    // /programs#engg (from /coaching.html#engg) and open that tab.
    const params = new URLSearchParams(window.location.search);
    const fromHash = HASH_LEVELS[window.location.hash.slice(1).toLowerCase()];
    if (!params.has("level") && fromHash) params.set("level", fromHash);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSel(parseSelection(params, catalog, defaultLevel));
    hydrated.current = true;
  }, [catalog, defaultLevel]);

  useEffect(() => {
    if (!hydrated.current) return;
    const url = new URL(window.location.href);
    url.search = selectionToQuery(sel);
    window.history.replaceState(window.history.state, "", url);
  }, [sel]);

  const setLevel = useCallback(
    (level: LevelSlug) =>
      setSel((s) => (s.level === level ? s : { ...defaultSelection(catalog, level), timing: s.timing, branch: s.branch })),
    [catalog],
  );

  const setStream = useCallback((stream: string) => setSel((s) => (s.stream === stream ? s : { ...s, stream, subjectIds: [] })), []);

  const setSemester = useCallback(
    (semester: number | null) =>
      setSel((s) => {
        const next = { ...s, semester };
        const visible = new Set(visibleSubjects(catalog, next).map((x) => x.id));
        return { ...next, subjectIds: s.subjectIds.filter((id) => visible.has(id)) };
      }),
    [catalog],
  );

  const flightNo = useRef(0);
  const toggleSubject = useCallback((id: number, from?: { rect: DOMRect; text: string }) => {
    setSel((s) => {
      const on = s.subjectIds.includes(id);
      return { ...s, subjectIds: on ? s.subjectIds.filter((x) => x !== id) : [...s.subjectIds, id] };
    });
    if (from) setFlight({ id, text: from.text, from: from.rect, n: ++flightNo.current });
  }, []);

  const selectAll = useCallback(
    (ids: number[]) => setSel((s) => ({ ...s, subjectIds: [...s.subjectIds, ...ids.filter((id) => !s.subjectIds.includes(id))] })),
    [],
  );

  const setCustom = useCallback((text: string) => setSel((s) => ({ ...s, custom: text.trim().slice(0, CUSTOM_MAX) })), []);
  const setTiming = useCallback((timing: TimingKey) => setSel((s) => ({ ...s, timing })), []);
  const setBranch = useCallback((branch: string) => setSel((s) => ({ ...s, branch })), []);

  const value = useMemo<BuilderState>(
    () => ({
      catalog,
      sel,
      lines: ticketLines(catalog, sel),
      whatsapp,
      phone,
      setLevel,
      setStream,
      setSemester,
      toggleSubject,
      selectAll,
      setCustom,
      setTiming,
      setBranch,
      flight,
    }),
    [catalog, sel, whatsapp, phone, setLevel, setStream, setSemester, toggleSubject, selectAll, setCustom, setTiming, setBranch, flight],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

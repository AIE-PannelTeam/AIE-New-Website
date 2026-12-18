"use client";
import { useCallback, useSyncExternalStore } from "react";

/**
 * A list of numeric ids kept in localStorage (this browser only, never sent
 * anywhere). Server and first client render see [], then the saved list.
 * Other tabs stay in sync through the "storage" event.
 */
const EVENT = "aie-local-ids";
const EMPTY: number[] = [];
const memo = new Map<string, { raw: string | null; value: number[] }>();

function read(key: string): number[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    /* private mode / blocked storage: behave as empty */
  }
  const hit = memo.get(key);
  if (hit && hit.raw === raw) return hit.value; // same array => no re-render
  let value = EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) value = parsed.filter((n): n is number => typeof n === "number");
  } catch {
    /* corrupt value: start fresh */
  }
  memo.set(key, { raw, value });
  return value;
}

export function useLocalIds(key: string): [number[], (next: number[]) => void] {
  const subscribe = useCallback(
    (cb: () => void) => {
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) cb();
      };
      window.addEventListener("storage", onStorage);
      window.addEventListener(EVENT, cb);
      return () => {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener(EVENT, cb);
      };
    },
    [key],
  );
  const ids = useSyncExternalStore(subscribe, () => read(key), () => EMPTY);
  const write = useCallback(
    (next: number[]) => {
      try {
        if (next.length) window.localStorage.setItem(key, JSON.stringify(next));
        else window.localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [ids, write];
}

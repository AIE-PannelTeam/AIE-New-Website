"use client";

import { useEffect, useReducer, useRef, type ComponentPropsWithoutRef } from "react";

type Props = Omit<ComponentPropsWithoutRef<"input">, "value" | "defaultValue" | "onChange"> & {
  value: string;
  onValue: (text: string) => void;
};

/**
 * A controlled text box that keeps what was typed before the page's JavaScript
 * was ready (slow phones). With React's own `value`, that text is wiped at
 * hydration and the button beside the box stays off.
 */
export function TextInput({ value, onValue, ...rest }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const mounted = useRef(false);
  // a letter the form refuses changes no state, so ask for the check below ourselves
  const [, check] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!mounted.current) {
      mounted.current = true;
      if (el.value && el.value !== value) {
        onValue(el.value);
        return;
      }
    }
    if (el.value !== value) el.value = value;
  });

  return (
    <input
      ref={ref}
      {...rest}
      defaultValue={value}
      onChange={(e) => {
        onValue(e.target.value);
        check();
      }}
    />
  );
}

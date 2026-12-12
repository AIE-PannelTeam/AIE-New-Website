import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./Button.module.css";

type Variant = "accent" | "brand" | "outline" | "outline-dark" | "ghost" | "whatsapp";
type Size = "sm" | "md" | "lg";

interface Common {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  className?: string;
  children: ReactNode;
}

type AsLink = Common & { href: string; external?: boolean } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className" | "children">;
type AsButton = Common & { href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

export function buttonClass(variant: Variant = "accent", size: Size = "md", extra?: string) {
  return [styles.btn, styles[variant], styles[size], extra].filter(Boolean).join(" ");
}

/** Button or link that looks like a button. External links open in a new tab. */
export function Button(props: AsLink | AsButton) {
  const { variant = "accent", size = "md", loading = false, className, children } = props;
  const cls = buttonClass(variant, size, className);
  const inner = (
    <>
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      <span className={styles.label}>{children}</span>
    </>
  );

  if (props.href !== undefined) {
    const { href, external, variant: _v, size: _s, loading: _l, className: _c, children: _ch, ...rest } = props;
    const isExternal = external ?? /^(https?:|tel:|mailto:)/.test(href);
    if (isExternal) {
      const newTab = /^https?:/.test(href);
      return (
        <a href={href} className={cls} {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
          {inner}
        </a>
      );
    }
    return (
      <Link href={href} className={cls} {...rest}>
        {inner}
      </Link>
    );
  }

  const { variant: _v, size: _s, loading: _l, className: _c, children: _ch, disabled, type, ...rest } = props;
  return (
    <button type={type ?? "button"} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {inner}
    </button>
  );
}

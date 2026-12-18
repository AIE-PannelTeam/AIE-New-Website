"use client";

import type { CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { StreamArt } from "@/features/programs/StreamArt";
import { branchArt, categoryColour, CATEGORY_CHIPS, hasContent, type CareerBranch } from "./careers";
import styles from "./Careers.module.css";

const GROUPS: Array<{ key: "study" | "roles" | "after"; label: string }> = [
  { key: "study", label: "You study" },
  { key: "roles", label: "You can become" },
  { key: "after", label: "After B.Tech" },
];

const categoryLabel = (c: CareerBranch["category"]) => CATEGORY_CHIPS.find((x) => x.key === c)?.label ?? "";

/**
 * Selected branch: three chip groups, or "Guide coming soon" when faculty have
 * not published this branch yet. The guidance button is always there.
 */
export function BranchPanel({
  branch,
  id,
  headingLevel = 2,
  animate = false,
  waHref,
  onGuidance,
}: {
  branch: CareerBranch;
  id?: string;
  headingLevel?: 2 | 3;
  /** play the slide-in (only after the visitor picks a branch, not on first load) */
  animate?: boolean;
  waHref: string | null;
  onGuidance: () => void;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  let n = 0;

  return (
    <div
      key={branch.slug}
      id={id}
      className={styles.panelBody}
      data-animate={animate || undefined}
      style={{ "--cat": categoryColour(branch.category) } as CSSProperties}
    >
      {/* a coloured head with the branch's drawing, stamped in like the Programs ticket */}
      <div className={styles.panelHead}>
        <div>
          <p className={`label ${styles.panelKicker}`}>Selected branch</p>
          <H className={styles.panelTitle}>{branch.fullName}</H>
          <p className={styles.panelCat}>{categoryLabel(branch.category)}</p>
        </div>
        <span className={styles.panelArt} data-art-play aria-hidden="true">
          <StreamArt slug={branchArt(branch.slug)} />
        </span>
      </div>

      {hasContent(branch) ? (
        GROUPS.map((g) =>
          branch[g.key].length ? (
            <div key={g.key} className={styles.group}>
              <p className={styles.groupLabel}>{g.label}</p>
              <ul role="list" className={styles.chips}>
                {branch[g.key].map((t) => (
                  <li key={t} className={styles.chip} style={{ "--i": n++ } as CSSProperties}>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          ) : null,
        )
      ) : (
        <div className={styles.soon}>
          <p className={styles.soonTitle}>Guide coming soon</p>
          <p>Our faculty are writing the {branch.fullName} guide. Ask us directly in the meantime.</p>
        </div>
      )}

      <div className={styles.panelCta}>
        {waHref ? (
          <Button href={waHref} variant="brand" size="lg" className={styles.panelBtn}>
            Get 1-to-1 guidance
          </Button>
        ) : (
          <Button variant="brand" size="lg" className={styles.panelBtn} onClick={onGuidance}>
            Get 1-to-1 guidance
          </Button>
        )}
      </div>
    </div>
  );
}

/** Tiles: the mobile view and the desktop "View as list". */
export function BranchTiles({
  branches,
  selected,
  visible,
  onSelect,
}: {
  branches: CareerBranch[];
  selected: string;
  visible: Set<string>;
  onSelect: (slug: string) => void;
}) {
  const shown = branches.filter((b) => visible.has(b.slug));
  if (shown.length === 0) return <p className={styles.noMatch}>No branch matches. Try another word or filter.</p>;
  return (
    <ul role="list" className={styles.tiles}>
      {shown.map((b) => (
        <li key={b.slug}>
          <button
            type="button"
            className={styles.tile}
            style={{ "--cat": categoryColour(b.category) } as CSSProperties}
            aria-pressed={b.slug === selected}
            onClick={() => onSelect(b.slug)}
          >
            <span className={styles.tileName}>{b.fullName}</span>
            <span className={styles.tileCat}>{categoryLabel(b.category)}</span>
            {hasContent(b) && b.study.length > 0 && <span className={styles.tileStudy}>You study: {b.study.slice(0, 3).join(", ")}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

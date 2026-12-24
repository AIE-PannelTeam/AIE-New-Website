"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { TextInput } from "@/components/ui/TextInput";
import { EnquirySheet } from "@/features/programs/EnquirySheet";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useScrollLock } from "@/hooks/useScrollLock";
import { waLink } from "@/lib/whatsapp";
import { BranchPanel, BranchTiles } from "./BranchPanel";
import { CATEGORY_CHIPS, CATEGORY_LINE, categoryColour, edgesOf, guidanceMessage, matches, type CareerBranch, type CareersData, type Category } from "./careers";
import { Constellation } from "./Constellation";
import { CounsellingTrack } from "./CounsellingTrack";
import { DocumentsBag } from "./DocumentsBag";
import styles from "./Careers.module.css";

const isWide = () => window.matchMedia("(min-width: 1024px)").matches;

/** Mobile: the selected branch in a bottom sheet. */
function PanelSheet({
  branch,
  waHref,
  onGuidance,
  onClose,
}: {
  branch: CareerBranch;
  waHref: string | null;
  onGuidance: () => void;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useScrollLock(true);
  useFocusTrap(panel, true, onClose);
  return (
    <div className={styles.sheetRoot}>
      <div className={styles.sheetScrim} onClick={onClose} aria-hidden="true" />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} className={styles.sheet}>
        <button type="button" className={styles.sheetClose} onClick={onClose}>
          <span className="visually-hidden">Close</span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <div id={titleId} className="visually-hidden">
          {branch.fullName}
        </div>
        <BranchPanel branch={branch} headingLevel={3} animate waHref={waHref} onGuidance={onGuidance} />
      </div>
    </div>
  );
}

/**
 * Career Guidance page. ?branch=cse selects (and on phones opens) a branch;
 * the address follows the selection without adding history entries.
 */
export function CareersView({ data, whatsapp, phone }: { data: CareersData; whatsapp: string | null; phone: string | null }) {
  const branches = data.branches;
  const edges = edgesOf(branches);
  const [selected, setSelected] = useState(branches.find((b) => b.slug === "cse")?.slug ?? branches[0]?.slug ?? "");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");
  const [listView, setListView] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [guidance, setGuidance] = useState(false);
  const [picked, setPicked] = useState(false);
  const panelId = useId();
  const branch = branches.find((b) => b.slug === selected) ?? branches[0];
  const visible = new Set(branches.filter((b) => matches(b, query, category)).map((b) => b.slug));

  // Deep link: /careers?branch=ece (read once after hydration; the HTML shows CSE).
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("branch");
    if (!slug || !branches.some((b) => b.slug === slug)) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setSelected(slug);
    if (!isWide()) setSheetOpen(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [branches]);

  const select = (slug: string) => {
    setSelected(slug);
    setPicked(true);
    const url = new URL(window.location.href);
    url.searchParams.set("branch", slug);
    window.history.replaceState(null, "", url);
    if (!isWide()) setSheetOpen(true);
  };

  if (!branch) return null;
  const waHref = waLink(whatsapp, guidanceMessage(branch.fullName));
  // EnquirySheet sends enquiry_start {source: "careers"} when it opens.
  const openGuidance = () => setGuidance(true);

  return (
    // the selected branch's group colour runs through the page (--route)
    <div className={styles.page} data-route-line={CATEGORY_LINE[branch.category]}>
      <section className={styles.hero} aria-labelledby="careers-title">
        <div className="container">
          <h1 id="careers-title" className={styles.h1}>
            Pick a star. <span className={styles.h1Line}>See the life behind it.</span>
          </h1>
          <p className={styles.sub}>Explore engineering branches: what you study, what you can become, what comes after.</p>

          <div className={styles.tools}>
            <label className={styles.search}>
              <span className="visually-hidden">Search branches</span>
              <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M14 14l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <TextInput type="search" placeholder="Search a branch or a job" value={query} onValue={setQuery} />
            </label>
            <div role="radiogroup" aria-label="Filter branches" className={styles.filters}>
              {CATEGORY_CHIPS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  role="radio"
                  aria-checked={category === c.key}
                  className={styles.filter}
                  style={c.key === "all" ? undefined : ({ "--cat": categoryColour(c.key) } as CSSProperties)}
                  onClick={() => setCategory(c.key)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <button type="button" className={styles.listToggle} aria-pressed={listView} onClick={() => setListView((v) => !v)}>
              {listView ? "View as map" : "View as list"}
            </button>
          </div>

          <div className={styles.explorer} data-list={listView || undefined}>
            <div className={styles.mapCol}>
              <div className={styles.mapOnly}>
                <Constellation branches={branches} edges={edges} selected={branch.slug} visible={visible} panelId={panelId} onSelect={select} />
              </div>
              <div className={styles.tilesOnly}>
                <BranchTiles branches={branches} selected={branch.slug} visible={visible} onSelect={select} />
              </div>
            </div>
            <aside className={styles.panel} aria-label="Selected branch">
              <BranchPanel branch={branch} id={panelId} animate={picked} waHref={waHref} onGuidance={openGuidance} />
            </aside>
          </div>
        </div>
      </section>

      <CounsellingTrack steps={data.steps} counsellingUrl={data.counsellingUrl} />
      <DocumentsBag documents={data.documents} />

      {sheetOpen && (
        <PanelSheet branch={branch} waHref={waHref} onGuidance={openGuidance} onClose={() => setSheetOpen(false)} />
      )}

      <EnquirySheet
        open={guidance}
        channel="callback"
        source="careers"
        title="Get 1-to-1 guidance"
        intro={`Branch: ${branch.fullName}. A counsellor will call you back.`}
        payload={{
          subjects: [{ id: null, name: `Career guidance: ${branch.fullName}`, fee: null, unit: "full_course" }],
          sourcePage: `/careers?branch=${branch.slug}`,
        }}
        waHref={null}
        waAlt={waHref}
        phone={phone}
        onClose={() => setGuidance(false)}
      />
    </div>
  );
}

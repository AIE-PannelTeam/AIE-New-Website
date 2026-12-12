import { FALLBACK_CATALOG, type Catalog } from "@/features/programs/catalog";

/**
 * TEST DATA ONLY. Used by the e2e fixture build (AIE_TEST_CATALOG=1, built
 * into .next-e2e). Never shown on the real site: names say "Test" and the
 * normal build never sets the flag.
 */
export const isTestCatalog = () => process.env.AIE_TEST_CATALOG === "1";

export const TEST_CATALOG: Catalog = {
  ...FALLBACK_CATALOG,
  subjects: [
    { id: 101, level: "diploma", stream: "cse", semester: 3, name: "Test Subject A", batchDays: 45, fee: 4000, unit: "per_subject" },
    { id: 102, level: "diploma", stream: "cse", semester: 3, name: "Test Subject B", batchDays: 45, fee: 3500, unit: "per_subject" },
    { id: 103, level: "diploma", stream: "cse", semester: 4, name: "Test Subject C", batchDays: 40, fee: 4500, unit: "per_subject" },
    { id: 104, level: "diploma", stream: "cse", semester: null, name: "Test Subject D", batchDays: null, fee: 2500, unit: "per_month" },
    { id: 105, level: "diploma", stream: "eee", semester: null, name: "Test Subject E", batchDays: 30, fee: null, unit: "per_subject" },
    { id: 106, level: "diploma", stream: "eee", semester: null, name: "Test Subject F", batchDays: 30, fee: 3000, unit: "per_subject" },
  ],
  branches: [
    { slug: "malakpet", name: "Malakpet (Chaderghat)" },
    { slug: "test-branch", name: "Test Branch" },
  ],
  batches: [
    { type: "night", branch: "test-branch", level: null, stream: null },
    { type: "day_forwarding", branch: "test-branch", level: "engineering", stream: null },
  ],
};

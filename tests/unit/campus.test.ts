import { describe, expect, it } from "vitest";
import { activeStop, bento, duration, matches, momentsFrom, skyLevels, trainWindows, type CampusMedia } from "@/features/campus/campus";

const media = (id: string, over: Partial<CampusMedia> = {}): CampusMedia => ({
  id, kind: "photo", url: "", poster: null, seconds: null, alt: id, caption: null, takenOn: null, category: "labs", ...over,
});

describe("Campus", () => {
  it("always six windows in day order; a photo replaces its own slot; slot 7 only with a photo", () => {
    expect(trainWindows({}).map((w) => w.label)[0]).toBe("Entrance gate, morning");
    expect(trainWindows({})).toHaveLength(6);
    const w = trainWindows({ 3: media("lab"), 7: media("extra") });
    expect(w).toHaveLength(7);
    expect(w[2]!.photo?.id).toBe("lab");
    expect(w[1]!.photo).toBeNull();
  });

  it("day line: stops light up in order, sky cross-fades, night stays", () => {
    expect([0, 0.2, 0.3, 0.6, 0.9, 1].map(activeStop)).toEqual([0, 0, 1, 2, 3, 3]);
    expect(skyLevels(0)).toEqual([1, 0, 0, 0]);
    expect(skyLevels(1)[3]).toBe(1);
    expect(skyLevels(0.135)[0]).toBeCloseTo(0.5, 1);
  });

  it("grid repeats the design's 5-tile pattern and leaves no gap in a group of 3", () => {
    expect([0, 1, 2, 3, 4].map((i) => bento(i, 5))).toEqual([
      { col: 1, row: 1, span: 2 }, { col: 2, row: 1, span: 2 }, { col: 3, row: 1, span: 1 }, { col: 3, row: 2, span: 1 }, { col: 4, row: 1, span: 2 },
    ]);
    expect(bento(7, 8)).toEqual({ col: 3, row: 3, span: 2 });
  });

  it("empty frames only without real media; filters", () => {
    expect(momentsFrom([]).every((m) => m.media === null)).toBe(true);
    const real = momentsFrom([media("a"), media("v", { kind: "video", category: "events" })]);
    expect(real).toHaveLength(2);
    expect(real.filter((m) => matches(m, "videos")).map((m) => m.id)).toEqual(["v"]);
    expect(real.filter((m) => matches(m, "events")).map((m) => m.id)).toEqual(["v"]);
    expect(duration(75)).toBe("1:15");
  });
});

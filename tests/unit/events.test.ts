import { describe, expect, it } from "vitest";
import { countText, dateStub, deckTypes, eventDate, filterEvents, photosFrom, pickCover, yearsOf } from "@/features/events/events";
import { testEvents } from "@/lib/data/test-catalog";

describe("Events", () => {
  it("photos: only images, natural file-name order, placeholder skipped", () => {
    const p = photosFrom([".emptyFolderPlaceholder", "IMG_10.jpg", "IMG_2.JPG", "notes.pdf", "b.webp"], (n) => `u/${n}`);
    expect(p.map((x) => x.name)).toEqual(["b.webp", "IMG_2.JPG", "IMG_10.jpg"]);
    expect(p[0]!.url).toBe("u/b.webp");
  });

  it("cover: the chosen file, else the first, else none", () => {
    const p = photosFrom(["1.jpg", "2.jpg"], (n) => n);
    expect(pickCover(p, "2.jpg")!.name).toBe("2.jpg");
    expect(pickCover(p, "missing.jpg")!.name).toBe("1.jpg");
    expect(pickCover([], null)).toBeNull();
  });

  it("dates", () => {
    expect(eventDate({ heldOn: "2026-11-14", endedOn: null })).toBe("14 Nov 2026");
    expect(eventDate({ heldOn: "2026-11-14", endedOn: "2026-11-16" })).toBe("14–16 Nov 2026");
    expect(eventDate({ heldOn: "2026-11-30", endedOn: "2026-12-02" })).toBe("30 Nov – 2 Dec 2026");
    expect(eventDate({ heldOn: "2025-12-31", endedOn: "2026-01-01" })).toBe("31 Dec 2025 – 1 Jan 2026");
    expect(dateStub("2026-03-05")).toEqual({ day: "5", month: "MAR", year: "2026" });
  });

  it("filters: types and years that exist only", () => {
    const { events } = testEvents();
    expect(deckTypes([])).toEqual(["workshop", "seminar", "guest_lecture", "celebration", "competition", "sports", "orientation"]);
    expect(deckTypes([{ ...events[0]!, type: "other" }])).toContain("other");
    expect(yearsOf(events)).toEqual([2026, 2025]);
    expect(filterEvents(events, "all", 2025).map((e) => e.slug)).toEqual(["test-fest"]);
    expect(filterEvents(events, "workshop", "all").map((e) => e.slug)).toEqual(["test-workshop"]);
  });

  it("photo and video count text", () => {
    const m = (p: number, v: number) => [...Array(p).fill({ kind: "photo" }), ...Array(v).fill({ kind: "video" })];
    expect(countText(m(0, 0))).toBe("Photos coming soon");
    expect(countText(m(1, 0))).toBe("1 photo");
    expect(countText(m(7, 0))).toBe("7 photos");
    expect(countText(m(7, 2))).toBe("7 photos · 2 videos");
    expect(countText(m(0, 1))).toBe("1 video");
  });

  it("videos: mp4 / webm / mov; an image with the same name is the video's still, not a photo", () => {
    const p = photosFrom(["dance.mp4", "dance.jpg", "01.jpg", "talk.webm", "notes.txt"], (n) => `u/${n}`);
    expect(p.map((x) => [x.name, x.kind, x.poster])).toEqual([
      ["01.jpg", "photo", undefined],
      ["dance.mp4", "video", "u/dance.jpg"],
      ["talk.webm", "video", undefined],
    ]);
    // cover: a photo first; an album of only videos uses a video's still
    expect(pickCover(p, null)!.url).toBe("u/01.jpg");
    expect(pickCover(p.slice(1), null)!.url).toBe("u/dance.jpg");
    expect(pickCover(p, "dance.mp4")!.url).toBe("u/dance.jpg");
  });
});

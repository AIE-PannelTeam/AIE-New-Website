import { describe, expect, it } from "vitest";
import { buildChain, getRoute, routeStations, whatsappMessage } from "@/components/line-map/data";
import { admissionHref, ticketStops } from "@/features/home/ticket";
import { INTERESTS } from "@/features/admission/admission";
import { formatBoardDate, formatPhone } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";

describe("Line Map routes (Prompt 01)", () => {
  it("Class 10 lights both ways to B.E, then skills and career", () => {
    const r = getRoute("class10");
    expect(r.here).toBe("c10");
    expect([...routeStations(r)].sort()).toEqual(
      ["be", "c10", "career", "diploma", "eapcet", "ecet", "inter", "polycet", "skill"].sort(),
    );
    expect(r.title).toBe("Class 10 → Inter or Diploma");
  });

  it("Intermediate MPC goes via EAPCET, B.E joins at 1st year", () => {
    const r = getRoute("intermediate", "mpc");
    expect(r.chains[0]!.stations).toEqual(["inter", "eapcet", "be", "skill", "career"]);
    expect(r.subtitles.be).toBe("joins at 1st year");
    expect(r.title).toBe("Inter → EAPCET → B.E");
  });

  it("Intermediate MEC · CEC takes the commerce line, never EAPCET", () => {
    const r = getRoute("intermediate", "mec-cec");
    expect(r.chains[0]!.stations).toEqual(["inter", "degree", "career"]);
    expect(routeStations(r).has("eapcet")).toBe(false);
    expect(r.title).toBe("Inter → Degree → Career");
  });

  it("Diploma goes via ECET, joins B.E at 2nd year, with the violet alternative", () => {
    const r = getRoute("diploma");
    expect(r.chains[0]!.stations).toEqual(["diploma", "ecet", "be", "skill", "career"]);
    expect(r.subtitles.be).toBe("joins at 2nd year");
    expect(r.alt?.stations).toEqual(["diploma", "skill"]);
    expect(r.title).toBe("Diploma → ECET → B.E");
    expect(r.stops).toBe(3);
  });

  it("B.E and Job skill routes", () => {
    expect(getRoute("be").chains[0]!.stations).toEqual(["be", "skill", "career"]);
    expect(getRoute("be").title).toBe("Subjects → Skills → Career");
    expect(getRoute("skill").chains[0]!.stations).toEqual(["skill", "career"]);
    expect(getRoute("skill").title).toBe("Skill course → Career");
  });

  it("chains follow the drawn tracks exactly", () => {
    const c = buildChain(["diploma", "ecet", "be"]);
    expect(c.d).toBe("M420 350 L660 350 L780 230");
    expect(c.stationLengths[1]).toBe(240);
    expect(() => buildChain(["c10", "career"])).toThrow();
  });

  it("Home ticket: stops, and admission links the form understands", () => {
    expect(ticketStops(getRoute("class10"))[1]).toBe("Inter or Diploma");
    expect(ticketStops(getRoute("skill"))).toEqual(["Job skills", "Career"]);
    expect(admissionHref(getRoute("class10"))).toBe("/admission?level=class-10");
    for (const r of [getRoute("intermediate"), getRoute("intermediate", "mec-cec"), getRoute("diploma"), getRoute("be"), getRoute("skill")]) {
      const interest = new URLSearchParams(admissionHref(r).split("?")[1]).get("interest");
      expect(INTERESTS.map((i) => i.key)).toContain(interest);
    }
  });

  it("WhatsApp message carries stage and route", () => {
    const msg = whatsappMessage(getRoute("diploma"));
    expect(msg).toBe("Hello AIE, I am at: Diploma. Please guide me about Diploma → ECET → B.E.");
    expect(waLink("+91 81426 25611", msg)).toBe(`https://wa.me/918142625611?text=${encodeURIComponent(msg)}`);
    expect(waLink(null, msg)).toBeNull();
  });
});

describe("format", () => {
  it("phones and board dates", () => {
    expect(formatPhone("+918142625611")).toBe("+91 814 2625 611");
    expect(formatBoardDate("2027-01-12")).toBe("12 JAN 2027");
    expect(formatBoardDate(null)).toBe("DATE TBA");
  });
});

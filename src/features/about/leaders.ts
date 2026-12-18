import type { StaticImageData } from "next/image";
import { CHAIRMAN, CHAIRMAN_BIO, isManagingDirector, MD_BIO, sameName, type AboutData, type Leader } from "./about";
import rasoolPhoto from "./photos/mohammed-rasool.jpg";
import salmanPhoto from "./photos/salman-ahmed.jpg";

/**
 * The leaders to show (table leaders; until it exists, the built-in Chairman + the faculty row whose
 * role is Managing Director) and the teachers for the wall (teaching staff, leaders left out).
 * A leader's own photo wins over the built-in one.
 */
export function resolvePeople(data: AboutData) {
  const md = data.teachers.find(isManagingDirector);
  const builtIn: Array<Leader & { still: StaticImageData }> = [
    { ...CHAIRMAN, bio: CHAIRMAN_BIO, photoUrl: null, photoAlt: "Er. Salman Ahmed writing at the Chairman's desk at AIE", still: salmanPhoto },
    ...(md
      ? [{ name: md.name, role: md.role, qualification: md.qualification, bio: MD_BIO, photoUrl: md.photoUrl, photoAlt: `${md.name} and a colleague holding a bouquet of flowers`, still: rasoolPhoto }]
      : []),
  ];
  const leaders = data.leaders ?? builtIn;
  const stillFor = (name: string) => builtIn.find((b) => sameName(b.name, name))?.still ?? null;
  const isLeader = (name: string) => leaders.some((l) => sameName(l.name, name));
  const teachers = data.teachers.filter((t) => t.staff === "teaching" && !isLeader(t.name));
  const office = data.teachers.filter((t) => t.staff === "office" && !isLeader(t.name));
  return { leaders, stillFor, teachers, office };
}

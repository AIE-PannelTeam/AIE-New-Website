/** Home ticket: the stops printed on it and the admission link it opens. Pure data. */
import { STATIONS, type RouteDef, type RouteKey } from "@/components/line-map/data";

/** Class 10 forks, so its ticket names both ways instead of one of them. */
export function ticketStops(route: RouteDef): string[] {
  if (route.key === "class10") return ["Class 10", "Inter or Diploma", "B.E / B.Tech", "Job skills", "Career"];
  return route.chains[0]!.stations.map((id) => STATIONS[id].title);
}

/** What the admission form can already fill in for each route (see AdmissionView). */
const PREFILL: Record<RouteKey, string> = {
  class10: "level=class-10",
  "intermediate-mpc": "level=intermediate&stream=mpc&interest=eapcet",
  "intermediate-mec-cec": "interest=board",
  diploma: "interest=ecet",
  be: "interest=semester",
  skill: "interest=skill",
};

export const admissionHref = (route: RouteDef): string => `/admission?${PREFILL[route.key]}`;

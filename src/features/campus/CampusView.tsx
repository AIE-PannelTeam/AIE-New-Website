"use client";

import type { CampusData } from "./campus";
import { DayStage } from "./DayStage";
import { Moments } from "./Moments";
import { useViewer } from "./useViewer";

export function CampusView({ data }: { data: CampusData }) {
  const { show, viewer } = useViewer();
  return (
    <>
      <DayStage data={data} show={show} />
      <Moments media={data.moments} show={show} />
      {viewer}
    </>
  );
}

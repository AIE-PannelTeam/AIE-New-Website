import { MAP_H, MAP_W, STATION_ORDER, STATIONS, TRACKS } from "@/components/line-map/data";
import { Button } from "@/components/ui/Button";
import { getSettings } from "@/lib/data/settings";
import { telHref } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import { StatusPage } from "./StatusPage";
import styles from "./StatusPage.module.css";

/** Static mini Line Map: every track dim, plus a dashed "?" station off the line. */
function MiniMap() {
  return (
    <svg className={styles.map} viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true">
      {TRACKS.map((t) => (
        <path key={t.id} d={t.d} className={styles.track} />
      ))}
      {STATION_ORDER.map((id) => (
        <circle key={id} cx={STATIONS[id].x} cy={STATIONS[id].y} r={15} className={styles.stop} />
      ))}
      <circle cx={1150} cy={430} r={40} className={styles.lost} />
      <text x={1150} y={446} textAnchor="middle" className={styles.lostMark}>
        ?
      </text>
    </svg>
  );
}

/** 404 content (Prompt 00, section 11), without the header and footer. */
export async function NotFoundContent() {
  const settings = await getSettings();
  const wa = waLink(settings.whatsapp, "Hello AIE, I could not find a page on your website. Please help me.");
  const phone = settings.phones[0] ?? null;

  return (
    <StatusPage
      kicker="404 · Off the line"
      title="This station doesn't exist."
      actions={
        <>
          <Button href="/" variant="accent">
            Home
          </Button>
          <Button href="/programs" variant="outline-dark">
            Programs
          </Button>
          {wa ? (
            <Button href={wa} variant="whatsapp">
              WhatsApp us
            </Button>
          ) : (
            phone && (
              <Button href={telHref(phone)} variant="outline-dark">
                Call us
              </Button>
            )
          )}
        </>
      }
      extra={<MiniMap />}
    >
      <p>The page you asked for is not on our map. Pick a station below to get back on track.</p>
    </StatusPage>
  );
}

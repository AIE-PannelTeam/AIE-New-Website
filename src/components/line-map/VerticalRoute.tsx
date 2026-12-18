import Link from "next/link";
import { STATIONS, type RouteDef, type StationId } from "./data";
import styles from "./VerticalRoute.module.css";

function Stop({ id, route }: { id: StationId; route: RouteDef }) {
  const s = STATIONS[id];
  const isHere = id === route.here;
  const sub = isHere ? "you are here" : (route.subtitles[id] ?? s.subtitle);
  return (
    <li className={styles.stop} data-here={isHere || undefined}>
      <span className={styles.dot} aria-hidden="true" />
      {s.href ? (
        <Link href={s.href} className={styles.link}>
          <span className={styles.title}>{s.title}</span>
          {sub && <span className={styles.sub}>{sub}</span>}
        </Link>
      ) : (
        <span className={styles.link}>
          <span className={styles.title}>{s.title}</span>
          {sub && <span className={styles.sub}>{sub}</span>}
        </span>
      )}
    </li>
  );
}

/** Mobile Line Map: the chosen route as a vertical metro line. */
export function VerticalRoute({ route }: { route: RouteDef }) {
  return (
    <ol className={styles.line} aria-label={`Your route: ${route.title}`} key={route.key}>
      {route.vertical.map((item, i) =>
        typeof item === "string" ? (
          <Stop key={item} id={item} route={route} />
        ) : (
          <li key={`fork-${i}`} className={styles.fork}>
            <p className={`label ${styles.or}`}>Two ways forward</p>
            <div className={styles.branches}>
              {item.fork.map((branch, bi) => (
                <ol key={bi} className={styles.branch} aria-label={bi === 0 ? "Via Intermediate" : "Via Diploma"}>
                  {branch.map((id) => (
                    <Stop key={id} id={id} route={route} />
                  ))}
                </ol>
              ))}
            </div>
          </li>
        ),
      )}
    </ol>
  );
}

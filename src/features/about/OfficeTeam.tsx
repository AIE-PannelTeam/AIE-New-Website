import Image from "next/image";
import type { CSSProperties } from "react";
import { initials, type Teacher } from "./about";
import styles from "./About.module.css";
import { STORAGE_IMAGE } from "@/lib/images";

/**
 * "Office team" on the Instructors page: the same hanging ID cards as the
 * faculty wall (clip, colour bar, photo or initials, name, role), without the
 * filter or the flip. Rendered on the server, so it shows without JavaScript.
 */
export function OfficeTeam({ people }: { people: Teacher[] }) {
  if (people.length === 0) return null;
  return (
    <section className={styles.office} aria-labelledby="office-title">
      <div className="container">
        <h2 id="office-title" className={styles.h2}>
          Office team
        </h2>
        <ul role="list" className={styles.wall}>
          {people.map((p) => (
            <li
              key={p.id}
              className={styles.slot}
              style={{ "--dept": "var(--c-sea)" } as CSSProperties}
            >
              <div className={styles.hanger}>
                <span className={styles.clip} aria-hidden="true" />
                {/* the flipper grid makes every card in a row as tall as the tallest, like the faculty wall */}
                <div className={styles.flipper}>
                  <div className={styles.front}>
                    <span className={styles.bar} aria-hidden="true" />
                    <div className={styles.photo}>
                      {p.photoUrl ? (
                        <Image
                          src={p.photoUrl}
                          alt={`Photo of ${p.name}`}
                          fill
                          sizes="(min-width: 1024px) 276px, 45vw"
                          {...STORAGE_IMAGE}
                          className={styles.photoImg}
                        />
                      ) : (
                        <span className={styles.initials} aria-hidden="true">
                          {initials(p.name)}
                        </span>
                      )}
                    </div>
                    <h3 className={styles.name}>{p.name}</h3>
                    <p className={styles.role}>{p.role}</p>
                    {p.qualification && (
                      <p className={styles.qual}>{p.qualification}</p>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

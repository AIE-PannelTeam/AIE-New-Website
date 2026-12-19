import Image, { type StaticImageData } from "next/image";
import { RevealOnScroll } from "@/components/motion/RevealOnScroll";
import { initials } from "./about";
import styles from "./About.module.css";
import { STORAGE_IMAGE } from "@/lib/images";

interface Props {
  name: string;
  role: string;
  qualification: string | null;
  bio: string[];
  /** null = initials until the office adds a photo */
  photo: StaticImageData | string | null;
  alt: string;
  /** wide screens: photo left, text right */
  flip?: boolean;
  /** the first one is on screen at once: load its photo early */
  first?: boolean;
}

/** One leader in the hero: paragraphs on one side, photo with an overlapping name plate on the other. */
export function LeaderProfile({ name, role, qualification, bio, photo, alt, flip, first }: Props) {
  return (
    <section className={`container ${styles.leader} ${flip ? styles.flip : ""}`} aria-label={`${role}: ${name}`}>
      <div>
        <h2 className={styles.leaderTitle}>
          <span className={styles.titleA}>About our</span> <span className={styles.titleB}>{role}.</span>
        </h2>
        <div className={styles.bio}>
          {bio.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
      </div>
      <RevealOnScroll as="figure" className={`${styles.photoWrap} ${first ? styles.onLoad : ""}`}>
        <div className={styles.frame}>
          {photo ? (
            <Image src={photo} alt={alt} fill priority={first} sizes="(min-width: 1280px) 616px, (min-width: 1024px) 48vw, 92vw" unoptimized={typeof photo === "string" && STORAGE_IMAGE.unoptimized} className={styles.photoImg} />
          ) : (
            <span className={styles.frameInitials} aria-hidden="true">
              {initials(name)}
            </span>
          )}
        </div>
        <figcaption className={styles.plate}>
          <span className={styles.plateName}>{name}</span>
          <span className={styles.plateRole}>{role}</span>
          {qualification && <span className={styles.plateQual}>{qualification}</span>}
        </figcaption>
      </RevealOnScroll>
    </section>
  );
}

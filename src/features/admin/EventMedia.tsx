"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { afterUpload, setEventCover } from "./actions";
import { Icon } from "./icons";
import { CACHE_SECONDS, fileProblem, isVideoName, publicUrl, safeFileName } from "./storage";
import { dropHandlers } from "./UploadField";
import styles from "./Admin.module.css";

const BUCKET = "event-photos" as const;

/**
 * Photos and videos of one event = the files in the Storage folder named like
 * the event's short key (the album shows them in file-name order, i.e. upload
 * order). A picture with the same name as a video is that video's still.
 */
export function EventMedia({ eventId, slug, cover }: { eventId: string; slug: string; cover: string | null }) {
  const router = useRouter();
  const inputId = useId();
  const [files, setFiles] = useState<string[] | null>(null);
  const [current, setCurrent] = useState(cover);
  const [progress, setProgress] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: e } = await browserClient().storage.from(BUCKET).list(slug, { limit: 1000, sortBy: { column: "name", order: "asc" } });
    if (e) return setError(`The photos could not be listed: ${e.message}`);
    setFiles((data ?? []).map((f) => f.name).filter((n) => n && !n.startsWith(".")));
  }, [slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load of the folder
    void load();
  }, [load]);

  const done = async () => {
    await afterUpload();
    await load();
    router.refresh();
  };

  const upload = async (chosen: File[]) => {
    if (progress) return;
    setError(null);
    const problems = chosen.map((f) => fileProblem(f, BUCKET, "media")).filter(Boolean);
    if (problems.length) return setError(problems.join(" "));
    const failed: string[] = [];
    for (const [i, file] of chosen.entries()) {
      setProgress(`Uploading ${i + 1} of ${chosen.length}…`);
      const { error: e } = await browserClient()
        .storage.from(BUCKET)
        .upload(`${slug}/${safeFileName(file.name, Date.now() + i)}`, file, { contentType: file.type, upsert: false, cacheControl: CACHE_SECONDS });
      if (e) failed.push(`${file.name} (${e.message})`);
    }
    setProgress(null);
    if (failed.length) setError(`Not uploaded: ${failed.join(", ")}.`);
    await done();
  };

  const remove = async (name: string) => {
    if (!window.confirm(`Delete ${name} from this album? This cannot be undone.`)) return;
    const { error: e } = await browserClient().storage.from(BUCKET).remove([`${slug}/${name}`]);
    if (e) return setError(`Not deleted: ${e.message}`);
    if (current === name) {
      await setEventCover(eventId, null);
      setCurrent(null);
    }
    await done();
  };

  const makeCover = async (name: string) => {
    const r = await setEventCover(eventId, name);
    if (r.error) return setError(r.error);
    setCurrent(name);
    router.refresh();
  };

  const videos = files?.filter(isVideoName).length ?? 0;

  return (
    <section className={styles.panel} aria-labelledby="media-title">
      <div className={styles.panelHead}>
        <div>
          <h2 id="media-title" className={styles.h2}>
            Photos and videos
          </h2>
          <p className={styles.help} aria-live="polite">
            {files ? `${files.length - videos} photo${files.length - videos === 1 ? "" : "s"} · ${videos} video${videos === 1 ? "" : "s"}` : "Loading…"}
          </p>
        </div>
      </div>

      <input
        id={inputId}
        type="file"
        multiple
        className={`visually-hidden ${styles.fileInput}`}
        accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
        disabled={progress !== null}
        onChange={(e) => {
          const list = e.target.files ? [...e.target.files] : [];
          e.target.value = "";
          if (list.length) void upload(list);
        }}
      />
      <label htmlFor={inputId} className={styles.drop} data-over={over || undefined} aria-disabled={progress !== null || undefined} {...dropHandlers(setOver, (list) => void upload(list))}>
        <span className={styles.dropIcon}>
          <Icon name="upload" size={20} />
        </span>
        <strong>{progress ?? "Drop photos and videos here, or click to choose (many at once)"}</strong>
        <span>Photos: JPG, PNG, WebP · Videos: MP4, WebM, MOV · up to 50 MB each</span>
      </label>
      <p className={`${styles.help} ${styles.dropNote}`}>
        A photo with exactly the same name as a video becomes that video&apos;s still picture. Remember the switches &quot;Everyone in the photos agreed&quot; and &quot;Show on the
        website&quot; above.
      </p>

      {error && (
        <p className={`${styles.alertError} ${styles.flash}`} role="alert">
          {error}
        </p>
      )}
      {files && files.length > 0 && (
        <ul role="list" className={styles.mediaGrid}>
          {files.map((name) => {
            const url = publicUrl(BUCKET, `${slug}/${name}`);
            const video = isVideoName(name);
            return (
              <li key={name} className={styles.mediaItem}>
                {video ? (
                  <video src={`${url}#t=0.5`} muted preload="metadata" className={styles.mediaThumb} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of a Storage file
                  <img src={url} alt="" loading="lazy" className={styles.mediaThumb} />
                )}
                {(current === name || video) && (
                  <span className={`${styles.badge} ${styles.mediaTag}`}>
                    {current === name ? (
                      <>
                        <Icon name="star" size={12} /> Cover
                      </>
                    ) : (
                      "Video"
                    )}
                  </span>
                )}
                <span className={styles.fileName}>{name}</span>
                <div className={styles.mediaBtns}>
                  {current !== name && (
                    <button type="button" className={styles.linkBtn} onClick={() => void makeCover(name)}>
                      <Icon name="star" size={14} /> Make cover
                    </button>
                  )}
                  <button type="button" className={styles.linkDanger} onClick={() => void remove(name)}>
                    <Icon name="trash" size={14} /> Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

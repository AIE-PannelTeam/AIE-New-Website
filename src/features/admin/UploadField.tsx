"use client";

import { useId, useState, type DragEvent } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { Icon } from "./icons";
import type { Field } from "./resources";
import { BUCKET_LIMIT_MB, CACHE_SECONDS, fileProblem, isVideoName, publicUrl, safeFileName } from "./storage";
import styles from "./Admin.module.css";

type UploadDef = Extract<Field, { type: "upload" }>;

/** The link to show for a stored value (full URL, path in the bucket, or file name at its root). */
function previewOf(f: UploadDef, value: string): string | null {
  if (!value) return null;
  return f.store === "url" ? value : publicUrl(f.bucket, value);
}

/** Drag-and-drop helpers shared with the event album. */
export function dropHandlers(setOver: (v: boolean) => void, onFiles: (files: File[]) => void) {
  return {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setOver(false);
      const files = [...e.dataTransfer.files];
      if (files.length) onFiles(files);
    },
  };
}

/**
 * Upload box: drop a file or choose one; it goes straight from the browser to
 * Supabase Storage (admins only), and the hidden input carries the link / path
 * / name to the save action. "Remove" only empties the box; the old file stays
 * in Storage.
 */
export function UploadField({ field: f, initial, labelledBy }: { field: UploadDef; initial: string; labelledBy: string }) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const preview = previewOf(f, value);
  const kinds = f.accept === "image" ? "JPG, PNG or WebP" : "photo or MP4 video";

  const upload = async (file: File) => {
    setError(null);
    const problem = fileProblem(file, f.bucket, f.accept);
    if (problem) return setError(problem);
    setBusy(true);
    try {
      const name = safeFileName(file.name);
      const path = f.folder ? `${f.folder}/${name}` : name;
      const { error: upErr } = await browserClient().storage.from(f.bucket).upload(path, file, { contentType: file.type, upsert: false, cacheControl: CACHE_SECONDS });
      if (upErr) throw new Error(upErr.message);
      setValue(f.store === "url" ? publicUrl(f.bucket, path) : f.store === "path" ? path : name);
      // tell the form something changed (it shows "not saved yet")
      document.getElementById(inputId)?.dispatchEvent(new Event("change", { bubbles: true }));
    } catch (e) {
      setError(`Upload failed: ${e instanceof Error ? e.message : "please try again"}. Are you still signed in?`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.upload} role="group" aria-labelledby={labelledBy}>
      <input type="hidden" name={f.name} value={value} />
      {preview ? (
        isVideoName(value) ? (
          <video src={`${preview}#t=0.5`} className={styles.preview} controls muted preload="metadata" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- admin preview of a Storage file
          <img src={preview} alt="" className={styles.preview} />
        )
      ) : (
        <span className={styles.previewEmpty}>
          <Icon name="image" size={28} />
          No picture yet
        </span>
      )}

      {/* the input comes first so its focus ring can be drawn on the drop area (CSS: .fileInput:focus-visible + .drop) */}
      <input
        id={inputId}
        type="file"
        className={`visually-hidden ${styles.fileInput}`}
        accept={f.accept === "image" ? "image/jpeg,image/png,image/webp,image/avif" : "image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm"}
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(file);
        }}
      />
      <label
        htmlFor={inputId}
        className={styles.drop}
        data-over={over || undefined}
        aria-disabled={busy || undefined}
        {...dropHandlers(setOver, (files) => !busy && files[0] && void upload(files[0]))}
      >
        <span className={styles.dropIcon}>
          <Icon name="upload" size={20} />
        </span>
        <strong>{busy ? "Uploading, please wait…" : value ? "Drop a new file to replace it" : "Drop a file here or click to choose"}</strong>
        <span>
          {kinds}, up to {BUCKET_LIMIT_MB[f.bucket]} MB
        </span>
      </label>

      {(value || error || value !== initial) && (
        <div className={styles.uploadMeta}>
          {value && <span className={styles.fileName}>{value.split("/").pop()}</span>}
          {value && !busy && (
            <button
              type="button"
              className={styles.linkDanger}
              onClick={(e) => {
                setValue("");
                e.currentTarget.dispatchEvent(new Event("change", { bubbles: true }));
              }}
            >
              <Icon name="trash" size={14} /> Remove
            </button>
          )}
          {value !== initial && !busy && <span className={styles.help}>Uploaded. Press Save to use it.</span>}
          {error && (
            <p className={styles.fieldError} role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

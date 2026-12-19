/** Storage helpers shared by the admin upload boxes (browser) and tests. */
import type { Bucket } from "./resources";

/**
 * Browsers and Supabase's network may keep an uploaded file for a year: every
 * upload gets a new, unique name (safeFileName) and is never overwritten.
 */
export const CACHE_SECONDS = "31536000";

/** Largest file each bucket takes (set in the migrations). */
export const BUCKET_LIMIT_MB: Record<Bucket, number> = { "site-media": 10, "campus-media": 20, "event-photos": 50 };

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
export const isVideoName = (name: string) => /\.(mp4|webm|mov)$/i.test(name);

/** Public link of a file in a public bucket. */
export function publicUrl(bucket: Bucket, path: string): string {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
  return `${base}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * A safe, unique file name: "Annual Day (1).JPG" -> "k3x9a2-annual-day-1.jpg".
 * The time prefix keeps upload order (albums are sorted by file name) and never overwrites.
 */
export function safeFileName(original: string, now = Date.now()): string {
  const dot = original.lastIndexOf(".");
  const ext = dot > 0 ? original.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  const base = (dot > 0 ? original.slice(0, dot) : original)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return `${now.toString(36)}-${base || "file"}${ext ? `.${ext}` : ""}`;
}

/** Why a file cannot go into this bucket, or null when it can. */
export function fileProblem(file: File, bucket: Bucket, accept: "image" | "media"): string | null {
  const types = accept === "image" ? IMAGE_TYPES : [...IMAGE_TYPES, ...(bucket === "site-media" ? [] : VIDEO_TYPES)];
  if (!types.includes(file.type)) return `"${file.name}" is not a ${accept === "image" ? "JPG, PNG or WebP photo" : "photo (JPG, PNG, WebP) or video (MP4, WebM)"}.`;
  if (bucket === "campus-media" && file.type === "video/quicktime") return `"${file.name}": campus videos must be MP4 or WebM.`;
  const max = BUCKET_LIMIT_MB[bucket];
  if (file.size > max * 1024 * 1024) return `"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB; the most is ${max} MB. Make it smaller first.`;
  return null;
}

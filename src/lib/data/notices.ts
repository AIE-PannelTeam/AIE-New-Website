import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import type { Notice, NoticeStatus, NoticeType } from "./types";

interface NoticeRow {
  id: string;
  type: NoticeType;
  title: string;
  date: string | null;
  status: NoticeStatus;
  link: string | null;
  created_at: string;
}

export const MAX_BOARD_NOTICES = 4;

/**
 * Up to 4 active notices, newest first. The RLS policy only returns rows
 * inside their publish_from / publish_to window, so no date filter is needed here.
 * Returns [] when the DB is not configured; throws on a real read failure so
 * the caller can hide the board.
 */
export async function getActiveNotices(revalidateSeconds = 60): Promise<Notice[]> {
  const db = createPublicClient(revalidateSeconds, ["notices"]);
  if (!db) return [];

  const { data, error } = await db
    .from("notices")
    .select("id, type, title, date, status, link, created_at")
    .neq("status", "closed")
    .order("created_at", { ascending: false })
    .limit(MAX_BOARD_NOTICES)
    .returns<NoticeRow[]>();

  if (error) throw new Error(`[notices] read failed: ${error.message}`);

  return (data ?? []).map((r) => ({
    id: r.id,
    type: r.type,
    title: r.title,
    date: r.date,
    status: r.status,
    link: r.link,
    createdAt: r.created_at,
  }));
}

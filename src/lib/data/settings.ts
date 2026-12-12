import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { DEFAULT_SETTINGS } from "./defaults";
import { isStage, type SiteSettings, type SocialLinks } from "./types";

interface SettingsRow {
  phones: string[] | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  social: SocialLinks | null;
  since_year: number | null;
  default_stage: string | null;
}

/** Office-editable settings (single row). Falls back to verified defaults. */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  const db = createPublicClient(300, ["settings"]);
  if (!db) return DEFAULT_SETTINGS;

  const { data, error } = await db
    .from("settings")
    .select("phones, whatsapp, email, address, social, since_year, default_stage")
    .eq("id", 1)
    .maybeSingle<SettingsRow>();

  if (error || !data) {
    if (error) console.error("[settings] read failed:", error.message);
    return DEFAULT_SETTINGS;
  }

  return {
    phones: data.phones?.filter(Boolean) ?? [],
    whatsapp: data.whatsapp || null,
    email: data.email || null,
    address: data.address || null,
    social: data.social ?? {},
    sinceYear: data.since_year,
    defaultStage: isStage(data.default_stage) ? data.default_stage : DEFAULT_SETTINGS.defaultStage,
  };
});

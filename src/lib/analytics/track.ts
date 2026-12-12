/**
 * Fixed analytics event names (Prompt 00 section 11).
 * Never put personal data (name, mobile, email) in params.
 * No provider is wired yet: events go to window.dataLayer if a tag manager
 * adds one later, and to the console in development.
 */
export type AnalyticsEvent =
  | "route_chip_select"
  | "whatsapp_click"
  | "call_click"
  | "enquiry_start"
  | "enquiry_submit"
  | "dpp_answer"
  | "syllabus_open"
  | "directions_click";

type Params = Record<string, string | number | boolean>;

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

export function track(event: AnalyticsEvent, params: Params = {}): void {
  if (typeof window === "undefined") return;
  window.dataLayer?.push({ event, ...params });
  if (process.env.NODE_ENV === "development") console.debug("[track]", event, params);
}

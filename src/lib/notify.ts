import "server-only";

/**
 * Tells the office by email that a new enquiry was saved (Resend, resend.com).
 * Off until RESEND_API_KEY, ENQUIRY_EMAIL_FROM and ENQUIRY_EMAIL_TO are set.
 * The email never carries the student's name or mobile: those stay in the
 * database, and the number is enough to find the row. Never throws.
 */
export async function notifyOffice(e: { publicId: string; study: string | null; interest: string | null }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ENQUIRY_EMAIL_FROM;
  const to = process.env.ENQUIRY_EMAIL_TO;
  if (!key || !from || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: to.split(",").map((t) => t.trim()),
        subject: `New enquiry ${e.publicId}`,
        text: [
          `Enquiry number: ${e.publicId}`,
          `Studying: ${e.study ?? "-"}`,
          `Wants: ${e.interest ?? "-"}`,
          "",
          "Open the enquiries table to see the name and mobile number, and call back.",
        ].join("\n"),
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) console.error("[notify] email not sent:", res.status);
    return res.ok;
  } catch (err) {
    console.error("[notify] email not sent:", err instanceof Error ? err.message : "unknown error");
    return false;
  }
}

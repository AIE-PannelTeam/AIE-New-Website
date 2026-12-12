import { z } from "zod";

/** Bump when the consent wording changes; saved with every enquiry. */
export const CONSENT_VERSION = "2026-12-v1";

export const CONSENT_TEXT = {
  adult: "AIE may call or WhatsApp me about this admission request.",
  minor: "My parent or guardian agrees that AIE may call or WhatsApp us about this request.",
} as const;

/** 10-digit Indian mobile; accepts +91 / 0 / spaces and normalises. */
export const indianMobile = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number."));

const name = z.string().trim().min(2, "Enter your name.").max(80, "Name is too long.");

export const enquirySchema = z
  .object({
    name,
    mobile: indianMobile,
    isMinor: z.boolean(),
    guardianName: z.string().trim().max(80).optional().default(""),
    guardianMobile: z.string().optional().default(""),
    consent: z.literal(true, { error: "Please tick the box so we can contact you." }),
    channel: z.enum(["whatsapp", "callback", "form"]),
    level: z.string().max(20).optional(),
    stream: z.string().max(40).optional(),
    semester: z.number().int().min(1).max(8).nullable().optional(),
    subjects: z
      .array(
        z.object({
          id: z.number().int().nullable(),
          name: z.string().max(80),
          fee: z.number().nullable(),
          unit: z.string().max(20),
        }),
      )
      .max(40)
      .optional()
      .default([]),
    timing: z.enum(["night", "day_forwarding", "job_skill", "entrance"]).nullable().optional(),
    branch: z.string().max(40).nullable().optional(),
    ticketCode: z.string().max(20).optional(),
    sourcePage: z.string().max(120).optional(),
    /** honeypot: real people never see or fill this */
    company: z.string().max(0, "Bot").optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (!v.isMinor) return;
    if (v.guardianName.length < 2) ctx.addIssue({ code: "custom", path: ["guardianName"], message: "Enter your parent or guardian's name." });
    const gm = indianMobile.safeParse(v.guardianMobile);
    if (!gm.success) ctx.addIssue({ code: "custom", path: ["guardianMobile"], message: "Enter a 10-digit mobile number." });
  });

export type EnquiryInput = z.input<typeof enquirySchema>;
export type Enquiry = z.output<typeof enquirySchema>;

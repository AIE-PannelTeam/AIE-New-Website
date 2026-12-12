import { Bricolage_Grotesque, JetBrains_Mono, Manrope } from "next/font/google";

/*
 * next/font downloads these at build time and serves them from our own
 * domain (self-hosted, no request to Google from the visitor).
 * The ₹ sign falls back to --rupee-fallback (tokens.css) if a font lacks it.
 */
export const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  weight: ["800"],
  display: "swap",
  variable: "--font-bricolage",
});

export const manrope = Manrope({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
  variable: "--font-manrope",
});

export const jetbrains = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-jetbrains",
});

export const fontVariables = `${bricolage.variable} ${manrope.variable} ${jetbrains.variable}`;

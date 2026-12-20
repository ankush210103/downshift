export const SITE_NAME = "Downshift";
export const SITE_TAGLINE = "Find the cheapest LLM that still does your job.";

/** Canonical origin for absolute URLs (OG images, emails). */
export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

/** Meterline call booking link; a placeholder until Meterline provides one. */
export const BOOK_CALL_URL = process.env.NEXT_PUBLIC_BOOK_CALL_URL ?? "mailto:sales@meterline.example?subject=Downshift%20report";

export const SPEND_BANDS = ["<1k", "1k-10k", "10k-50k", "50k+"] as const;
export type SpendBand = (typeof SPEND_BANDS)[number];

export const SPEND_BAND_LABELS: Record<SpendBand, string> = {
  "<1k": "Under $1k / month",
  "1k-10k": "$1k–$10k / month",
  "10k-50k": "$10k–$50k / month",
  "50k+": "Over $50k / month",
};

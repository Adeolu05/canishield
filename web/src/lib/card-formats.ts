// The three share-card shapes, shared by the card routes and the share panels.
export const CARD_FORMATS = {
  wide: { width: 1200, height: 630, label: "Wide", use: "X, LinkedIn, Facebook" },
  square: { width: 1080, height: 1080, label: "Square", use: "Instagram feed" },
  story: { width: 1080, height: 1920, label: "Story", use: "Instagram and WhatsApp status, TikTok" },
} as const;
export type CardFormat = keyof typeof CARD_FORMATS;
export const isCardFormat = (f: string | null): f is CardFormat => !!f && Object.hasOwn(CARD_FORMATS, f);

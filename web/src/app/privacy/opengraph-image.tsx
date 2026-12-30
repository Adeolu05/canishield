import { privacyCard } from "@/lib/cards";
import { OG_SIZE } from "@/lib/og";

export const alt = "We collect almost nothing: no accounts, no ads, no tracking";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return privacyCard();
}

import { termsCard } from "@/lib/cards";
import { OG_SIZE } from "@/lib/og";

export const alt = "Terms of use: a record, not a promise. Check the date";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return termsCard();
}

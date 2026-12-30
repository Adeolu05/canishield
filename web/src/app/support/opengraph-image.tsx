import { supportCard } from "@/lib/cards";
import { OG_SIZE } from "@/lib/og";

export const alt = "Keep the checks running: donate shielded ZEC to Can I Shield?";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return supportCard();
}

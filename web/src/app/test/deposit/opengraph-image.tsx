import { depositCard } from "@/lib/cards";
import { OG_SIZE } from "@/lib/og";

export const alt = "Can a shielded wallet deposit here? Send one small deposit to find out";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return depositCard();
}

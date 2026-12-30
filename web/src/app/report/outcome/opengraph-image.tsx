import { outcomeCard } from "@/lib/cards";
import { OG_SIZE } from "@/lib/og";

export const alt = "Sent shielded ZEC? Say what happened: credited, held or refused";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return outcomeCard();
}

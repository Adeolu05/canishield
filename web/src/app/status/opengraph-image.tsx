import { statusCard } from "@/lib/cards";
import { OG_SIZE } from "@/lib/og";

export const alt = "Can I move ZEC right now? Exchange deposits and withdrawals, checked every 5 minutes";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return statusCard();
}

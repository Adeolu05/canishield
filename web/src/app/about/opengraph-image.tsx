import { aboutCard } from "@/lib/cards";
import { OG_SIZE } from "@/lib/og";

export const alt = "Every verified result on Can I Shield? has a receipt you can check yourself";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return aboutCard();
}

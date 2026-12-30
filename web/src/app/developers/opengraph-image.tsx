import { developersCard } from "@/lib/cards";
import { OG_SIZE } from "@/lib/og";

export const alt = "Put the answers in your app: one JSON file from Can I Shield?, no key, no tracking";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return developersCard();
}

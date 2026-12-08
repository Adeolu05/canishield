import { boardOgImage } from "@/lib/og-pages";
import { OG_SIZE } from "@/lib/og";

export const alt = "Can I Shield? testnet board";
export const size = OG_SIZE;
export const revalidate = 300;
export const contentType = "image/png";

export default function Image() {
  return boardOgImage("testnet");
}

import { testCard } from "@/lib/cards";
import { OG_SIZE } from "@/lib/og";

export const alt = "Test a service yourself: send a little ZEC and see where it lands";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return testCard();
}

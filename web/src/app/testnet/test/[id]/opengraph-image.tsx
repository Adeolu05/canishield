import { receiptOgImage } from "@/lib/og-pages";
import { OG_SIZE } from "@/lib/og";

export const alt = "Can I Shield? test receipt: where the payment landed, once the result is published";
export const size = OG_SIZE;
export const revalidate = 300;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return receiptOgImage("testnet", id);
}

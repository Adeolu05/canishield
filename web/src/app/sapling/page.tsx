import type { Metadata } from "next";
import { SaplingView } from "@/views/sapling";

const title = "Moving out of Sapling";
const description =
  "After NU8, Zcash's Sapling pool takes no new ZEC. Which wallets can move Sapling funds to Ironwood today, and how to reveal less when you do. Every row sourced.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/sapling" },
  // The image comes from ./opengraph-image.tsx (this guide's own light card).
  openGraph: { title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function SaplingPage() {
  return <SaplingView />;
}

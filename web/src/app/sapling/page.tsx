import type { Metadata } from "next";
import { SaplingView } from "@/views/sapling";

const title = "Moving out of Sapling";
const description =
  "After NU8, Zcash's Sapling pool takes no new ZEC. Which wallets can move Sapling funds to Ironwood today, and how to reveal less when you do. Every row sourced.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/sapling" },
  // Pages that set openGraph replace the root's, so name the site card again.
  openGraph: { title, description, images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

export default function SaplingPage() {
  return <SaplingView />;
}

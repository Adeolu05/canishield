import type { Metadata } from "next";
import { saplingPausePhase } from "@/lib/sapling";
import { SaplingView } from "@/views/sapling";

// The wording about the proposed pause follows the date, so rebuild at most once an hour.
export const revalidate = 3600;

const title = "Moving out of Sapling";
const description =
  "A proposal would pause Sapling withdrawals from January 12, 2027. Which Zcash wallets can move Sapling ZEC to Ironwood today, and what each way reveals. Every row sourced.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/sapling" },
  // The image comes from ./opengraph-image.tsx (this guide's own light card).
  openGraph: { title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function SaplingPage() {
  return <SaplingView phase={saplingPausePhase()} />;
}

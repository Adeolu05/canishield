import type { Metadata } from "next";
import { NU8_MAINNET_HEIGHT } from "@/lib/nu8";
import { Nu8View } from "@/views/nu8";

// The countdown reads the scanner's last heartbeat: refresh at most once a minute.
export const revalidate = 60;

const title = "Ready for NU8?";
const description = `Zcash's NU8 upgrade adds post-quantum transparent addresses and stops new deposits into the Sapling pool. What wallet users, Sapling holders, exchange users and node operators should check, with sources, and a live countdown to Mainnet block ${NU8_MAINNET_HEIGHT.toLocaleString("en-US")}.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/nu8" },
  openGraph: { title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function Nu8Page() {
  return <Nu8View />;
}

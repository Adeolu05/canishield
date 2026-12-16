import type { Metadata } from "next";
import { NU8_MAINNET_HEIGHT, nu8CardKey } from "@/lib/nu8";
import { readNu8 } from "@/lib/nu8-data";
import { Nu8View } from "@/views/nu8";

// The countdown reads the scanner's last heartbeat: refresh at most once a minute.
export const revalidate = 60;

const H = NU8_MAINNET_HEIGHT.toLocaleString("en-US");

// The preview image URL carries the blocks-left count, so a link shared later
// gets a card with the count at that time instead of a stale cached one.
export async function generateMetadata(): Promise<Metadata> {
  const state = await readNu8("mainnet", NU8_MAINNET_HEIGHT);
  const live = state.phase === "live";
  const title = live ? "NU8 is live" : "Ready for NU8?";
  const alt = live
    ? "NU8 is live on Zcash: Sapling is closed to new deposits, post-quantum transparent addresses are here, Ironwood keeps working"
    : "Ready for NU8? A live countdown to Zcash's next network upgrade: post-quantum transparent addresses, Sapling closing to new deposits, Ironwood staying";
  const image = { url: `/nu8/card?f=wide&b=${nu8CardKey(state)}`, width: 1200, height: 630, alt };
  const description = live
    ? `Zcash's NU8 upgrade activated at Mainnet block ${H}: post-quantum transparent addresses, and no new deposits into the Sapling pool. What wallet users, Sapling holders, exchange users and node operators should check, with sources.`
    : `Zcash's NU8 upgrade adds post-quantum transparent addresses and stops new deposits into the Sapling pool. What wallet users, Sapling holders, exchange users and node operators should check, with sources, and a live countdown to Mainnet block ${H}.`;
  return {
    title,
    description,
    alternates: { canonical: "/nu8" },
    openGraph: { title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default function Nu8Page() {
  return <Nu8View />;
}

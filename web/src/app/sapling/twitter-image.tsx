import { OG_SIZE, saplingCard } from "@/lib/og";
import { SAPLING_CHECKED, SAPLING_WALLETS, STATUS_META } from "@/lib/sapling";

export const alt = "Moving out of Sapling: which Zcash wallets can move Sapling ZEC to Ironwood today";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function TwitterImage() {
  // The five wallets with a verdict; Keystone ("No Sapling") is on the page but not the card.
  const rows = SAPLING_WALLETS.filter((w) => w.status !== "none").map((w) => ({
    slug: w.slug,
    name: w.slug === "zingo" ? "Zingo PC 3.1.1" : w.name,
    status: STATUS_META[w.status].label,
    tone: STATUS_META[w.status].tone,
  }));
  return saplingCard({ rows, checked: SAPLING_CHECKED.replace(/^(\d+) (\w{3})\w* \d+$/, "$2 $1") });
}

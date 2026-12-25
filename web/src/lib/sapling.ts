// The /sapling guide: which wallets can move Sapling ZEC to Ironwood after NU8.
// Every row is checked against the wallet's own release notes, docs or forum
// post, read 21 December 2026, unless its `evidence` line says otherwise.
// Wallets with no documented path are listed as unconfirmed, never guessed.
// Recheck a row before changing it.

export const SAPLING_CHECKED = "21 December 2026";

export type Source = { label: string; href: string };

export const SAPLING_SOURCES = {
  zip219: { label: "ZIP 219: Disabling new value in the Sapling pool (Draft)", href: "https://zips.z.cash/zip-0219" },
  zf: { label: "NU8 updates (forum, Zcash Foundation, 11 Dec 2026)", href: "https://forum.zcashcommunity.com/t/nu8-updates/60063" },
  nozyDesktop: { label: "Nozy desktop beta.13 release (16 Dec 2026)", href: "https://github.com/LEONINE-DAO/Nozy-wallet/releases/tag/desktop-v1.0.0-beta.13" },
  nozyCode: { label: "Nozy source: Sapling to Ironwood (v2.4.10)", href: "https://github.com/LEONINE-DAO/Nozy-wallet/blob/v2.4.10/src/sapling_tx.rs" },
  nozyTx: { label: "Nozy founder's own Sapling to Ironwood transaction (block 3,431,668, 31 Jul 2026)", href: "https://zecblock.com/tx/526c92439887e715aab0c52d78eaddddec51d54f724796bbf80b83f008da571b" },
  zodl: { label: "Navigating NU8 with Zodl (forum, Zodl, 18 Dec 2026)", href: "https://forum.zcashcommunity.com/t/navigating-nu8-with-zodl/60295" },
  zkool639: { label: "ZKool 6.39 release (forum, 10 Dec 2026)", href: "https://forum.zcashcommunity.com/t/zkool-the-successor-to-ywallet/51139/156" },
  zkool640: { label: "ZKool 6.40 release (forum, 16 Dec 2026)", href: "https://forum.zcashcommunity.com/t/zkool-the-successor-to-ywallet/51139/157" },
  cakeDocs: { label: "Cake Wallet docs: Ironwood migration", href: "https://docs.cakewallet.com/cryptos/zcash/ironwood-migration" },
  cakeNotes: { label: "Cake Wallet release notes (6.7.0, 15 Dec 2026)", href: "https://docs.cakewallet.com/release-notes" },
  zingo: { label: "Zingo PC 3.1.1 release notes", href: "https://github.com/zingolabs/zingo-pc/releases/tag/zingo-pc-3.1.1-210" },
  ywallet: { label: "YWallet README (hhanh00/zwallet)", href: "https://github.com/hhanh00/zwallet" },
  keystone: { label: "librustzcash #3477: Sapling to Ironwood migration", href: "https://github.com/zcash/librustzcash/issues/3477" },
  vizor: { label: "Zcash NU8 is live (Vizor guide, 18 Dec 2026)", href: "https://vizor.cash/blog/zcash-nu8-post-quantum/" },
  census: { label: "Zcash wallet migration census (CC BY 4.0, 19 Dec 2026)", href: "https://github.com/GalleylaCryptoCurrancy/zcash-wallet-migration-census" },
} as const satisfies Record<string, Source>;

/**
 * yes: you can start a private Sapling to Ironwood move yourself.
 * auto: the wallet moves Sapling funds to Ironwood on its own.
 * later: not yet; the wallet says a tool is coming.
 * no: the wallet says it doesn't, or it no longer supports Zcash.
 * none: the wallet never holds Sapling funds.
 */
export type SaplingStatus = "yes" | "auto" | "later" | "no" | "none";

export type SaplingWallet = {
  slug: string;
  name: string;
  status: SaplingStatus;
  verdict: string;
  how: string;
  /** How the row was checked, when it isn't the wallet's own docs read on SAPLING_CHECKED. */
  evidence?: string;
  sources: Source[];
};

const S = SAPLING_SOURCES;

export const SAPLING_WALLETS: SaplingWallet[] = [
  {
    slug: "zkool",
    name: "ZKool",
    status: "yes",
    verdict: "Yes, when you choose",
    how: "Open Note Migration and pick Sapling as the source and Ironwood as the destination. It splits notes into standard amounts and shows the fees before you start. Note Migration gained Sapling in 6.39; after NU8 you need 6.40 or later to send at all.",
    sources: [S.zkool639, S.zkool640],
  },
  {
    slug: "cake-wallet",
    name: "Cake Wallet",
    status: "auto",
    verdict: "Yes, automatically",
    how: "Cake shields Sapling funds into Ironwood for you, with the same autoshielding it uses for transparent funds. There is nothing to start. Update to 6.7.0 for NU8.",
    sources: [S.cakeDocs, S.cakeNotes],
  },
  {
    slug: "nozy",
    name: "Nozy",
    status: "yes",
    verdict: "Yes, when you choose",
    how: "In desktop beta.13, open the Sapling tab on the home screen and press Shield Sapling. The command-line app does it too, from v2.4.10. Each press moves one note, so repeat until none are left. It needs a Zebra node and a lightwalletd server, by default on your own computer.",
    evidence: "Read in Nozy's source code on 23 December 2026. Nozy's founder shared his own Sapling to Ironwood transaction from before NU8, and we confirmed it on ZecBlock. We haven't tested it with real funds ourselves.",
    sources: [S.nozyDesktop, S.nozyCode, S.nozyTx],
  },
  {
    slug: "zodl",
    name: "Zodl",
    status: "later",
    verdict: "No private tool yet",
    how: "Zodl 3.23's migration tool moves Sapling funds to a post-quantum transparent address, which makes the amount and the new balance public. For a shielded move, Zodl says a dedicated Sapling-to-Ironwood tool is in development.",
    sources: [S.zodl],
  },
  {
    slug: "zingo",
    name: "Zingo PC",
    status: "no",
    verdict: "Not in 3.1.1",
    how: "The 3.1.1 release notes say Sapling-to-Ironwood migration is not supported in this release.",
    sources: [S.zingo],
  },
  {
    slug: "ywallet",
    name: "YWallet",
    status: "no",
    verdict: "No Zcash since Ironwood",
    how: "YWallet stopped supporting Zcash at the Ironwood update, and its developer points Zcash users to ZKool. Restore your seed phrase in ZKool, then migrate there.",
    sources: [S.ywallet],
  },
  {
    slug: "keystone",
    name: "Keystone",
    status: "none",
    verdict: "No Sapling to move",
    how: "Keystone doesn't support Sapling: a Keystone-paired account has no Sapling part, so it has no Sapling funds to move.",
    sources: [S.keystone],
  },
];

/** Wallets whose Sapling-to-Ironwood path we haven't confirmed from their own sources. Not a verdict. */
export const SAPLING_UNCONFIRMED = ["Vizor", "Edge", "Unstoppable", "Noir Wallet"] as const;

export const STATUS_META: Record<SaplingStatus, { label: string; tone: "ok" | "warn" | "bad" | "neutral" }> = {
  yes: { label: "Yes", tone: "ok" },
  auto: { label: "Automatic", tone: "ok" },
  later: { label: "Not yet", tone: "warn" },
  no: { label: "No", tone: "bad" },
  none: { label: "No Sapling", tone: "neutral" },
};

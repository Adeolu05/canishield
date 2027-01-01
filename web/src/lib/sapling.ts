// The /sapling guide: which wallets can move Sapling ZEC to Ironwood after NU8.
// Every row is checked against the wallet's own release notes, docs or forum
// post, read 27 December 2026, unless its `evidence` line says otherwise.
// Wallets with no documented path are listed as unconfirmed, never guessed.
// Recheck a row before changing it.

export const SAPLING_CHECKED = "27 December 2026";

export type Source = { label: string; href: string };

export const SAPLING_SOURCES = {
  zip219: { label: "ZIP 219: Disabling new value in the Sapling pool (Draft)", href: "https://zips.z.cash/zip-0219" },
  pause: { label: "Proposal to pause Sapling withdrawals on Jan 12 (forum, 22 Dec 2026)", href: "https://forum.zcashcommunity.com/t/proposal-to-disable-sapling-withdrawals-on-jan-12th-until-quantum-recovery-goes-live/60414" },
  pausePoll: { label: "The Sapling pause poll, explained (Zcash Foundation)", href: "https://zfnd.org/the-sapling-pause-poll" },
  argos: { label: "Argos Rescue Wallet (Sovright)", href: "https://argos.sovright.com/" },
  zf: { label: "NU8 updates (forum, Zcash Foundation, 11 Dec 2026)", href: "https://forum.zcashcommunity.com/t/nu8-updates/60063" },
  nozyDesktop: { label: "Nozy desktop beta.13 release (16 Dec 2026)", href: "https://github.com/LEONINE-DAO/Nozy-wallet/releases/tag/desktop-v1.0.0-beta.13" },
  nozyCode: { label: "Nozy source: Sapling to Ironwood (v2.4.10)", href: "https://github.com/LEONINE-DAO/Nozy-wallet/blob/v2.4.10/src/sapling_tx.rs" },
  nozyTx: { label: "Nozy founder's own Sapling to Ironwood transaction (block 3,431,668, 31 Jul 2026)", href: "https://zecblock.com/tx/526c92439887e715aab0c52d78eaddddec51d54f724796bbf80b83f008da571b" },
  zodl: { label: "Navigating NU8 with Zodl (forum, Zodl, 18 Dec 2026)", href: "https://forum.zcashcommunity.com/t/navigating-nu8-with-zodl/60295" },
  zodl324: { label: "Zodl 3.24.0 release (22 Dec 2026)", href: "https://github.com/zodl-inc/zodl-android/releases/tag/3.24.0-4530" },
  zodlLog: { label: "Zodl 3.24.0 changelog", href: "https://github.com/zodl-inc/zodl-android/blob/3.24.0-4530/CHANGELOG.md" },
  zodlIos: { label: "Zodl on the App Store", href: "https://apps.apple.com/us/app/zodl-zcash-wallet/id1672392439" },
  zkool639: { label: "ZKool 6.39 release (forum, 10 Dec 2026)", href: "https://forum.zcashcommunity.com/t/zkool-the-successor-to-ywallet/51139/156" },
  zkool640: { label: "ZKool 6.40 release (forum, 16 Dec 2026)", href: "https://forum.zcashcommunity.com/t/zkool-the-successor-to-ywallet/51139/157" },
  cakeDocs: { label: "Cake Wallet docs: Ironwood migration", href: "https://docs.cakewallet.com/cryptos/zcash/ironwood-migration" },
  cakeNotes: { label: "Cake Wallet release notes (6.7.0, 15 Dec 2026)", href: "https://docs.cakewallet.com/release-notes" },
  zingo: { label: "Zingo PC 3.1.1 release notes", href: "https://github.com/zingolabs/zingo-pc/releases/tag/zingo-pc-3.1.1-210" },
  zingoMobile: { label: "Zingo mobile: NU8 changes (#2040)", href: "https://github.com/zingolabs/zingo-mobile/pull/2040" },
  wizard: { label: "Wizard changelog (Android build 34, 27 Dec 2026)", href: "https://gitlab.com/principle-zero-labs-group/wizard/-/blob/mac-v0.12.0/CHANGELOG.md" },
  wizardPools: { label: "Wizard README: sends use Ironwood and Orchard only", href: "https://gitlab.com/principle-zero-labs-group/wizard/-/blob/mac-v0.12.0/README.md" },
  ywallet: { label: "YWallet README (hhanh00/zwallet)", href: "https://github.com/hhanh00/zwallet" },
  keystone: { label: "librustzcash #3477: Sapling to Ironwood migration", href: "https://github.com/zcash/librustzcash/issues/3477" },
  vizor: { label: "Zcash NU8 is live (Vizor guide, 18 Dec 2026)", href: "https://vizor.cash/blog/zcash-nu8-post-quantum/" },
  vizor73: { label: "Vizor v0.0.73 release (24 Dec 2026)", href: "https://github.com/chainapsis/vizor-wallet/releases/tag/release/v0.0.73" },
  vizorDoc: { label: "Vizor docs: Sapling migration", href: "https://github.com/chainapsis/vizor-wallet/blob/release/v0.0.74/docs/sapling-migration.md" },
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
    slug: "zodl",
    name: "Zodl",
    status: "yes",
    verdict: "Yes, in one transfer",
    how: "Update to 3.24 on iPhone or Android. Once it has synced, Zodl offers to send your Sapling funds to Ironwood in a single transfer. The amount leaving Sapling is public, and Zodl says a more private way is coming. It's for software wallets, not hardware ones.",
    sources: [S.zodl324, S.zodlLog, S.zodlIos],
  },
  {
    slug: "vizor",
    name: "Vizor",
    status: "yes",
    verdict: "Yes, in one step",
    how: "From v0.0.73, a wallet that holds Sapling funds shows a banner on Home that moves them to Ironwood. Most wallets need one transaction; one with many notes needs a few. The amount leaving Sapling is public. Keystone and Ledger accounts can't do it.",
    sources: [S.vizor73, S.vizorDoc],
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
    slug: "zingo",
    name: "Zingo",
    status: "no",
    verdict: "Not yet",
    how: "Zingo PC's 3.1.1 release notes say Sapling-to-Ironwood migration is not supported, and 3.1.2 still only moves Orchard funds. Zingo on phones is the same as of 3.1.1.",
    evidence: "Zingo PC 3.1.2 was read in its source code.",
    sources: [S.zingo, S.zingoMobile],
  },
  {
    slug: "wizard",
    name: "Wizard",
    status: "no",
    verdict: "Shows it, can't move it",
    how: "Wizard shows money left in Sapling but can't pay from it: it sends from Ironwood and Orchard only. On Android you need build 34 or later to see it. To move the money, restore your 24 words in a wallet marked Yes here.",
    evidence: "Read in Wizard's changelog, README and app text on 1 January 2027, after its developer wrote to us. We haven't tested it ourselves.",
    sources: [S.wizard, S.wizardPools],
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
    evidence: "Read on 21 December 2026.",
    sources: [S.keystone],
  },
];

/** Wallets whose Sapling-to-Ironwood path we haven't confirmed from their own sources. Not a verdict. */
export const SAPLING_UNCONFIRMED = ["Edge", "Unstoppable", "Noir Wallet"] as const;

export const STATUS_META: Record<SaplingStatus, { label: string; tone: "ok" | "warn" | "bad" | "neutral" }> = {
  yes: { label: "Yes", tone: "ok" },
  auto: { label: "Automatic", tone: "ok" },
  later: { label: "Not yet", tone: "warn" },
  no: { label: "No", tone: "bad" },
  none: { label: "No Sapling", tone: "neutral" },
};

/**
 * The proposed Sapling pause (forum, 22 December 2026): a soft fork that would stop
 * every Sapling transaction from 12 January 2027 until quantum recovery goes live.
 * It is a proposal. Two advisory polls close on 5 January, and miners have to agree.
 * The page changes its wording by date, so it can't keep saying "polls are open" or
 * "still spendable" if nobody edits it. Once the outcome is known, replace the
 * wording here with it.
 */
export const SAPLING_PAUSE = {
  /** Both polls are over by 23:59 UTC on 5 January 2027. */
  pollsOverAt: Date.UTC(2027, 0, 6),
  /** The proposal names a day, not a block or an hour, so take the earliest moment. */
  proposedAt: Date.UTC(2027, 0, 12),
} as const;

/** polling: polls open. polled: polls closed, date ahead. due: the proposed date has come. */
export type PausePhase = "polling" | "polled" | "due";

export function saplingPausePhase(now: number = Date.now()): PausePhase {
  if (now >= SAPLING_PAUSE.proposedAt) return "due";
  if (now >= SAPLING_PAUSE.pollsOverAt) return "polled";
  return "polling";
}

export const PAUSE_COPY: Record<PausePhase, { hero: string; out: string; badge: string; decided: string }> = {
  polling: {
    hero: "Your Sapling ZEC can still be spent, but a proposal would pause that on January 12. It isn't decided yet. If you plan to move, do it before then. Here is which wallets can take it to Ironwood today, and what each way reveals.",
    out: "Still spendable",
    badge: "Proposed, not decided",
    decided: "No. ZEC holders and the Zcash Foundation's community panel are voting until January 5. Both polls are advisory, and miners have to agree too.",
  },
  polled: {
    hero: "Your Sapling ZEC can still be spent, but a proposal would pause that on January 12. If you plan to move, do it before then. Here is which wallets can take it to Ironwood today, and what each way reveals.",
    out: "Still spendable",
    badge: "Polls closed, check the result",
    decided: "The two advisory polls closed on January 5, and miners have to agree too. We haven't added the result here yet, so check the sources below.",
  },
  due: {
    hero: "A proposal set January 12 as the day to pause Sapling withdrawals. Check whether the pause is on before you try to send. If Sapling is still open, here is which wallets can take your ZEC to Ironwood, and what each way reveals.",
    out: "May be paused",
    badge: "Check if the pause is on",
    decided: "The proposed date has come. We haven't added the outcome here yet, so check the sources below before you try to send.",
  },
};

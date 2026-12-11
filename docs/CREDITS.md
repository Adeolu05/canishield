# Credits

People who helped Can I Shield? (formerly ZecProof). Every contribution here must be credited on the
board (next to the data it produced), in the README and in the Colosseum
submission. Do not remove an entry without asking the person.

## Community research

### orb (Discord: orb.ism)
- **What:** researched which wallets claim ZEC, shielded and Ironwood (NU6.3)
  support, with app versions and links to official sources. Posted in the
  Zcash Global community call chat on Oct 2, 2026; files saved in
  `docs/research/` (orb-zec-research-2026-10-02-v1.md and -v2.md; v2 has
  sources and is the one to import).
- **Used for:** the "Claimed: ... per community research (orb)" listings
  and the next wave of wallet tests (Zodl, Cake, Edge, Unstoppable).
- **Credit as (confirmed by orb, Oct 2):** name "orb", linking to X
  (preferred): https://x.com/ArtofOrb. A secondary link to
  https://zec-os.com is also fine.
- **Where it is credited (Oct 2):**
  - every research claim on a service page: "Community research by orb"
    (links to X) · zec-os.com, next to the official source link;
  - inline on the board: "Claimed: … · per community research (orb)";
  - the site footer credits line;
  - the README "Credits" section;
  - `/api/results.json`: each item in `research` carries `credit`, plus a
    top-level `researchCredit`.
- **Imported:** 38 claims from v2 (`npm run import:research -w @zecproof/db`),
  27 new services. Server-only tools (zecd, zcash-walletd, Zallet, zcashd)
  were not added to the board.

### Cryppit (X: @CryppitHQ)
- **What:** checked which wallets can pay a ZIP 320 TEX (`tex1`) address by
  reading each wallet's source code or release notes, with links pinned to a
  commit. First table 19 Nov 2026, refreshed 11 Dec 2026 (PR #4); saved as
  `docs/research/cryppit-tex-send-2026-12-11.md`, CC BY 4.0. Source checks,
  not real sends.
- **Used for:** the "Can your wallet pay a tex1 address?" section on the
  mainnet board, labelled "Source-checked by Cryppit, 11 Dec 2026". It is
  kept apart from tested results: no matrix cell, no readiness change, no
  Verified badge.
- **Credit as (requested in PR #4):** "Cryppit", linking to
  https://x.com/CryppitHQ.
- **Where it is credited (11 Dec):** that board section, the site footer
  credits line and the README "Credits" section.
- **Also:** Cryppit's NU8 readiness board
  (https://cryppit.github.io/nu8-readiness/) is linked from /nu8 as a
  "Before activation" reference. Checked 11 Dec 2026: branch ID 0x42E13092,
  no Mainnet date or height.

## Data sources

### ZecHub
- **What:** the ZecHub Wiki custodial exchanges list, imported as
  "Unverified listing · per ZecHub" (CC BY-SA 4.0).

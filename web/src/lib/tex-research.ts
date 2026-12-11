// Cryppit's TEX send table: which wallets can pay a ZIP 320 TEX (tex1) address.
// Generated from docs/research/cryppit-tex-send-2026-12-11.md; tex-research.test.ts
// fails if the two drift apart. Read from source code and release notes, not from
// real sends, so it never fills a matrix cell or moves readiness on the board.
import type { TexRow } from "./tex-research-parse";

export type { TexResult, TexRow } from "./tex-research-parse";

export const TEX_RESEARCH = {
  /** The label every row carries on the board. */
  label: "Source-checked by Cryppit, 11 Dec 2026",
  credit: { name: "Cryppit", url: "https://x.com/CryppitHQ" },
  file: "docs/research/cryppit-tex-send-2026-12-11.md",
  fileUrl: "https://github.com/Adeolu05/canishield/blob/main/docs/research/cryppit-tex-send-2026-12-11.md",
  checkedOn: "2026-12-11",
} as const;

export const TEX_ROWS: TexRow[] = [
  {
    name: "Zodl (formerly Zashi)",
    kind: "Self-custody wallet (iOS, Android)",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code",
    note: "Two-step send from shielded funds through the Zodl SDK. TEX sends are allowed only from Zodl's own accounts, not from Keystone or Ledger accounts (`isTexSendSupported`).",
    source: {
      label: "Code",
      url: "https://github.com/zodl-inc/zodl-ios/blob/1a5922ae65fef434c1a575e5b8c4eac542006ce9/secant/Sources/Features/SendForm/SendFormStore.swift#L160-L168"
    }
  },
  {
    name: "Zingo",
    kind: "Self-custody wallet (mobile, PC, CLI; zingolib)",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code",
    note: "A multi-step proposal is allowed only when it pays a TEX recipient. zingolib#3162 (TEX recipient shown as a t-address) was fixed on the `dev` branch on 10 Dec 2026 (zingolib#3326); whether a release includes the fix was not checked. Still open: zingolib#3120.",
    source: {
      label: "Code",
      url: "https://github.com/zingolabs/zingolib/blob/2cf4cb347703390f42bce1e4da31c64cefa0a395/crates/zingolib/src/wallet/send.rs#L29-L53"
    }
  },
  {
    name: "ZKOOL",
    kind: "Self-custody wallet (mobile, desktop)",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code",
    note: "`is_tex_address` detects TEX; a TEX send then spends only transparent funds (no ephemeral hop).",
    source: {
      label: "Code",
      url: "https://github.com/hhanh00/zkool2/blob/56cadefc801fa155e2434b246de5629d951b349e/rust/src/api/key.rs#L73-L83"
    }
  },
  {
    name: "Edge Wallet",
    kind: "Self-custody multi-coin wallet",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Release note",
    note: "\"Support sending to ZIP-320 TEX addresses\" in Edge's Zcash module.",
    source: {
      label: "Release note",
      url: "https://github.com/EdgeApp/zcash-native/blob/290d7943cd4d2e347fee19b01dfa2ddc40959a96/CHANGELOG.md#L142"
    }
  },
  {
    name: "Unstoppable Wallet",
    kind: "Self-custody multi-coin wallet (iOS, Android)",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code",
    note: "A TEX recipient is treated as transparent, with no memo. The send goes through the Zodl SDK proposal path. The two-step send is inherited from that SDK and was not checked end to end.",
    source: {
      label: "Code",
      url: "https://github.com/horizontalsystems/unstoppable-wallet-ios/blob/1da5adb4d72308b873bbefe5ee33aeb8e04745de/packages/WalletCore/Sources/WalletCore/Core/Adapters/Zcash/ZcashAdapter.swift#L511-L516"
    }
  },
  {
    name: "Zallet",
    kind: "Full-node wallet (CLI, zcashd replacement)",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code",
    note: "`z_sendmany` accepts a TEX recipient, subject to the privacy policy. The PCZT flow refuses TEX.",
    source: {
      label: "Code",
      url: "https://github.com/zcash/zallet/blob/7a6ac77f163caa76a58121769fb6ceadb208085d/zallet-core/src/components/json_rpc/payments.rs#L298-L302"
    }
  },
  {
    name: "Gem Wallet",
    kind: "Self-custody multi-coin wallet",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code + release",
    note: "Transparent-only wallet. A Bech32m `tex` address is paid as P2PKH. Excess padding has been rejected since 2.114.98 (gemwalletcom/wallet#1957). Whether the send screen accepts a typed `tex1` was not checked.",
    source: {
      label: "Code",
      url: "https://github.com/gemwalletcom/wallet/blob/e192874b53500bfc054fb6502782ae48fc18f760/core/crates/gem_bitcoin/src/signer/address/zcash.rs#L12-L21"
    }
  },
  {
    name: "Vultisig",
    kind: "MPC multi-coin wallet",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code",
    note: "Transparent-only wallet. It pays the `t1` form of the TEX address, which has the same hash and output script. This was added for THORChain's TEX inbound vault.",
    source: {
      label: "Code",
      url: "https://github.com/vultisig/vultisig-android/blob/29a4004b5c53b901a65fbc3e9ef3773673043706/data/src/main/kotlin/com/vultisig/wallet/data/chains/helpers/ZcashTexAddress.kt#L6-L14"
    }
  },
  {
    name: "OneKey",
    kind: "Multi-coin app + hardware",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code",
    note: "Decodes a mainnet TEX address to its P2PKH hash. A TEX payment spends only the public balance. The shipped app version and TEX signing on hardware accounts were not checked.",
    source: {
      label: "Code",
      url: "https://github.com/OneKeyHQ/app-monorepo/blob/cc2922705485ca6878f74983db7af2c1f7a7c470/packages/core/src/chains/zcash/sdkZcash/index.ts#L26-L41"
    }
  },
  {
    name: "KeepKey",
    kind: "Hardware wallet (firmware + KeepKey Vault)",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code",
    note: "The firmware recognises ZIP 320 step 1 (the account's own ephemeral address) and shows \"Send to TEX address?\". The host builds both steps.",
    source: {
      label: "Code",
      url: "https://github.com/keepkey/keepkey-firmware/blob/4f94a63b6632be48379c95465b3a9f4ae6e561bb/lib/firmware/fsm_msg_zcash.h#L1693-L1750"
    }
  },
  {
    name: "Coin Wallet",
    kind: "Self-custody multi-coin wallet",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code",
    note: "Transparent-only wallet. `decodeTex` checks Bech32m, the network HRP and a 20-byte payload.",
    source: {
      label: "Code",
      url: "https://github.com/CoinSpace/cs-bitcoin-wallet/blob/f25980b4446188d5e36d5030ac53bc5ccf5fd388/lib/zcash.js#L132-L136"
    }
  },
  {
    name: "Vizor",
    kind: "Self-custody wallet (desktop, mobile)",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code + docs",
    note: "Two-transaction TEX send, including from Ledger and from Keystone accounts with two device approvals each (Keystone since v0.0.52). TEX swap deposits from Keystone are refused.",
    source: {
      label: "Docs",
      url: "https://github.com/chainapsis/vizor-wallet/blob/c9a079eea560bdb92677aeb34646712f59a066ef/docs/ledger/connection-and-shielding.md#L85-L112"
    }
  },
  {
    name: "Zafu",
    kind: "Browser extension (+ Zigner cold signer)",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Release note",
    note: "\"Pay a transparent address (t1, t3) or a tex address from shielded funds\", on hot and Zigner wallets.",
    source: {
      label: "Release note",
      url: "https://github.com/rotkonetworks/zafu/blob/bea5c1d52616e0f99d3b6ebc9afa944a88744d76/CHANGELOG.md#L222-L226"
    }
  },
  {
    name: "Noir Wallet",
    kind: "Browser extension / desktop",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Release note",
    note: "\"Added TEX sends from transparent or shielded funds\", with tracking of the multiple transactions.",
    source: {
      label: "Release note",
      url: "https://github.com/NoirWallet/noir-wallet/blob/34d27d6d28316c9374e55df573c4dc07d4c3d1b4/CHANGELOG.md#L251"
    }
  },
  {
    name: "Zapp",
    kind: "Mobile wallet (Zodl fork)",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Release note",
    note: "\"Sending to ZIP 320 (TEX) addresses is now supported\".",
    source: {
      label: "Release note",
      url: "https://github.com/JustZappIt/zapp-android/blob/8a3c517a6e8c0791c8cafa4b49bd94136a0965ed/CHANGELOG.md#L763"
    }
  },
  {
    name: "ZChat",
    kind: "Android wallet + messenger (Zodl fork)",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code",
    note: "A TEX send monitor with automatic recovery runs at app start.",
    source: {
      label: "Code",
      url: "https://github.com/decentrathai/zchat-android/blob/479a084d38016b4a6f5bfb1ec3e437cd8b52eeca/app/src/main/java/co/electriccoin/zcash/app/ZcashApplication.kt#L104"
    }
  },
  {
    name: "Laurel",
    kind: "Mobile wallet",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Code + docs",
    note: "TEX uses a two-step proposal. TEX is refused in offline signing.",
    source: {
      label: "Docs",
      url: "https://github.com/laurel-cash/laurel/blob/614cf97d4f988d2a0ec963ddd29d49d568d446a0/docs/SECURITY-TODO.md#L447"
    }
  },
  {
    name: "SSP Wallet",
    kind: "Browser extension + phone co-signer",
    result: "pays",
    checked: "2026-12-11",
    evidence: "Release note",
    note: "v2.2.3 (19 Nov 2026): \"Send ZEC to TEX addresses ... are now accepted as recipients\"; SSP Key v2.2.4 shows the `tex1` address on the approval screen. Before v2.2.3 every `tex1` recipient was rejected (RunOnFlux/ssp-wallet#769, fixed in #770). The later v2.3.0 (24 Nov 2026) does not change TEX.",
    source: {
      label: "Release note",
      url: "https://github.com/RunOnFlux/ssp-wallet/releases/tag/v2.2.3"
    }
  },
  {
    name: "Keystone 3 Pro",
    kind: "Hardware wallet",
    result: "partly",
    checked: "2026-12-11",
    evidence: "Code",
    note: "The firmware's PCZT check still requires the recipient to be the exact `t1`/`t3` encoding (unchanged in release 4.0.2, 24 Nov 2026). Vizor works around it: it gives the device the `t1` form of the TEX address, so Keystone signs both steps of a TEX payment but shows the `t1` form, not the `tex1`. Zodl still blocks TEX sends from Keystone accounts. Open issue: KeystoneHQ/keystone3-firmware#2313; the maintainer says \"next feature release\".",
    source: {
      label: "Code",
      url: "https://github.com/KeystoneHQ/keystone3-firmware/blob/4237f81bccaf325daf3cb682d938aa76869ac14f/rust/apps/zcash/src/pczt/check.rs#L283-L306"
    }
  },
  {
    name: "Cake Wallet",
    kind: "Self-custody multi-coin wallet",
    result: "refuses",
    checked: "2026-12-11",
    evidence: "Code",
    note: "The mainnet Zcash address pattern allows only `t1`, `t3`, `zs` and `u1` addresses, with no `tex`, so a `tex1` address is rejected as invalid. A fix needs more than adding `tex` to the pattern: a TEX address must be paid from transparent funds or through the ZIP 320 two-step. Open issue: cake-tech/cake_wallet#3871 (see its 10 Dec comment).",
    source: {
      label: "Code",
      url: "https://github.com/cake-tech/cake_wallet/blob/aca188cc41874c86157f5bfa88364626188861b5/lib/core/address_validator.dart#L457-L458"
    }
  },
  {
    name: "Brave Wallet",
    kind: "Browser built-in wallet",
    result: "refuses",
    checked: "2026-12-11",
    evidence: "Code",
    note: "A transparent recipient must be a unified address with a transparent part, or Base58Check. A `tex1` address returns `kInvalidTransparentAddress`. Open issue: brave/brave-browser#61975.",
    source: {
      label: "Code",
      url: "https://github.com/brave/brave-core/blob/96b8cfdc418814b64d8be0904ff853b4ca4524dd/components/brave_wallet/common/zcash_utils.cc#L127-L153"
    }
  },
  {
    name: "Ledger Wallet (Ledger Live)",
    kind: "Hardware companion app",
    result: "refuses",
    checked: "2026-12-11",
    evidence: "Code",
    note: "Every address that starts with `t` (including `tex1`) is checked as Base58Check and fails. Open issue: LedgerHQ/ledger-live#25091. The Ledger Zcash device app can sign a TEX payment when Vizor is the host.",
    source: {
      label: "Code",
      url: "https://github.com/LedgerHQ/ledger-live/blob/8845be21ba17db883bcc8db7e745b4bbbea393e2/libs/coin-modules/coin-zcash/src/logic/validateAddress.ts#L14-L24"
    }
  },
  {
    name: "Trezor",
    kind: "Hardware wallet (firmware + Suite)",
    result: "refuses",
    checked: "2026-12-11",
    evidence: "Code",
    note: "Zcash has no Bech32 prefix in Trezor's coin definition, and Suite validates Zcash addresses as Base58 only. Open issues: trezor/trezor-firmware#4581 and trezor/trezor-suite#35232.",
    source: {
      label: "Code",
      url: "https://github.com/trezor/trezor-firmware/blob/4cce3b5915f5413ab654a99f4b309dba5431e12c/common/defs/bitcoin/zcash.json#L22"
    }
  },
  {
    name: "ShapeShift",
    kind: "Web multi-coin wallet",
    result: "refuses",
    checked: "2026-12-11",
    evidence: "Code",
    note: "Validates ZEC with its own `@shapeshiftoss/address-validation` package, which accepts only Base58Check `t1`/`t3` addresses for Zcash, so a `tex1` address is invalid. It no longer uses `multicoin-address-validator`, so christsim/multicoin-address-validator#20 would not change this. No ShapeShift issue for TEX found.",
    source: {
      label: "Code",
      url: "https://github.com/shapeshift/web/blob/3b18ea546c62d22b1baeff5c4c7ee9b4e157693e/packages/address-validation/src/utxo.ts#L44-L53"
    }
  },
  {
    name: "Zipher",
    kind: "Self-custody wallet (mobile, desktop, CLI)",
    result: "refuses",
    checked: "2026-12-11",
    evidence: "Code",
    note: "By design for now: the send engine refuses every payment that needs more than one transaction (\"Payments requiring multiple transactions, including TEX addresses, are not supported yet\"), and a TEX payment needs two. The memo issue atmospherelabs-dev/zipher-app#4 is still open.",
    source: {
      label: "Code",
      url: "https://github.com/atmospherelabs-dev/zipher-app/blob/0172a90e65c3f0e135e4495b09d6d3e3c07e6785/rust/crates/engine/src/send.rs#L128-L133"
    }
  },
  {
    name: "LeoDex",
    kind: "Multi-coin desktop/web (shielded signer)",
    result: "refuses",
    checked: "2026-12-11",
    evidence: "Docs",
    note: "By design: the shielded signer refuses TEX because a TEX payment needs a transparent-source transaction. The app's transparent send path was not checked.",
    source: {
      label: "Docs",
      url: "https://github.com/steemleo/leodex-shielded/blob/6289f78d120c82ca402a68365e1e25d992e274f1/docs/how-it-works.md#L91"
    }
  },
  {
    name: "zecd (zec.rocks)",
    kind: "Wallet daemon (RPC)",
    result: "refuses",
    checked: "2026-12-11",
    evidence: "Code",
    note: "By design: zecd sends one transaction per call, and a TEX payment needs two, so it returns `-8` \"TEX addresses are not supported as a recipient\".",
    source: {
      label: "Code",
      url: "https://github.com/zecrocks/zecd/blob/3a8a2ef813206c159e289116ed25ae2c641a698d/src/rpc/wallet_methods.rs#L2355-L2363"
    }
  },
  {
    name: "NozyWallet",
    kind: "Desktop / browser extension",
    result: "refuses",
    checked: "2026-12-11",
    evidence: "Docs",
    note: "By design: recipients must be unified addresses with an Orchard receiver.",
    source: {
      label: "Docs",
      url: "https://github.com/LEONINE-DAO/Nozy-wallet/blob/88798b53d267a77c8c2d438d26eb445bd4fa5b84/book/src/api/address-endpoints.md#L17"
    }
  },
  {
    name: "Argos",
    kind: "Recovery / sweep CLI",
    result: "refuses",
    checked: "2026-12-11",
    evidence: "Code",
    note: "By design: a sweep destination must be a unified address with an Orchard or Sapling receiver.",
    source: {
      label: "Code",
      url: "https://github.com/sovright/argos/blob/94cbf04f6c641c0a48e08bf7f2f361945dc84043/crates/zeck-core/src/address.rs#L28-L45"
    }
  }
];

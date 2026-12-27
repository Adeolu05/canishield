// Plain one-line meanings for the Zcash words the site uses, shown when a reader
// taps a dotted term. Written for someone who has never held ZEC.
export const GLOSSARY = {
  shielded: {
    term: "Shielded",
    meaning: "Private ZEC. On-chain, the sender, the receiver and the amount are encrypted, so only the people involved can see them.",
  },
  transparent: {
    term: "Transparent",
    meaning: "Public ZEC, like Bitcoin. Anyone can see the addresses and the amounts on-chain.",
  },
  ironwood: {
    term: "Ironwood",
    meaning: "Zcash's current shielded pool. A payment that lands in Ironwood arrived private.",
  },
  sapling: {
    term: "Sapling",
    meaning: "An older shielded pool. Since NU8 no new ZEC can enter it. A proposal would also pause moving ZEC out from January 12, 2027.",
  },
  nu8: {
    term: "NU8",
    meaning: "Network Upgrade 8, a Zcash protocol upgrade. It went live at block 3,685,000.",
  },
  txid: {
    term: "Transaction id (txid)",
    meaning: "The public receipt number of a payment. Paste it into a block explorer to look the payment up yourself.",
  },
  viewingKey: {
    term: "Viewing key",
    meaning: "A read-only key for one test address. It lets anyone see that the payment arrived. It can't spend anything.",
  },
  block: {
    term: "Block",
    meaning: "Payments are recorded in numbered batches called blocks. The block number shows when a payment reached the chain.",
  },
} as const;

export type GlossaryKey = keyof typeof GLOSSARY;

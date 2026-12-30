// The donation address and the costs shown on /support. The address belongs to
// a wallet used only for this: never a test key, whose viewing key is public.
export const SUPPORT = {
  /** Mainnet unified address with a shielded receiver only (support.test.ts checks it). */
  address: "u1vl6htryk4a0yxz620urthtng74euvatm0hn7eeuc84and2t8lvwpwempvcwf5envlq9mmsdlrr0k0ycl480a6e9lm6mt8lz8kcphec3n",
  /** What hosting cost for the month before `asOf`, in USD: the website plus the scanner and database. */
  monthlyCostUsd: 27.81,
  asOf: "2026-12-30",
  linkable: "https://am-i-linkable.vercel.app",
} as const;

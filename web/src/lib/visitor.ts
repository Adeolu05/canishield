import "server-only";
// A keyed hash that stands for one visitor, only to limit how many tests one
// visitor starts. The address itself is never stored, and the worker clears
// the hash after 24 hours (see the privacy page).
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { visitorNetwork } from "./test-limits";

// Vercel sets these at its edge and overwrites what the caller sends, so they
// can't be forged from outside. Locally there are none, and every request is
// one unknown visitor.
const ADDRESS_HEADERS = ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"] as const;

const secret = () => process.env.ZECPROOF_RATE_SECRET || process.env.ZECPROOF_DEPOSIT_SECRET || "";

let warned = false;

/** null when the request has no usable address or no secret is set: per-visitor limits are then off. */
export async function visitorHash(): Promise<string | null> {
  const key = secret();
  if (key.length < 32) {
    if (!warned) console.warn("visitor   no ZECPROOF_RATE_SECRET (32+ characters): per-visitor test limits are off");
    warned = true;
    return null;
  }
  const h = await headers();
  for (const name of ADDRESS_HEADERS) {
    const net = visitorNetwork(h.get(name));
    if (net) return createHmac("sha256", key).update(`visitor:${net}`).digest("hex");
  }
  return null;
}

// Metadata for a test receipt page. The wording lives in receipt-meta.ts.
import type { Metadata } from "next";
import type { NetworkId } from "./network";
import { getTest } from "./queries";
import { GENERIC_TEST_TITLE, receiptMeta } from "./receipt-meta";

/** Metadata for /test/[id]: the receipt's own facts once published, the generic title otherwise. */
export async function testMetadata(network: NetworkId, id: string): Promise<Metadata> {
  const generic: Metadata = { title: GENERIC_TEST_TITLE[network] };
  const row = await getTest(network, id).catch(() => null);
  if (!row) return generic;
  return receiptMeta(row.test, row.service, network) ?? generic;
}

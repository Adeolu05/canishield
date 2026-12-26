// Title and description for a test receipt, so a pasted link says what was
// proven instead of "Test status". Only a published result gets them: a test
// that is still running, held for review or rejected keeps the generic title,
// so a link preview can never carry a result the board doesn't show.
// Pure, so it can be unit tested.
import type { Service, Test } from "@zecproof/db";
import { ADDRESS_TYPE_LABEL, POOL_LABEL } from "./labels";
import { formatAmount, type NetworkId } from "./network";

type ReceiptTest = Pick<Test, "status" | "review" | "addressType" | "receivedPool" | "receivedTxid" | "receivedHeight" | "receivedAmountZat" | "ufvk">;

export const GENERIC_TEST_TITLE: Record<NetworkId, string> = { mainnet: "Test status", testnet: "Test status (testnet)" };

/**
 * True when the result counts on the board: verified on-chain, and either
 * never sent to review or approved. The same rule as `published` in ./queries,
 * so anything else (held, rejected, or a value we don't know) stays generic.
 */
export const isPublishedReceipt = (test: ReceiptTest): boolean =>
  test.status === "received" && !!test.receivedPool && !!test.receivedTxid && (test.review == null || test.review === "approved");

/** The receipt's title and description, or null when the result isn't published. Pure. */
export function receiptMeta(test: ReceiptTest, service: Pick<Service, "name">, network: NetworkId): { title: string; description: string } | null {
  if (!isPublishedReceipt(test) || !test.receivedPool) return null;
  const net = network === "testnet" ? " (testnet)" : "";
  const facts = [
    test.receivedHeight != null ? `Block ${test.receivedHeight.toLocaleString("en-US")}` : null,
    test.receivedAmountZat != null ? formatAmount(test.receivedAmountZat, network) : null,
  ].filter(Boolean);
  const recheck = test.ufvk ? "The txid and viewing key are public, so anyone can re-check it." : "The txid is public, so anyone can re-check it.";
  return {
    title: `${service.name}: landed in ${POOL_LABEL[test.receivedPool]}${net}`,
    description: `${ADDRESS_TYPE_LABEL[test.addressType]}, verified on-chain.${facts.length ? ` ${facts.join(", ")}.` : ""} ${recheck}`,
  };
}

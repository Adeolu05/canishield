import assert from "node:assert/strict";
import { test } from "node:test";
import { isPublishedReceipt, receiptMeta } from "./receipt-meta";

const verified = {
  status: "received",
  review: "approved",
  addressType: "ironwood_ua",
  receivedPool: "ironwood",
  receivedTxid: "f8d9ac1c74db12189066d01be75f4499d3d01bbf9e38c166f37afc83e00b5c3e",
  receivedHeight: 3711126,
  receivedAmountZat: 10000,
  ufvk: "uview1example",
} as const;
const service = { name: "Unstoppable Wallet" };

test("a published receipt names the service, the pool and the block", () => {
  const meta = receiptMeta(verified, service, "mainnet");
  assert.ok(meta);
  assert.equal(meta.title, "Unstoppable Wallet: landed in Ironwood");
  assert.match(meta.description, /^Shielded-only address, verified on-chain\. Block 3,711,126, 0\.0001 ZEC\./);
  assert.match(meta.description, /txid and viewing key are public/);
});

test("a result published without review (null) counts as published", () => {
  assert.equal(isPublishedReceipt({ ...verified, review: null }), true);
  assert.ok(receiptMeta({ ...verified, review: null }, service, "mainnet"));
});

test("held and rejected results keep the generic title", () => {
  assert.equal(receiptMeta({ ...verified, review: "held" }, service, "mainnet"), null);
  assert.equal(receiptMeta({ ...verified, review: "rejected" }, service, "mainnet"), null);
  // Same rule as the board: only empty or "approved" counts. An unknown value stays generic.
  assert.equal(receiptMeta({ ...verified, review: "something-new" }, service, "mainnet"), null);
});

test("a test that hasn't landed keeps the generic title", () => {
  for (const status of ["pending", "awaiting_payment", "confirming", "expired", "failed", "address_rejected"] as const) {
    assert.equal(receiptMeta({ ...verified, status, receivedPool: null, receivedTxid: null }, service, "mainnet"), null, status);
  }
  assert.equal(receiptMeta({ ...verified, status: "confirming" }, service, "mainnet"), null);
});

test("without a viewing key it only promises the txid", () => {
  const meta = receiptMeta({ ...verified, addressType: "transparent", receivedPool: "transparent", ufvk: null }, service, "mainnet");
  assert.ok(meta);
  assert.equal(meta.title, "Unstoppable Wallet: landed in Transparent");
  assert.match(meta.description, /The txid is public/);
  assert.doesNotMatch(meta.description, /viewing key/);
});

test("testnet receipts say so", () => {
  const meta = receiptMeta(verified, service, "testnet");
  assert.ok(meta);
  assert.match(meta.title, /\(testnet\)$/);
});

test("missing block or amount is left out, not shown as a blank", () => {
  const meta = receiptMeta({ ...verified, receivedHeight: null, receivedAmountZat: null }, service, "mainnet");
  assert.ok(meta);
  assert.equal(meta.description, "Shielded-only address, verified on-chain. The txid and viewing key are public, so anyone can re-check it.");
});

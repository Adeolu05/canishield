import { test } from "node:test";
import assert from "node:assert/strict";
import { bech32, bech32m, createBase58check } from "@scure/base";
import { sha256 } from "@noble/hashes/sha2.js";
import { DepositAddressError, canLandPublic, checkAmountZat, decodeDepositAddress, depositHmac, staysShielded } from "./deposit";
import { encodeUnifiedAddress, f4jumble } from "./ua";

const b58 = createBase58check(sha256);
const T1 = "t1KfKBK2P13DUPu7EhHWz5XcFAjx1zHXAQb"; // a real mainnet P2PKH address (public chain data)
const hash = b58.decode(T1).slice(2);
const err = (f: () => unknown) => {
  try {
    f();
  } catch (e) {
    assert.ok(e instanceof DepositAddressError, String(e));
    return e.message;
  }
  assert.fail("expected an error");
};

test("deposit: mainnet t1 and t3", () => {
  assert.deepEqual(decodeDepositAddress(T1, "mainnet"), { kind: "transparent_p2pkh", onChain: T1, label: "Transparent address (t-address)" });
  const t3 = b58.encode(new Uint8Array([0x1c, 0xbd, ...hash]));
  assert.ok(t3.startsWith("t3"));
  assert.equal(decodeDepositAddress(t3, "mainnet").kind, "transparent_p2sh");
  assert.equal(decodeDepositAddress(`  ${T1}\n`, "mainnet").onChain, T1, "trims whitespace");
});

test("deposit: TEX decodes to the P2PKH address with the same hash (ZIP 320 example)", () => {
  // The example pair from ZIP 320.
  const d = decodeDepositAddress("tex1s2rt77ggv6q989lr49rkgzmh5slsksa9khdgte", "mainnet");
  assert.equal(d.kind, "tex");
  assert.equal(d.onChain, "t1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC");
  // Round trip from our own t1.
  const tex = bech32m.encode("tex", bech32m.toWords(hash));
  assert.equal(decodeDepositAddress(tex, "mainnet").onChain, T1);
  // Testnet TEX on testnet, and refused on mainnet.
  const textest = bech32m.encode("textest", bech32m.toWords(hash));
  assert.equal(decodeDepositAddress(textest, "testnet").onChain?.startsWith("tm"), true);
  assert.match(err(() => decodeDepositAddress(textest, "mainnet"))!, /testnet address/);
});

test("deposit: unified addresses report their receivers; a shielded receiver hides the destination", () => {
  const orchard = { typecode: 3, data: new Uint8Array(43).fill(7) };
  const p2pkh = { typecode: 0, data: hash };
  const full = decodeDepositAddress(encodeUnifiedAddress("u", [orchard, p2pkh]), "mainnet");
  assert.equal(full.kind, "unified");
  assert.deepEqual(full.receivers, ["p2pkh", "orchard"]);
  assert.equal(full.onChain, null);
  assert.match(full.label, /stays shielded/);
  assert.match(err(() => decodeDepositAddress(encodeUnifiedAddress("utest", [orchard]), "mainnet"))!, /testnet address/);
});

const part = (typecode: number, bytes: number) => ({ typecode, data: typecode === 0 ? hash : new Uint8Array(bytes).fill(typecode + 7) });
const ORCHARD = part(3, 43);
const SAPLING = part(2, 43);
const PKH = part(0, 20);
const PQ = part(4, 33);
const main = (hrp: string, ...parts: { typecode: number; data: Uint8Array }[]) => decodeDepositAddress(encodeUnifiedAddress(hrp, parts), "mainnet");

test("deposit: only an Orchard receiver keeps a payment from Ironwood shielded (ZIP 219, ZIP 316)", () => {
  const old = main("u", SAPLING, PKH);
  assert.deepEqual(old.receivers, ["p2pkh", "sapling"]);
  assert.doesNotMatch(old.label, /stays shielded/);
  assert.match(old.label, /can go to its transparent part, in public/);
  assert.match(main("u", SAPLING).label, /most wallets can't/);
  assert.match(main("u", SAPLING, ORCHARD, PKH).label, /stays shielded/);
  assert.equal(staysShielded(["p2pkh", "sapling"]), false);
  assert.equal(staysShielded(["p2pkh", "orchard"]), true);
  assert.equal(staysShielded([]), false);
  assert.equal(canLandPublic(["p2pkh", "sapling"]), true);
  assert.equal(canLandPublic(["p2pkh", "orchard"]), false);
  assert.equal(canLandPublic(["sapling"]), false);
  assert.equal(canLandPublic([]), false, "a plain zs1 address has no transparent part");
});

// From zcash/zcash-test-vectors (MIT), unified_address.json and unified_address_r2.json, so these
// addresses were not made by our own encoder.
test("deposit: official ZIP 316 test vectors", () => {
  const u = decodeDepositAddress(
    "u1l8xunezsvhq8fgzfl7404m450nwnd76zshscn6nfys7vyz2ywyh4cc5daaq0c7q2su5lqfh23sp7fkf3kt27ve5948mzpfdvckzaect2jtte308mkwlycj2u0eac077wu70vqcetkxf",
    "mainnet",
  );
  assert.deepEqual(u.receivers, ["p2pkh", "sapling"]);
  assert.match(u.label, /in public/);
  const zu = decodeDepositAddress(
    "zu1wpmyzjrdtsw2n0kgku0pr6raf7jhwe70e45ucfcruk9qrxv59fxegvrlwmqs8uydq57re5rm79eth5hu5hzcqetl39nphtyp74qu5prrpwy8kzqlxagwz24f2c3z0939mwt3cngyfrx5nyk270q4eaj5jqdqepadhq4n6kmf0cdca58t",
    "mainnet",
  );
  assert.deepEqual(zu.receivers, ["sapling", "orchard"]);
  assert.match(zu.label, /stays shielded/);
  const tu = decodeDepositAddress(
    "tu1w8fash7kna8sgu2swcy62xzr5p858dpn05rnp36x3k7nhkv8mgfxgjpq3dtd5xmrp4qk4aefvp37tveqky07expkckttqy7qf2nre60zp0c02392y6hclxtku20spnlz5n5zkk44p83",
    "mainnet",
  );
  assert.deepEqual(tu.receivers, ["p2pkh", "orchard"]);
  assert.match(tu.label, /stays shielded/);
});

test("deposit: the newer unified addresses, zu1 and tu1", () => {
  const zu = main("zu", ORCHARD);
  assert.equal(zu.kind, "unified");
  assert.match(zu.label, /Orchard receiver: a shielded deposit stays shielded/);
  assert.match(main("tu", ORCHARD, PKH).label, /stays shielded/);
  const pq = main("tu", ORCHARD, PQ);
  assert.deepEqual(pq.receivers, ["orchard", "pq"]);
  assert.match(pq.label, /post-quantum transparent/);
  const open = main("tu", PKH);
  assert.equal(open.onChain, T1);
  assert.match(open.label, /public/);
  assert.match(main("tu", PQ).label, /public/);
  assert.match(err(() => main("zutest", ORCHARD))!, /testnet address/);
  assert.match(err(() => main("tutest", ORCHARD))!, /testnet address/);
  assert.equal(decodeDepositAddress(encodeUnifiedAddress("tutest", [ORCHARD]), "testnet").kind, "unified");
  const s = encodeUnifiedAddress("zu", [ORCHARD]);
  assert.match(err(() => decodeDepositAddress(`${s.slice(0, -1)}${s.endsWith("q") ? "p" : "q"}`, "mainnet"))!, /typo/);
});

test("deposit: unified addresses a wallet must refuse are refused", () => {
  assert.match(err(() => main("zu", ORCHARD, PKH))!, /malformed/, "zu is shielded only");
  assert.match(err(() => main("tu", PQ, PKH))!, /malformed/, "post-quantum only pairs with Orchard");
  assert.match(err(() => main("tu", PQ, SAPLING))!, /malformed/);
  assert.match(err(() => main("u", ORCHARD, PQ))!, /malformed/, "post-quantum needs tu");
  assert.match(err(() => main("u", ORCHARD, { typecode: 0, data: hash.slice(0, 19) }))!, /malformed/, "wrong length");
  assert.match(err(() => main("zu", ORCHARD, { typecode: 0xe5, data: new Uint8Array(4) }))!, /newer feature/);
  assert.match(err(() => main("u", ORCHARD, { typecode: 0xe1, data: new Uint8Array(8).fill(255) }))!, /malformed/, "u1 has no expiry items");
  assert.equal(main("zu", ORCHARD, { typecode: 0xe0, data: new Uint8Array(4).fill(1) }).kind, "unified", "an expiry height is left to the wallet");
  assert.match(err(() => main("zu", ORCHARD, { typecode: 0xe0, data: new Uint8Array(3) }))!, /malformed/);
  assert.match(err(() => main("tu", PKH, { typecode: 1, data: hash }, ORCHARD))!, /malformed/, "never both transparent kinds");
  // Out of order or repeated items: our encoder sorts, so build these by hand.
  const raw = (hrp: string, items: { typecode: number; data: Uint8Array }[]) => {
    const pad = new Uint8Array(16);
    pad.set(new TextEncoder().encode(hrp));
    const body = items.flatMap((r) => [r.typecode, r.data.length, ...r.data]);
    return bech32m.encode(hrp, bech32m.toWords(f4jumble(new Uint8Array([...body, ...pad]))), false);
  };
  assert.equal(decodeDepositAddress(raw("zu", [SAPLING, ORCHARD]), "mainnet").kind, "unified");
  assert.match(err(() => decodeDepositAddress(raw("zu", [ORCHARD, SAPLING]), "mainnet"))!, /malformed/, "out of order");
  assert.match(err(() => decodeDepositAddress(raw("zu", [ORCHARD, ORCHARD]), "mainnet"))!, /malformed/, "repeated");
  const until = (seconds: number) => {
    const data = new Uint8Array(8);
    new DataView(data.buffer).setBigUint64(0, BigInt(seconds), true);
    return encodeUnifiedAddress("zu", [ORCHARD, { typecode: 0xe1, data }]);
  };
  const now = new Date("2027-01-01T00:00:00Z");
  const at = now.getTime() / 1000;
  assert.match(err(() => decodeDepositAddress(until(at - 1), "mainnet", now))!, /expired/);
  assert.deepEqual(decodeDepositAddress(until(at + 1), "mainnet", now).receivers, ["orchard"], "the expiry is not listed as a receiver");
});

test("deposit: Sapling, wrong network, typos and junk", () => {
  const zs = bech32.encode("zs", bech32.toWords(new Uint8Array(43).fill(1)), 120);
  assert.equal(decodeDepositAddress(zs, "mainnet").kind, "sapling");
  assert.equal(decodeDepositAddress(zs, "mainnet").onChain, null);
  assert.match(decodeDepositAddress(zs, "mainnet").label, /funds outside Sapling can't pay it/);
  const tm = b58.encode(new Uint8Array([0x1d, 0x25, ...hash]));
  assert.match(err(() => decodeDepositAddress(tm, "mainnet"))!, /testnet address/);
  assert.match(err(() => decodeDepositAddress(T1, "testnet"))!, /mainnet address/);
  assert.match(err(() => decodeDepositAddress(T1.slice(0, -1) + (T1.endsWith("b") ? "c" : "b"), "mainnet"))!, /checksum/);
  assert.match(err(() => decodeDepositAddress("", "mainnet"))!, /Paste/);
  assert.match(err(() => decodeDepositAddress("tex1S2rt77ggv6q989lr49rkgzmh5slsksa9khdgte", "mainnet"))!, /mixes upper and lower case/);
  assert.equal(decodeDepositAddress("TEX1S2RT77GGV6Q989LR49RKGZMH5SLSKSA9KHDGTE", "mainnet").kind, "tex", "all upper case is valid bech32");
  assert.match(err(() => decodeDepositAddress("0xabc", "mainnet"))!, /doesn't look like a Zcash address/);
});

test("deposit: HMAC is keyed and stable; check amounts add 1 to 9,999 zatoshis", () => {
  const secret = "s".repeat(32);
  assert.equal(depositHmac(secret, T1), depositHmac(secret, T1));
  assert.notEqual(depositHmac(secret, T1), depositHmac("t".repeat(32), T1));
  assert.match(depositHmac(secret, T1), /^[0-9a-f]{64}$/);
  assert.throws(() => depositHmac("short", T1));
  assert.equal(checkAmountZat(1_000_000, () => 0), 1_000_001);
  assert.equal(checkAmountZat(1_000_000, () => 0.99999999), 1_009_999);
  const r = checkAmountZat(1_000_000);
  assert.ok(r > 1_000_000 && r <= 1_009_999);
  assert.throws(() => checkAmountZat(0));
});

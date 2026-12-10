import { test } from "node:test";
import assert from "node:assert/strict";
import { pendingUpgrade } from "./endpoints";

test("pendingUpgrade: reads GetLightdInfo's scheduled upgrade", () => {
  assert.deepEqual(pendingUpgrade({ upgradeName: "NU8", upgradeHeight: "3661000" }), { name: "NU8", height: 3_661_000 });
  assert.deepEqual(pendingUpgrade({ upgradeName: " NU8 ", upgradeHeight: 3_661_000 }), { name: "NU8", height: 3_661_000 });
});

test("pendingUpgrade: nothing scheduled, or anything malformed, is null", () => {
  assert.equal(pendingUpgrade({}), null);
  assert.equal(pendingUpgrade({ upgradeName: "", upgradeHeight: "0" }), null);
  assert.equal(pendingUpgrade({ upgradeName: "NU8", upgradeHeight: "0" }), null);
  assert.equal(pendingUpgrade({ upgradeName: "NU8", upgradeHeight: "abc" }), null);
  assert.equal(pendingUpgrade({ upgradeName: "NU8", upgradeHeight: "99999999999999999999" }), null);
  assert.equal(pendingUpgrade({ upgradeName: "NU8", upgradeHeight: "2147483648" }), null);
  assert.deepEqual(pendingUpgrade({ upgradeName: "NU8", upgradeHeight: "2147483647" }), { name: "NU8", height: 2_147_483_647 });
});

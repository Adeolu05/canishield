import assert from "node:assert/strict";
import { test } from "node:test";
import { eq } from "drizzle-orm";
import { REQUESTED, addService } from "./add-service";
import { createDb, services } from "./index";

test("requested services: unique slugs and https sites", () => {
  assert.equal(new Set(REQUESTED.map((s) => s.slug)).size, REQUESTED.length);
  for (const s of REQUESTED) {
    assert.match(s.slug, /^[a-z0-9-]+$/);
    assert.equal(new URL(s.websiteUrl).protocol, "https:");
  }
});

// Runs only against a migrated, throwaway database (it inserts and deletes a row).
const url = process.env.TEST_DATABASE_URL;
test("addService: adds once, then changes nothing", { skip: !url && "set TEST_DATABASE_URL to run" }, async () => {
  const db = createDb(url);
  const slug = REQUESTED[0].slug;
  try {
    await db.delete(services).where(eq(services.slug, slug));
    assert.equal(await addService(db, slug), true);
    await db.update(services).set({ notes: "edited by hand" }).where(eq(services.slug, slug));
    assert.equal(await addService(db, slug), false);
    const rows = await db.select().from(services).where(eq(services.slug, slug));
    assert.equal(rows.length, 1);
    assert.equal(rows[0].notes, "edited by hand");
    assert.deepEqual(rows[0].networks, ["mainnet"]);
    await assert.rejects(addService(db, "not-a-service"), /Unknown service/);
  } finally {
    await db.delete(services).where(eq(services.slug, slug));
    await db.$client.end();
  }
});

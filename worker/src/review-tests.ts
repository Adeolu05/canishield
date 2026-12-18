// Review new mainnet results before they count on the board (see review.ts).
//
//   npm run tests:review -w worker                      list results waiting for review
//   npm run tests:review -w worker -- approve <id>      publish one
//   npm run tests:review -w worker -- reject <id> "why" never count it (the reason stays private)
//
// Reads DATABASE_URL from the environment (or ../.env), like pool:import.
// Before approving, open the test page and check the payment makes sense for
// that service: the amount, the time, and, if you can, that you or a tester
// you trust really withdrew from that service.
import { and, asc, eq } from "drizzle-orm";
import { createDb, services, tests } from "@zecproof/db";

const SITE = "https://canishield.app";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const [action, id, ...rest] = process.argv.slice(2);
const note = rest.join(" ").trim() || null;

const usage = () => {
  console.error('Usage: npm run tests:review -w worker [-- approve <id> | -- reject <id> "reason"]');
  process.exit(1);
};
if (action && !["approve", "reject"].includes(action)) usage();
if (action && (!id || !UUID.test(id))) usage();
if (action === "reject" && !note) {
  console.error("Say why it is rejected (kept private): npm run tests:review -w worker -- reject <id> \"reason\"");
  process.exit(1);
}

const db = createDb();
try {
  if (!action) {
    const held = await db
      .select({ test: tests, service: services.name })
      .from(tests)
      .innerJoin(services, eq(services.id, tests.serviceId))
      .where(and(eq(tests.status, "received"), eq(tests.review, "held")))
      .orderBy(asc(tests.receivedAt));
    if (held.length === 0) console.log("Nothing waits for review.");
    for (const { test: t, service } of held) {
      const zec = t.receivedAmountZat != null ? `${(t.receivedAmountZat / 1e8).toFixed(8).replace(/0+$/, "").replace(/\.$/, "")} ZEC` : "amount unknown";
      console.log(
        [
          `${t.id}`,
          `  ${service} · ${t.addressType} → ${t.receivedPool}${t.latePayment ? " (arrived late)" : ""}`,
          `  ${zec} · block ${t.receivedHeight} · started ${t.createdAt.toISOString().slice(0, 16)}Z · verified ${t.receivedAt?.toISOString().slice(0, 16)}Z`,
          `  ${SITE}${t.network === "testnet" ? "/testnet" : ""}/test/${t.id}`,
        ].join("\n"),
      );
    }
  } else {
    const [row] = await db
      .update(tests)
      .set({ review: action === "approve" ? "approved" : "rejected", reviewedAt: new Date(), reviewNote: note })
      .where(and(eq(tests.id, id), eq(tests.status, "received"), eq(tests.review, "held")))
      .returning({ id: tests.id });
    if (!row) {
      console.error("No held result with that id (already reviewed, not verified yet, or a typo).");
      process.exitCode = 1;
    } else {
      console.log(action === "approve" ? `Published ${id}. The board shows it within a few minutes.` : `Rejected ${id}. It will never count.`);
    }
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await db.$client.end();
}

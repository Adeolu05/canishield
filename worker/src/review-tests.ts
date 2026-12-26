// Review new mainnet results before they count on the board (see review.ts).
//
//   npm run tests:review -w worker                      list results waiting for review
//   npm run tests:review -w worker -- approve <id>      publish one
//   npm run tests:review -w worker -- reject <id> "why" never count it (the reason stays private)
//   npm run tests:review -w worker -- version <id> "0.53.4, Android"   set the app version shown on a receipt
//   npm run tests:review -w worker -- version <id> clear                remove it
//
// Reads DATABASE_URL from the environment (or ../.env), like pool:import.
// Before approving, open the test page and check the payment makes sense for
// that service: the amount, the time, and, if you can, that you or a tester
// you trust really withdrew from that service.
import { and, asc, eq } from "drizzle-orm";
import { checkAppVersion, createDb, services, tests } from "@zecproof/db";

const SITE = "https://canishield.app";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const [action, id, ...rest] = process.argv.slice(2);
const note = rest.join(" ").trim() || null;

const usage = () => {
  console.error('Usage: npm run tests:review -w worker [-- approve <id> | -- reject <id> "reason" | -- version <id> "0.53.4, Android" | -- version <id> clear]');
  process.exit(1);
};
if (action && !["approve", "reject", "version"].includes(action)) usage();
if (action && (!id || !UUID.test(id))) usage();
// The app version is shown publicly as "reported by the tester": set it only to
// what the tester really used. It goes through the same rule as the web form.
const version = action === "version" ? checkAppVersion(note === "clear" ? "" : note) : null;
if (action === "version" && !note) usage();
if (version && !version.ok) {
  console.error(version.error);
  process.exit(1);
}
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
          t.appVersion ? `  app version, typed by the tester: ${t.appVersion}` : null,
          `  ${SITE}${t.network === "testnet" ? "/testnet" : ""}/test/${t.id}`,
        ]
          .filter(Boolean)
          .join("\n"),
      );
    }
  } else if (version?.ok) {
    const [row] = await db.update(tests).set({ appVersion: version.value }).where(eq(tests.id, id)).returning({ id: tests.id, appVersion: tests.appVersion });
    if (!row) {
      console.error("No test with that id.");
      process.exitCode = 1;
    } else {
      console.log(row.appVersion ? `App version of ${id} is now "${row.appVersion}".` : `App version of ${id} removed.`);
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

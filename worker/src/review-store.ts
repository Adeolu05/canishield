// The database side of the review rule in review.ts.
import { and, desc, eq, isNull, ne, or } from "drizzle-orm";
import { tests, workerHeartbeats, type Db, type Test } from "@zecproof/db";
import { publishesWithoutReview } from "./review";

/**
 * Whether a verified mainnet result only repeats what the board already shows
 * for its service and address type (see review.ts). Otherwise it is held.
 */
export async function repeatsTheBoard(db: Db, network: string, test: Test): Promise<boolean> {
  const [latest] = await db
    .select({ pool: tests.receivedPool, height: tests.receivedHeight })
    .from(tests)
    .where(
      and(
        eq(tests.network, network),
        eq(tests.serviceId, test.serviceId),
        eq(tests.addressType, test.addressType),
        eq(tests.status, "received"),
        or(isNull(tests.review), eq(tests.review, "approved")),
        ne(tests.id, test.id),
      ),
    )
    .orderBy(desc(tests.receivedHeight))
    .limit(1);
  const [hb] = await db
    .select({ upgradeHeight: workerHeartbeats.upgradeHeight })
    .from(workerHeartbeats)
    .where(eq(workerHeartbeats.network, network));
  return publishesWithoutReview(
    { pool: test.receivedPool!, height: test.receivedHeight! },
    latest?.pool != null && latest.height != null ? { pool: latest.pool, height: latest.height } : null,
    hb?.upgradeHeight ?? null,
  );
}

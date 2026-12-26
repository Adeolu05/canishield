"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { and, arrayContains, count, desc, eq, gt, inArray, isNull, sql, type SQL } from "drizzle-orm";
import { keyPool, reports, services, tests, addressType, parseAppVersion, type AddressType } from "@zecproof/db";
import { isNetworkId } from "@zecproof/zcash/networks";
import { getDb } from "@/lib/db";
import { basePath, canCreateTests } from "@/lib/network";
import { EVIDENCE_MAX_BYTES, canLogFormChecks, checkEvidence, parseFormCheck } from "@/lib/form-check";
import { saveFormCheck } from "@/lib/form-check-store";
import { parseRequestedAt } from "@/lib/timing";
import { isTester, newTesterToken, setTesterCookie } from "@/lib/tester-token";
import { OPEN_TESTS_COOKIE, STILL_OPEN, openTestKey, parseOpenTests, rememberOpenTest } from "@/lib/open-tests-core";
import { BUSY_FRESH, BUSY_PARAM, TEST_LIMITS, startVerdict } from "@/lib/test-limits";
import { cooldownFor } from "@/lib/retest-store";
import { visitorHash } from "@/lib/visitor";

const isAddressType = (v: unknown): v is AddressType =>
  typeof v === "string" && (addressType.enumValues as readonly string[]).includes(v);

const optionalText = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : null);

const optionalUrl = (v: FormDataEntryValue | null) => {
  const s = optionalText(v);
  if (!s) return null;
  try {
    const url = new URL(s);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
};

/** Creates a pending test; the worker for that network assigns its address. */
export async function createTest(formData: FormData) {
  const network = formData.get("network");
  const serviceId = formData.get("serviceId");
  const type = formData.get("addressType");
  if (!isNetworkId(network)) throw new Error("Unknown network.");
  if (!canCreateTests(network)) throw new Error("Mainnet tests are not enabled.");
  if (typeof serviceId !== "string" || !isAddressType(type)) throw new Error("Pick a service and an address type.");
  // Optional and typed by the tester. Anything that breaks the rule is dropped
  // instead of failing the test: the browser already checks it in the form.
  const appVersion = parseAppVersion(formData.get("appVersion"));

  const db = getDb();
  const [service] = await db
    .select({ id: services.id })
    .from(services)
    .where(and(eq(services.id, serviceId), arrayContains(services.networks, [network])));
  if (!service) throw new Error(`That service is not listed on ${network}.`);

  // Clicking again (or going back and resubmitting) reopens this browser's own
  // test for the same service and address type instead of using up another key.
  const jar = await cookies();
  const open = parseOpenTests(jar.get(OPEN_TESTS_COOKIE)?.value);
  const openKey = openTestKey(network, serviceId, type);
  const existingId = open[openKey];
  if (existingId) {
    const [existing] = await db.select({ id: tests.id, status: tests.status }).from(tests).where(eq(tests.id, existingId));
    if (existing && (STILL_OPEN as readonly string[]).includes(existing.status)) {
      redirect(`${basePath(network)}/test/${existing.id}`);
    }
  }

  // Every check and the insert run under one lock per network, so a double
  // click, several tabs or many browsers at once can't all pass the checks
  // before any of them is counted (that let 8 browsers queue 7 tests for 3 keys).
  const visitor = await visitorHash();
  const { token, hash } = newTesterToken();
  const started = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`create-test:${network}`}))`);

    // The same visitor asking again within minutes (a second tab, a private
    // window) gets the test they just started instead of using up another key.
    if (visitor) {
      const [recent] = await tx
        .select({ id: tests.id })
        .from(tests)
        .where(
          and(
            eq(tests.network, network),
            eq(tests.creatorHash, visitor),
            eq(tests.serviceId, serviceId),
            eq(tests.addressType, type),
            inArray(tests.status, ["pending", "awaiting_payment"]),
            gt(tests.createdAt, sql`now() - interval '10 minutes'`),
          ),
        )
        .orderBy(desc(tests.createdAt))
        .limit(1);
      if (recent) return { kind: "reuse", id: recent.id } as const;
    }

    // The same service and address type isn't retested while its result is
    // fresh (30 days, or until a network upgrade activates): it would only use up a key.
    const fresh = await cooldownFor(tx, network, serviceId, type);
    if (fresh) return { kind: "fresh" } as const;

    const since = (interval: "1 hour" | "24 hours") => gt(tests.createdAt, sql`now() - ${interval}::interval`);
    const n = async (where: SQL | undefined) =>
      (
        await tx
          .select({ n: count() })
          .from(tests)
          .where(and(eq(tests.network, network), where))
      )[0].n;
    // Mainnet keys come from a fixed, offline-made pool: never queue more tests than keys left.
    const pool =
      network === "mainnet"
        ? {
            waiting: await n(eq(tests.status, "pending")),
            available: (
              await tx
                .select({ n: count() })
                .from(keyPool)
                .where(and(eq(keyPool.network, network), eq(keyPool.status, "available")))
            )[0].n,
          }
        : { waiting: 0, available: Number.POSITIVE_INFINITY };
    const verdict = startVerdict(TEST_LIMITS[network], {
      ...pool,
      allLastHour: await n(since("1 hour")),
      visitorLastHour: visitor ? await n(and(eq(tests.creatorHash, visitor), since("1 hour"))) : null,
      visitorLastDay: visitor ? await n(and(eq(tests.creatorHash, visitor), since("24 hours"))) : null,
    });
    if (verdict !== "ok") return { kind: "refused", verdict } as const;

    const [row] = await tx
      .insert(tests)
      .values({ network, serviceId, addressType: type, testerTokenHash: hash, creatorHash: visitor, appVersion })
      .returning({ id: tests.id });
    return { kind: "created", id: row.id } as const;
  });

  // redirect() throws, so it stays outside the transaction.
  if (started.kind === "reuse") redirect(`${basePath(network)}/test/${started.id}`);
  if (started.kind === "fresh") {
    redirect(`${basePath(network)}/test?busy=${BUSY_FRESH}&service=${encodeURIComponent(serviceId)}&type=${type}`);
  }
  if (started.kind === "refused") {
    console.warn(`limits    ${network} test refused: ${started.verdict}`);
    redirect(`${basePath(network)}/test?busy=${BUSY_PARAM[started.verdict]}&service=${encodeURIComponent(serviceId)}`);
  }
  const test = { id: started.id };
  await setTesterCookie(test.id, token, `${basePath(network)}/test/${test.id}`);
  jar.set(OPEN_TESTS_COOKIE, JSON.stringify(rememberOpenTest(open, openKey, test.id)), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 3 * 24 * 3600, // a test stays open 48 h at most
  });
  redirect(`${basePath(network)}/test/${test.id}`);
}

export type FormCheckState = { errors: string[] } | null;

/**
 * Files a withdrawal form check: a reference address was pasted into the
 * service's withdrawal form and NOT submitted. No key is assigned and no funds
 * move. Stored as a community report (unreviewed) with its screenshot.
 */
export async function logFormCheck(_prev: FormCheckState, formData: FormData): Promise<FormCheckState> {
  if (!canLogFormChecks()) return { errors: ["Form checks are not enabled on this deployment."] };
  const parsed = parseFormCheck((name) => formData.get(name));
  const file = formData.get("evidence");
  const errors = parsed.ok ? [] : [...parsed.errors];
  let evidence: ReturnType<typeof checkEvidence> | null = null;
  if (!(file instanceof File) || file.size === 0) errors.push("Attach the screenshot of the form.");
  else if (file.size > EVIDENCE_MAX_BYTES) errors.push("The screenshot is over 4 MB.");
  else {
    evidence = checkEvidence(new Uint8Array(await file.arrayBuffer()));
    if (!evidence.ok) errors.push(evidence.error);
  }
  if (!parsed.ok || errors.length || !evidence?.ok) return { errors };
  const saved = await saveFormCheck(getDb(), parsed.value, evidence);
  if (!saved.ok) return { errors: [saved.error] };
  redirect(`/services/${saved.slug}#report-${saved.id}`);
}

/**
 * Tester says the service's form refused the address. That cannot be proven
 * on-chain, so it closes the test and files a community report for review.
 */
export async function markAddressRejected(testId: string, formData: FormData) {
  const note = optionalText(formData.get("note"))?.slice(0, 300) ?? null;
  const evidenceUrl = optionalUrl(formData.get("evidenceUrl"));
  if (evidenceUrl && evidenceUrl.length > 500) return;
  const db = getDb();
  // Only the browser that started the test may close it: anyone else with the
  // link could otherwise end someone's live test and file a report in its name.
  const [owner] = await db.select({ hash: tests.testerTokenHash }).from(tests).where(eq(tests.id, testId));
  if (!owner || !(await isTester(testId, owner.hash))) return;
  await db.transaction(async (tx) => {
    const [test] = await tx
      .update(tests)
      .set({ status: "address_rejected", testerNote: note })
      .where(and(eq(tests.id, testId), eq(tests.status, "awaiting_payment")))
      .returning();
    if (!test) return; // already seen, received, expired or rejected
    await tx.insert(reports).values({
      network: test.network,
      serviceId: test.serviceId,
      tier: "community",
      testId: test.id,
      addressType: test.addressType,
      outcome: "address_rejected",
      evidenceUrl,
      note,
    });
  });
  refresh();
}

export type RequestedAtState = { error: string } | null;

/**
 * The tester says when they clicked "withdraw". Tester-reported, so it is only
 * ever shown as such; the block time comes from the chain. Settable once, only
 * from the browser that created the test (cookie token), while the test is open
 * or after it is verified.
 */
export async function setRequestedAt(testId: string, _prev: RequestedAtState, formData: FormData): Promise<RequestedAtState> {
  const db = getDb();
  const [test] = await db.select().from(tests).where(eq(tests.id, testId));
  if (!test) return { error: "Test not found." };
  if (!(await isTester(test.id, test.testerTokenHash)))
    return { error: "Only the browser that started this test can add its request time." };
  if (!["awaiting_payment", "confirming", "received"].includes(test.status)) return { error: "This test is closed." };
  if (test.requestedAt) return { error: "The request time is already recorded." };
  const parsed = parseRequestedAt(optionalText(formData.get("requestedAtLocal")), optionalText(formData.get("tzOffset")), test);
  if (!parsed.ok) return { error: parsed.error };
  const evidenceUrl = optionalUrl(formData.get("requestedEvidenceUrl"));
  if (evidenceUrl && evidenceUrl.length > 500) return { error: "That screenshot link is too long (500 characters at most)." };
  await db
    .update(tests)
    .set({ requestedAt: parsed.value, requestedEvidenceUrl: evidenceUrl })
    .where(and(eq(tests.id, testId), isNull(tests.requestedAt)));
  refresh();
  return null;
}

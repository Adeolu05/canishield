import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Hourglass, ShieldAlert, TriangleAlert } from "lucide-react";
import { markAddressRejected } from "@/app/actions";
import { AutoRefresh } from "@/components/auto-refresh";
import { OutcomeBadge } from "@/components/badges";
import { PreparingAddress } from "@/components/preparing-address";
import { CopyButton } from "@/components/copy-button";
import { Countdown, LiveDot } from "@/components/live";
import { QrCode } from "@/components/qr";
import { StatusIcon, TONE_SOFT, TierChip } from "@/components/status";
import { Stepper } from "@/components/stepper";
import { ADDRESS_TYPE_LABEL, POOL_LABEL, STATUS_LABEL } from "@/lib/labels";
import { NETWORKS, basePath, formatAmount, type NetworkId } from "@/lib/network";
import { zip321Uri } from "@/lib/present";
import { SITE_URL } from "@/lib/site";
import { VerifiedReceipt, WatchMarker } from "@/components/verified-receipt";
import { getTest } from "@/lib/queries";
import { RequestedAtForm } from "@/components/requested-at-form";
import { isTester } from "@/lib/tester-token";
import { formatDuration, timeToChainMs } from "@/lib/timing";
import { plainTestError } from "@/lib/test-error";
import { isSelfSend, moveWords, type MoveWords } from "@/lib/wording";
import type { Test } from "@zecproof/db";

const POLL_SECONDS = 10;

/** Which step is current (0 Choose · 1 Address · 2 Send · 3 Verified). */
const STEP: Record<string, number> = { pending: 1, awaiting_payment: 2, confirming: 3, received: 3, address_rejected: 2, expired: 2, failed: 1 };

function Panel({ tone, icon, title, children }: { tone: "ok" | "bad" | "warn" | "neutral"; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="zp-fade rounded-xl border border-line bg-surface p-6 shadow-card">
      <div className="flex items-start gap-4">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${TONE_SOFT[tone]}`}>{icon}</span>
        <div className="min-w-0 flex-1 space-y-4">
          <h2 className="text-lg font-semibold leading-snug">{title}</h2>
          {children}
        </div>
      </div>
    </section>
  );
}

const utcTime = (d: Date) => `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)} UTC`;
const utcDay = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

/** An expired test's address is still watched this long (worker: LATE_WATCH_MS). */
const LATE_WATCH_DAYS = 7;

/** Until when an expired test's address is still watched, or null once that week is over. */
function watchedUntil(test: Test): Date | null {
  if (!test.expiresAt) return null;
  const until = new Date(test.expiresAt.getTime() + LATE_WATCH_DAYS * 86_400_000);
  return until.getTime() > Date.now() ? until : null;
}

/** The scanner's last error in plain words, the raw message one click away. */
function ScannerNote({ raw }: { raw: string }) {
  const plain = plainTestError(raw);
  return (
    <div className={`rounded-lg border p-3 text-sm ${plain.retrying ? "border-line bg-surface-2 text-muted" : "border-warn/30 bg-warn-soft text-warn"}`}>
      <p>{plain.text}</p>
      <details className="mt-1">
        <summary className="cursor-pointer text-xs text-subtle">Technical detail</summary>
        <p className="hash mt-1 text-xs text-subtle">{raw}</p>
      </details>
    </div>
  );
}

/** Said once a payment is verified but the board doesn't count it (yet). */
function ReviewNote({ test, words }: { test: Test; words: MoveWords }) {
  if (test.review === "held") {
    return (
      <p className="rounded-lg border border-line bg-surface-2 p-3 text-sm text-muted">
        <strong className="font-semibold text-foreground">Verified on-chain, waiting for a quick review.</strong> This is a new result for this
        service, so a maintainer checks it before it shows on the board, usually within a day. The proof below is already final.
      </p>
    );
  }
  if (test.review === "rejected") {
    return (
      <p className="rounded-lg border border-warn/30 bg-warn-soft p-3 text-sm text-warn">
        <strong className="font-semibold">Not counted on the board.</strong> After review, this payment wasn&apos;t accepted as a {words.noun} from
        this service. The on-chain record below stays as it is.
      </p>
    );
  }
  return null;
}

/** How long the service took: the tester's request time against the block time. */
function Timing({ test, serviceName, canEdit, words }: { test: Test; serviceName: string; canEdit: boolean; words: MoveWords }) {
  if (!["awaiting_payment", "confirming", "received"].includes(test.status)) return null;
  if (!test.requestedAt) {
    if (!canEdit) return null;
    return (
      <details className="rounded-xl border border-line bg-surface p-4 shadow-card">
        <summary className="cursor-pointer text-sm font-semibold">How long did {serviceName} take? Add when you {words.pressed}</summary>
        <RequestedAtForm testId={test.id} serviceName={serviceName} pressed={words.pressed} noun={words.noun} />
      </details>
    );
  }
  const ms = timeToChainMs(test);
  return (
    <section className="rounded-xl border border-line bg-surface p-4 text-sm shadow-card">
      <h2 className="font-semibold">Timing</h2>
      <dl className="mt-2 grid gap-1 text-muted sm:grid-cols-2">
        <div>
          <dt className="text-xs text-subtle">{words.startedLabel} (reported by the tester)</dt>
          <dd className="tabular-nums">{utcTime(test.requestedAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-subtle">Landed on-chain (block time)</dt>
          <dd className="tabular-nums">{test.blockTime ? utcTime(test.blockTime) : test.status === "awaiting_payment" ? "Waiting for the payment" : "Not recorded yet"}</dd>
        </div>
      </dl>
      {ms != null && (
        <p className="mt-2">
          Reached the chain <strong className="font-semibold">{formatDuration(ms)}</strong> after {words.afterStarted}.
        </p>
      )}
      {canEdit && test.requestedEvidenceUrl && (
        <a href={test.requestedEvidenceUrl} target="_blank" rel="nofollow ugc noreferrer" className="mt-2 inline-block text-xs text-accent-ink hover:underline">
          Screenshot of the {words.noun}
        </a>
      )}
    </section>
  );
}

export async function TestStatusView({ network, id }: { network: NetworkId; id: string }) {
  const row = await getTest(network, id);
  if (!row) notFound();
  const { test, service } = row;
  const profile = NETWORKS[network];
  const base = basePath(network);
  const live = test.status === "pending" || test.status === "awaiting_payment" || test.status === "confirming";
  const ended = test.status === "address_rejected" || test.status === "expired" || test.status === "failed";
  const tester = await isTester(test.id, test.testerTokenHash);
  const words = moveWords(service.kind);
  const selfSend = isSelfSend(service.kind);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {live && <AutoRefresh intervalMs={POLL_SECONDS * 1000} />}
      {live && <WatchMarker testId={test.id} />}
      <div className="space-y-6">
        <Stepper current={STEP[test.status] ?? 1} done={test.status === "received"} failed={ended} />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted">
              {service.name} · {ADDRESS_TYPE_LABEL[test.addressType]}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{STATUS_LABEL[test.status]}</h1>
          </div>
          {live && <LiveDot intervalSeconds={POLL_SECONDS} />}
        </div>
      </div>

      {test.status === "pending" && (
        <Panel tone="neutral" icon={<Hourglass aria-hidden="true" className="size-5" />} title={test.error ? "No test address free right now" : "Preparing a fresh address"}>
          {test.error ? (
            <p className="text-sm text-muted">
              Every test gets its own throwaway address, and all of them are in use at the moment. This test will start by itself once new
              addresses are added, so you can leave this page open or come back later. The mainnet results and their on-chain evidence are on
              the board in the meantime.
            </p>
          ) : (
            <>
              <p className="text-sm text-muted">The scanner assigns a throwaway address within about 30 seconds. This page updates by itself.</p>
              <PreparingAddress seed={test.id} unit={profile.unit} />
            </>
          )}
        </Panel>
      )}

      {test.status === "awaiting_payment" && test.receiveAddress && (
        <>
          <section className="rounded-xl border border-line bg-surface p-6 shadow-card">
            <h2 className="text-sm font-semibold">
              {words.action} from {service.name} to this address
            </h2>
            <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-start">
              <div className="shrink-0 self-center rounded-xl border border-line bg-white p-2 sm:self-start">
                <QrCode value={zip321Uri(test.receiveAddress)} label={`QR code for the test address, ${ADDRESS_TYPE_LABEL[test.addressType]}`} />
              </div>
              <div className="min-w-0 flex-1 space-y-4">
                <p className="hash rounded-lg bg-surface-2 p-4 text-sm">{test.receiveAddress}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <CopyButton value={test.receiveAddress} label="address" />
                  <span className="text-xs text-subtle">QR encodes a ZIP-321 payment URI, no amount.</span>
                </div>
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div className="rounded-lg border border-line p-4">
                    <dt className="text-xs text-subtle">Expires in</dt>
                    <dd className="mt-0.5 font-semibold">{test.expiresAt ? <Countdown until={test.expiresAt.toISOString()} /> : "No expiry"}</dd>
                  </div>
                  <div className="rounded-lg border border-line p-4">
                    <dt className="text-xs text-subtle">Watching from block</dt>
                    <dd className="hash mt-0.5 font-semibold">{test.birthdayHeight?.toLocaleString("en-US")}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          <section className="space-y-2 rounded-xl border border-line bg-warn-soft p-4 text-sm text-warn">
            <p className="flex gap-2">
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong className="font-semibold">Privacy:</strong> this address and its viewing key are published with the result.{" "}
                {selfSend
                  ? "Anyone can see what this address received. A send from a transparent address also shows the address that paid."
                  : "If you withdraw from an account in your name, the service knows the withdrawal was yours, and anyone can see that this address received it."}
              </span>
            </p>
            <p className="flex gap-2">
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong className="font-semibold">Test funds aren&apos;t returned.</strong> Send the smallest amount of {profile.unit} the
                service allows.
              </span>
            </p>
          </section>

          {test.error && <ScannerNote raw={test.error} />}

          {tester && (
            <details className="rounded-xl border border-line bg-surface p-4 shadow-card">
              <summary className="cursor-pointer text-sm font-semibold">Did the service refuse this address?</summary>
              <form action={markAddressRejected.bind(null, test.id)} className="mt-4 space-y-4">
                <p className="text-xs text-subtle">
                  This can&apos;t be proven on-chain, so it is filed as a community report and reviewed. Reports are published under CC BY
                  4.0.
                </p>
                <div className="space-y-1">
                  <label htmlFor="note" className="text-xs font-medium">
                    Error message (optional)
                  </label>
                  <input id="note" name="note" maxLength={300} placeholder="e.g. “Enter a valid address”" className="h-10 w-full rounded-lg border border-line-strong bg-surface px-4 text-sm" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="evidenceUrl" className="text-xs font-medium">
                    Screenshot link (optional)
                  </label>
                  <input id="evidenceUrl" name="evidenceUrl" type="url" maxLength={500} placeholder="https://…" className="h-10 w-full rounded-lg border border-line-strong bg-surface px-4 text-sm" />
                </div>
                <button type="submit" className="rounded-lg border border-line-strong px-4 py-2 text-sm font-medium transition-colors duration-150 hover:bg-surface-2">
                  Mark address as rejected
                </button>
              </form>
            </details>
          )}
        </>
      )}

      {test.status === "confirming" && test.receivedPool && (
        <Panel tone="neutral" icon={<Hourglass aria-hidden="true" className="size-5" />} title="Payment seen: confirming">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            Landed in <OutcomeBadge outcome={test.receivedPool} />
            {test.receivedAmountZat != null && <span className="text-muted">· {formatAmount(test.receivedAmountZat, network)}</span>}
            <span className="text-muted">· block {test.receivedHeight}</span>
          </div>
          <p className="hash text-muted">{test.receivedTxid}</p>
          <p className="text-sm text-muted">
            Waiting for {profile.requiredConfirmations} confirmation{profile.requiredConfirmations > 1 ? "s" : ""}
            {profile.requireExplorerCheck && " and an independent block explorer check"} before this counts as verified.
          </p>
          {test.latePayment && <p className="text-sm text-muted">It arrived after the 48-hour window, while the address was still being watched.</p>}
          {test.error && <ScannerNote raw={test.error} />}
        </Panel>
      )}

      {test.status === "received" && <ReviewNote test={test} words={words} />}
      {test.status === "received" && test.latePayment && (
        <p className="text-sm text-muted">It arrived after the 48-hour window, while the address was still being watched. It counts the same.</p>
      )}
      {test.status === "received" && test.receivedPool && test.receivedTxid && (
        <VerifiedReceipt
          testId={test.id}
          serviceName={service.name}
          serviceHref={test.review === "held" || test.review === "rejected" ? undefined : `${base}/services/${service.slug}`}
          addressTypeLabel={ADDRESS_TYPE_LABEL[test.addressType]}
          pool={test.receivedPool}
          amount={test.receivedAmountZat != null ? formatAmount(test.receivedAmountZat, network) : null}
          txid={test.receivedTxid}
          height={test.receivedHeight?.toLocaleString("en-US") ?? "Not recorded"}
          explorerName={test.explorerName}
          appVersion={test.appVersion}
          shareUrl={`${SITE_URL}${base}/test/${test.id}`}
          shareText={`${service.name} ${ADDRESS_TYPE_LABEL[test.addressType]} → landed in ${POOL_LABEL[test.receivedPool]}. Verified on-chain, block ${test.receivedHeight?.toLocaleString("en-US")}.`}
        />
      )}

      {test.status === "address_rejected" && (
        <Panel tone="bad" icon={<StatusIcon icon="x-circle" className="size-5" />} title="The service refused this address">
          <div className="flex flex-wrap items-center gap-2">
            <OutcomeBadge outcome="address_rejected" />
            <TierChip tier="community" />
            <span className="text-xs text-subtle">Filed as a community report</span>
          </div>
          {test.testerNote && <p className="text-sm text-muted">“{test.testerNote}”</p>}
          <p className="hash text-subtle">{test.receiveAddress}</p>
          <Link href={`${base}/test?service=${service.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-accent-ink hover:underline">
            Try another address type <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Panel>
      )}

      {test.status === "expired" && (
        <Panel tone="warn" icon={<Hourglass aria-hidden="true" className="size-5" />} title="Expired: nothing arrived in time">
          <p className="text-sm text-muted">
            Tests wait 48 hours for a payment.{" "}
            {watchedUntil(test) ? (
              <>
                We keep watching this address until {utcDay(watchedUntil(test)!)}, so a {selfSend ? "payment that arrives late" : `withdrawal that ${service.name} held back`} still
                counts. To test it again, start a new one.
              </>
            ) : (
              <>This address is no longer watched. If you still want to test {service.name}, start a new one.</>
            )}
          </p>
          <Link href={`${base}/test?service=${service.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-accent-ink hover:underline">
            Start a new test <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Panel>
      )}

      {test.status === "failed" && (
        <Panel tone="bad" icon={<ShieldAlert aria-hidden="true" className="size-5" />} title="This test failed">
          {test.error && <p className="text-sm text-muted">{test.error}</p>}
        </Panel>
      )}

      <Timing test={test} serviceName={service.name} canEdit={tester} words={words} />

      <Link href={`${base}/services/${service.slug}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        All evidence for {service.name} <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}

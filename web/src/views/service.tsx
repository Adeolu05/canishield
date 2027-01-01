import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Ban, Building2, CircleCheck, ClipboardCheck, ExternalLink, FileSearch } from "lucide-react";
import type { Report, ResearchClaimRow, Test } from "@zecproof/db";
import { RESEARCH_CLAIM, researchLabel, researchSource, resolutionFor } from "@/lib/research";
import { FORM_CHECK_LABEL, FORM_CHECK_METHOD, canLogFormChecks } from "@/lib/form-check";
import Image from "next/image";
import { ListedClaimBadge, ListingSource, OutcomeBadge } from "@/components/badges";
import { CopyButton } from "@/components/copy-button";
import { ServiceIcon } from "@/components/service-icon";
import { PendingChip, ReviewedChip, StaleChip, StatusIcon, TONE_SOFT, TONE_TEXT, TierChip } from "@/components/status";
import { isStale, readinessOf, reportDate, testDate } from "@/lib/evidence";
import { describeTiming, formatDuration, summarizeTiming, timeToChainMs } from "@/lib/timing";
import { ADDRESS_TYPE_LABEL, ADDRESS_TYPE_TECHNICAL, POOL_LABEL } from "@/lib/labels";
import { NETWORKS, basePath, canCreateTests, formatAmount, outcomeReportsEnabled, type NetworkId } from "@/lib/network";
import { OUTCOME_SERVICE_KINDS } from "@/lib/outcome-store";
import { isoDay, reviewedLabel, shortDate, verdictFor } from "@/lib/present";
import { officialHost, officialReadAt, officialRule, type OfficialRule } from "@/lib/official";
import { describeResearch, latestDate, plainStatus, serviceNote, zecHubListing } from "@/lib/plain";
import { moveWords } from "@/lib/wording";
import { acceptedOutcomes, getServiceDetail, liveStatusFor } from "@/lib/queries";
import { presentLive } from "@/lib/live";
import { LiveLine } from "@/components/live-status";
import { recordFor } from "@/lib/outcome-record";
import { BeforeYouSend, OutcomeRecordSection } from "@/components/outcome-record";
import { depositsEnabled, publishedDeposits } from "@/lib/deposit-checks";
import { DEPOSIT_RESULT_LABEL, DEPOSIT_TO, roundedDuration } from "@/lib/deposit-core";
import { latestDeposit } from "@/lib/embed";
import { escapeHtml } from "@/lib/embed-html";
import { DepositResults } from "@/components/deposit-results";
import { SITE_URL } from "@/lib/site";
import { ShareProof } from "@/components/share";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[9rem_1fr] sm:gap-4">
      <dt className="text-xs font-medium text-subtle">{label}</dt>
      <dd className="min-w-0 text-sm">{children}</dd>
    </div>
  );
}

function HashField({ label, value, copyLabel }: { label: string; value: string | null; copyLabel: string }) {
  return (
    <Field label={label}>
      {value ? (
        <div className="flex items-start gap-2">
          <span className="hash min-w-0 flex-1 rounded-md bg-surface-2 px-2 py-1">{value}</span>
          <CopyButton value={value} label={copyLabel} />
        </div>
      ) : (
        <span className="text-subtle">Not recorded</span>
      )}
    </Field>
  );
}

function EvidenceCard({ t, network, now, service, timeWord }: { t: Test; network: NetworkId; now: Date; service: { name: string; slug: string }; timeWord: string }) {
  const profile = NETWORKS[network];
  const date = testDate(t);
  const walletKind = network === "testnet" ? "a testnet watch-only wallet" : "a watch-only wallet";
  return (
    <article id={`test-${t.id}`} className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <header className="flex flex-wrap items-center gap-2 border-b border-line bg-surface-2 px-4 py-4">
        <h3 className="text-sm font-semibold">
          {ADDRESS_TYPE_LABEL[t.addressType]}
          <span className="ml-2 text-xs font-normal text-subtle">{ADDRESS_TYPE_TECHNICAL[t.addressType]}</span>
        </h3>
        {t.receivedPool && <OutcomeBadge outcome={t.receivedPool} />}
        <TierChip tier="verified" />
        <span className="ml-auto flex items-center gap-2 text-xs text-subtle">
          Verified <time dateTime={isoDay(date)}>{shortDate(date, now)}</time>
          {isStale(date, now) && <StaleChip />}
        </span>
      </header>
      <dl className="divide-y divide-line px-4">
        <HashField label="Sent to" value={t.receiveAddress} copyLabel="address" />
        <Field label="Landed in">{t.receivedPool ? POOL_LABEL[t.receivedPool] : "Not recorded"}</Field>
        <Field label="Amount">{t.receivedAmountZat != null ? formatAmount(t.receivedAmountZat, network) : "Not recorded"}</Field>
        <Field label="Block">
          <span className="hash">{t.receivedHeight?.toLocaleString("en-US") ?? "Not recorded"}</span>
        </Field>
        {t.receivedBlockHash || t.receivedPool !== "transparent" ? (
          <HashField label="Block hash" value={t.receivedBlockHash} copyLabel="block hash" />
        ) : (
          <Field label="Block hash">
            <span className="text-subtle">Not recorded for transparent receipts (matched by block height)</span>
          </Field>
        )}
        <Field label="Txid">
          {t.receivedTxid ? (
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="hash min-w-0 flex-1 rounded-md bg-surface-2 px-2 py-1">{t.receivedTxid}</span>
                <CopyButton value={t.receivedTxid} label="txid" />
              </div>
              <a
                href={profile.explorerTxUrl(t.receivedTxid)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-accent-ink underline-offset-2 hover:underline"
              >
                Open in block explorer <ExternalLink aria-hidden="true" className="size-3" />
              </a>
            </div>
          ) : (
            <span className="text-subtle">Not recorded</span>
          )}
        </Field>
        {timeToChainMs(t) != null && (
          <Field label="Time to chain">
            {formatDuration(timeToChainMs(t)!)} <span className="text-subtle">· from the reported {timeWord} time to the block time</span>
          </Field>
        )}
        {t.explorerName && (
          <Field label="Cross-checked">
            Confirmed on {t.explorerName}
            {t.explorerConfirmedAt && ` · ${shortDate(t.explorerConfirmedAt, now)}`}
          </Field>
        )}
        {t.receivedMemo && (
          <Field label="Memo">
            <span className="hash whitespace-pre-wrap">{t.receivedMemo}</span>
          </Field>
        )}
        <Field label="Viewing key">
          {t.ufvk ? (
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="hash min-w-0 flex-1 truncate rounded-md bg-surface-2 px-2 py-1">{t.ufvk}</span>
                <CopyButton value={t.ufvk} label="viewing key" />
              </div>
              <details>
                <summary className="cursor-pointer text-xs font-medium text-accent-ink">Show the full key</summary>
                <p className="hash mt-2 rounded-md bg-surface-2 px-2 py-1">{t.ufvk}</p>
              </details>
              <p className="text-xs text-subtle">Published on purpose: this throwaway wallet holds nothing else.</p>
            </div>
          ) : (
            <span className="text-subtle">Not published</span>
          )}
        </Field>
        {t.appVersion && (
          <Field label="App version">
            {t.appVersion} <span className="text-subtle">· reported by the tester</span>
          </Field>
        )}
        {t.testerNote && <Field label="Tester note">{t.testerNote}</Field>}
      </dl>
      <section aria-label="Re-check it yourself" className="border-t border-line bg-surface-2/60 px-4 py-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-subtle">Re-check it yourself</h4>
        <ol className="mt-2 list-decimal space-y-1 pl-6 text-sm text-muted">
          {t.ufvk && <li>Import the viewing key into {walletKind} (e.g. Zingo) and look for this payment.</li>}
          {t.receivedTxid && <li>Open the txid in a block explorer and check it is in block <span className="tabular-nums">{t.receivedHeight?.toLocaleString("en-US")}</span>.</li>}
          <li>Only the viewing key shows which address was paid; the explorer confirms the transaction and its block.</li>
        </ol>
      </section>
      {t.receivedPool && t.receivedHeight != null && (
        <div className="border-t border-line px-4 py-2">
          <ShareProof
            url={`${SITE_URL}${basePath(network)}/services/${service.slug}#test-${t.id}`}
            text={`${service.name} ${ADDRESS_TYPE_LABEL[t.addressType]} → landed in ${POOL_LABEL[t.receivedPool]}. Verified on-chain, block ${t.receivedHeight.toLocaleString("en-US")}.`}
          />
        </div>
      )}
    </article>
  );
}

function ReportCard({ report, base, now }: { report: Report; base: string; now: Date }) {
  const date = reportDate(report);
  const listing = report.tier === "listing";
  const formCheck = report.method === FORM_CHECK_METHOD;
  const localShot = report.evidenceUrl?.startsWith("/api/evidence/") ? report.evidenceUrl : null;
  return (
    <article id={`report-${report.id}`} className={`rounded-xl border bg-surface p-4 text-sm ${listing ? "border-dashed border-line-strong" : "border-line shadow-card"}`}>
      <div className="flex flex-wrap items-center gap-2">
        {report.addressType && (
          <span className="font-semibold">
            {ADDRESS_TYPE_LABEL[report.addressType]}
            <span className="ml-2 text-xs font-normal text-subtle">{ADDRESS_TYPE_TECHNICAL[report.addressType]}</span>
          </span>
        )}
        {listing ? (
          <>
            <ListedClaimBadge outcome={report.outcome} />
            <ListingSource sourceUrl={report.sourceUrl} />
          </>
        ) : (
          <>
            <OutcomeBadge outcome={report.outcome} />
            <TierChip tier="community" />
            {report.status === "unreviewed" && <PendingChip />}
            {report.status === "accepted" && report.reviewedAt && (
              <ReviewedChip
                label={reviewedLabel(report.reviewedBy)}
                title={`Reviewed by ${report.reviewedBy ?? "a reviewer"} on ${shortDate(report.reviewedAt, now)}`}
              />
            )}
          </>
        )}
        <span className="ml-auto flex items-center gap-2 text-xs text-subtle">
          {listing ? "Read" : formCheck ? "Checked" : "Reported"} <time dateTime={isoDay(date)}>{shortDate(date, now)}</time>
          {isStale(date, now) && <StaleChip />}
        </span>
      </div>
      {formCheck && (
        <p className="mt-2 text-xs text-subtle">
          Method: {FORM_CHECK_LABEL}. The address was pasted into the withdrawal form; nothing was sent.
        </p>
      )}
      {report.errorText && (
        <p className="mt-2 text-pretty">
          <span className="text-subtle">Error shown: </span>
          <q className="font-medium">{report.errorText}</q>
        </p>
      )}
      {report.address && (
        <p className="mt-2 flex items-start gap-2">
          <span className="shrink-0 text-subtle">Address pasted:</span>
          <span className="hash min-w-0 flex-1 truncate" title={report.address}>
            {report.address}
          </span>
        </p>
      )}
      {report.note && <p className="mt-2 text-pretty text-muted">{report.note}</p>}
      {localShot && (
        <a href={localShot} target="_blank" rel="noreferrer" className="mt-4 block w-fit overflow-hidden rounded-lg border border-line">
          <Image src={localShot} alt={`Screenshot of the ${ADDRESS_TYPE_LABEL[report.addressType!] ?? ""} form check`} width={320} height={200} unoptimized className="h-auto max-h-48 w-auto max-w-full object-contain" />
        </a>
      )}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
        {report.evidenceUrl && (
          <a href={report.evidenceUrl} className="inline-flex items-center gap-1 text-accent-ink hover:underline" rel="noreferrer nofollow" target="_blank">
            Screenshot <ExternalLink aria-hidden="true" className="size-3" />
          </a>
        )}
        {report.sourceUrl && (
          <a href={report.sourceUrl} className="inline-flex items-center gap-1 text-accent-ink hover:underline" rel="noreferrer nofollow" target="_blank">
            Original listing <ExternalLink aria-hidden="true" className="size-3" />
          </a>
        )}
        {report.testId && (
          <Link href={`${base}/test/${report.testId}`} className="inline-flex items-center gap-1 text-accent-ink hover:underline">
            Test and address used <ArrowRight aria-hidden="true" className="size-3" />
          </Link>
        )}
      </div>
      {report.txid && <p className="hash mt-2">{report.txid}</p>}
    </article>
  );
}

function ResearchCard({ claim, now, reports }: { claim: ResearchClaimRow; now: Date; reports: Report[] }) {
  const src = researchSource(claim.source);
  const c = RESEARCH_CLAIM[claim.claim];
  const resolved = resolutionFor(claim, reports);
  return (
    <article className="rounded-xl border border-dashed border-line-strong bg-surface p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`${c.inactive ? "border-line-strong bg-surface-2 text-muted" : "border-line-strong bg-listed-soft text-listed"} inline-flex items-center gap-1 rounded-full border border-dashed px-2 py-0.5 text-xs font-medium`}>
          {c.inactive ? <Ban aria-hidden="true" className="size-3.5" /> : <FileSearch aria-hidden="true" className="size-3.5" />}
          {researchLabel(claim, reports)}
        </span>
        <span className="text-xs text-subtle">per {src.name}</span>
        <span className="ml-auto flex items-center gap-2 text-xs text-subtle">
          Read <time dateTime={isoDay(claim.readAt)}>{shortDate(claim.readAt, now)}</time>
          {isStale(claim.readAt, now) && <StaleChip />}
        </span>
      </div>
      {claim.detail && (
        <p className="mt-2 text-pretty text-muted">
          <span className="font-medium text-foreground">{claim.product}:</span> {claim.detail}
        </p>
      )}
      {resolved && (
        <p className="mt-2 flex items-start gap-2 rounded-lg bg-surface-2 px-2 py-1 text-xs">
          <CircleCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-ok" />
          <span>
            Resolved <time dateTime={isoDay(resolved.date)}>{shortDate(resolved.date, now)}</time>: {resolved.text}.{" "}
            <a href={`#report-${resolved.reportId}`} className="font-medium text-accent-ink hover:underline">
              See the check
            </a>
          </span>
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <a href={claim.officialUrl} className="inline-flex items-center gap-1 font-medium text-accent-ink hover:underline" rel="noreferrer nofollow" target="_blank">
          Official source <ExternalLink aria-hidden="true" className="size-3" />
        </a>
        <span className="text-subtle">
          {src.url ? (
            <a href={src.url} className="underline underline-offset-2 hover:text-foreground" rel="noreferrer" target="_blank">
              {src.credit}
            </a>
          ) : (
            src.credit
          )}
          {src.secondary && (
            <>
              {" · "}
              <a href={src.secondary.url} className="underline underline-offset-2 hover:text-foreground" rel="noreferrer" target="_blank">
                {src.secondary.label}
              </a>
            </>
          )}
        </span>
      </div>
    </article>
  );
}

/** The service's own published rule. Never styled as evidence: dashed, like every other claim. */
function OfficialCard({ rule, now }: { rule: OfficialRule; now: Date }) {
  const read = officialReadAt(rule);
  return (
    <article className="rounded-xl border border-dashed border-line-strong bg-surface p-4 text-sm">
      <p className="text-pretty">{rule.detail}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-subtle">
        <a href={rule.url} className="inline-flex items-center gap-1 font-medium text-accent-ink hover:underline" rel="noreferrer nofollow" target="_blank">
          Check it on {officialHost(rule)} <ExternalLink aria-hidden="true" className="size-3" />
        </a>
        <span>
          Read <time dateTime={rule.readAt}>{shortDate(read, now)}</time>
          {rule.pageDate && (
            <>
              , page dated <time dateTime={rule.pageDate}>{shortDate(new Date(`${rule.pageDate}T00:00:00Z`), now)}</time>
            </>
          )}
        </span>
        {isStale(read, now) && <StaleChip />}
      </div>
    </article>
  );
}

function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-base font-semibold">{title}</h2>
      {hint && <p className="text-xs text-subtle">{hint}</p>}
    </div>
  );
}

export async function ServiceView({ network, slug }: { network: NetworkId; slug: string }) {
  const detail = await getServiceDetail(network, slug);
  if (!detail) notFound();
  const { service, tests, communityReports, listings, research } = detail;
  const base = basePath(network);
  const now = new Date();
  const visible = [...communityReports, ...listings];
  const readiness = readinessOf(tests, visible);
  const verdict = verdictFor(readiness, tests, visible, now, research);
  const testsOpen = canCreateTests(network);
  const timing = summarizeTiming(tests);
  const nothing = tests.length === 0 && communityReports.length === 0;
  const outcomesShown = network === "mainnet" && (OUTCOME_SERVICE_KINDS as readonly string[]).includes(service.kind);
  const [deposits, outcomes, liveRow] = await Promise.all([
    publishedDeposits(network, service.id),
    outcomesShown ? acceptedOutcomes(network, service.id) : Promise.resolve([]),
    // Live status is extra: a database problem (or the table not migrated yet) only hides the line.
    network === "mainnet" ? liveStatusFor(service.id).catch(() => null) : Promise.resolve(null),
  ]);
  const live = liveRow ? presentLive(liveRow, now) : null;
  const words = moveWords(service.kind);
  const rule = officialRule(service.slug, network);
  // Its own rule is the answer only until someone tests it. A "yes" stays neutral: nobody has proven it.
  const ruleAnswers = !!rule && readiness === "untested";
  const answerTone = ruleAnswers && rule.can === "not_shielded" ? "warn" : verdict.tone;
  const status = plainStatus({
    readiness,
    kind: service.kind,
    ownCheckedAt: latestDate([
      ...tests.map(testDate),
      ...communityReports.map(reportDate),
      ...deposits.map((d) => d.reviewedAt ?? d.blockTime),
      ...outcomes.map((o) => new Date(`${o.weekOf}T00:00:00Z`)),
    ]),
    listingReadAt: latestDate(listings.map(reportDate)),
    researchReadAt: latestDate(research.map((r) => r.readAt)),
    zecHub: zecHubListing(listings),
    researchSentence: describeResearch(research, visible),
    official: rule && { rule, name: service.name },
    now,
  });
  const listingNote = serviceNote(service.notes, tests.length > 0 || deposits.length > 0);
  const record = outcomesShown ? recordFor(outcomes) : null;
  const reportOpen = outcomesShown && outcomeReportsEnabled();
  // Our own evidence first on the card: the newest published deposit check, if any.
  const lastDeposit = latestDeposit(deposits);
  const depositLine = lastDeposit
    ? {
        label: DEPOSIT_RESULT_LABEL[lastDeposit.result!],
        to: DEPOSIT_TO[lastDeposit.addressType],
        when: shortDate(lastDeposit.blockTime!, now),
        toCredit: lastDeposit.result === "credited" && lastDeposit.creditedAt ? roundedDuration(lastDeposit.creditedAt.getTime() - lastDeposit.blockTime!.getTime()) : null,
        ok: lastDeposit.result === "credited",
      }
    : null;

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <nav aria-label="Breadcrumb">
          <ol className="flex min-w-0 items-center gap-2 text-sm">
            <li>
              <Link href={base || "/"} className="text-muted underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline">
                {network === "testnet" ? "Testnet board" : "Board"}
              </Link>
            </li>
            <li aria-hidden="true" className="text-subtle">
              /
            </li>
            <li className="min-w-0 truncate">
              <span aria-current="page" className="font-medium text-foreground">
                {service.name}
              </span>
            </li>
          </ol>
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">
              <ServiceIcon slug={service.slug} name={service.name} size={28} />
              {service.name}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">
              <span className="capitalize">{service.kind}</span>
              {service.websiteUrl && (
                <>
                  <span aria-hidden="true">·</span>
                  <a href={service.websiteUrl} className="inline-flex items-center gap-1 hover:text-foreground" rel="noreferrer" target="_blank">
                    {service.websiteUrl.replace(/^https?:\/\//, "")}
                    <ExternalLink aria-hidden="true" className="size-3" />
                  </a>
                </>
              )}
            </p>
          </div>
          {testsOpen && (
            <Link
              href={`${base}/test?service=${service.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-btn px-4 py-2 text-sm font-medium text-btn-fg shadow-card transition-opacity duration-150 hover:opacity-90"
            >
              Run a test <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </div>

        <div role="status" className="flex items-start gap-4 rounded-xl border border-line bg-surface p-4 shadow-card">
          <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${TONE_SOFT[answerTone]}`}>
            {ruleAnswers ? <Building2 aria-hidden="true" className="size-5" /> : <StatusIcon icon={verdict.icon} className="size-5" />}
          </span>
          <div>
            <p className={`text-lg font-semibold leading-snug ${TONE_TEXT[answerTone]}`}>{status.line}</p>
            <p className="mt-1 text-sm text-muted">{status.checked}</p>
            {listingNote && <p className="mt-1 text-sm text-subtle">{listingNote}</p>}
          </div>
        </div>
        {live && <LiveLine v={live} now={now} />}
        {record && <BeforeYouSend record={record} serviceId={service.id} reportOpen={reportOpen} deposit={depositLine} />}
      </div>

      {rule && (
        <section className="space-y-4">
          <SectionTitle title={`What ${service.name} says`} hint="its own rule, not a CanIShield test" />
          <OfficialCard rule={rule} now={now} />
        </section>
      )}

      <section className="space-y-4">
        <SectionTitle title="On-chain evidence" hint="txid, block and viewing key for every verified payment" />
        {timing && (
          <p className="max-w-none rounded-lg border border-line bg-surface px-4 py-2 text-sm text-muted">
            {words.plural} reached the chain in <strong className="font-semibold text-foreground">{describeTiming(timing)}</strong> after{" "}
            {words.afterStartedPlural} <span className="text-subtle">({words.times} reported by testers; block times from the chain)</span>.
          </p>
        )}
        {tests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line-strong bg-surface px-6 py-10 text-center">
            <p className="font-medium">No verified payments yet</p>
            <p className="mt-1 text-sm text-muted">
              {testsOpen
                ? "Run a test: you get a fresh address, send the smallest amount the service allows, and the scanner records where it lands."
                : "Verified results appear here once a test payment lands."}
            </p>
            {testsOpen && (
              <Link href={`${base}/test?service=${service.id}`} className="mt-4 inline-flex rounded-lg border border-line-strong px-4 py-2 text-sm transition-colors duration-150 hover:bg-surface-2">
                Start a test
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {tests.map((t) => (
              <EvidenceCard key={t.id} t={t} network={network} now={now} service={service} timeWord={words.timeWord} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <SectionTitle title="Community reports" hint="observed, not provable on-chain" />
        {communityReports.length === 0 ? (
          <p className="max-w-none rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
            No community reports {nothing ? "or tests " : ""}yet.
          </p>
        ) : (
          <div className="space-y-4">
            {communityReports.map((r) => (
              <ReportCard key={r.id} report={r} base={base} now={now} />
            ))}
          </div>
        )}
        {network === "mainnet" && canLogFormChecks() && (
          <Link
            href={`/report/form-check?service=${service.id}`}
            className="inline-flex items-center gap-2 text-sm font-medium text-accent-ink underline-offset-4 hover:underline"
          >
            <ClipboardCheck aria-hidden="true" className="size-4" /> Log a withdrawal form check
          </Link>
        )}
      </section>

      {record && <OutcomeRecordSection record={record} serviceId={service.id} reportOpen={reportOpen} />}

      <DepositResults deposits={deposits} base={base} serviceId={service.id} open={depositsEnabled(network)} now={now} />

      {(listings.length > 0 || research.length > 0) && (
        <section className="space-y-4">
          <SectionTitle
            title="Other people's claims"
            hint={nothing ? "Not CanIShield tests. Each source is shown on its own." : "Kept separate from our checks. Each source is shown on its own."}
          />
          {/* One column per source, side by side: claims are never merged or ranked. */}
          <div className={`grid items-start gap-4 ${listings.length > 0 && research.length > 0 ? "lg:grid-cols-2" : ""}`}>
            {listings.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-subtle">ZecHub listing</h3>
                {listings.map((r) => (
                  <ReportCard key={r.id} report={r} base={base} now={now} />
                ))}
                <p className="text-xs text-subtle">Quotes adapted from the source under its license (ZecHub: CC BY-SA 4.0, ZecHub contributors).</p>
              </div>
            )}
            {research.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-subtle">Community research</h3>
                {research.map((r) => (
                  <ResearchCard key={r.id} claim={r} now={now} reports={communityReports} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {record && <EmbedSnippet slug={service.slug} name={service.name} />}
    </div>
  );
}

/** For wikis, wallets and explorers: the before-you-send card as an iframe, or its JSON. */
function EmbedSnippet({ slug, name }: { slug: string; name: string }) {
  const src = `${SITE_URL}/embed/${slug}`;
  const code = `<iframe src="${src}" title="Before you send shielded ZEC to ${escapeHtml(name)}" width="100%" height="280" style="border:0;max-width:560px" loading="lazy"></iframe>`;
  return (
    <details className="group rounded-xl border border-line bg-surface p-4 shadow-card">
      <summary className="cursor-pointer text-sm font-medium marker:text-subtle">Show this card on your site</summary>
      <div className="mt-3 space-y-3 text-sm text-muted">
        <p>Paste this where the card should appear. It follows the visitor&rsquo;s light or dark setting; add ?theme=light or ?theme=dark to fix one. It runs no script.</p>
        <div className="flex items-start gap-2">
          <code className="block min-w-0 flex-1 overflow-x-auto whitespace-pre rounded-lg bg-surface-2 px-3 py-2 font-mono text-xs text-foreground">{code}</code>
          <CopyButton value={code} label="embed code" />
        </div>
        <p>
          Drawing your own?{" "}
          <a href={`/api/services/${slug}`} className="font-medium text-accent-ink underline-offset-4 hover:underline">
            The same data as JSON
          </a>
          , CORS-open, CC BY 4.0.
        </p>
      </div>
    </details>
  );
}

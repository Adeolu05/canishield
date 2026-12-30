import Link from "next/link";
import { createTest } from "@/app/actions";
import { Stepper } from "@/components/stepper";
import { SubmitOnce } from "@/components/submit-once";
import { ADDRESS_TYPES, ADDRESS_TYPE_HINT, ADDRESS_TYPE_LABEL } from "@/lib/labels";
import { NETWORKS, basePath, canCreateTests, type NetworkId } from "@/lib/network";
import { depositsEnabled } from "@/lib/deposit-checks";
import { pickService } from "@/lib/pick-service";
import { listServices } from "@/lib/queries";
import { BUSY_FRESH, BUSY_PARAM } from "@/lib/test-limits";
import { allCooldowns } from "@/lib/retest-store";
import { getDb } from "@/lib/db";
import { CooldownHint, type CooldownView } from "@/components/cooldown-hint";
import { defaultAddressType } from "@/lib/default-address-type";
import { APP_VERSION_HTML_PATTERN, APP_VERSION_MAX } from "@zecproof/db";

const BUSY_TEXT: Record<string, string> = {
  [BUSY_PARAM.pool]: "Every test address is in use right now. Please try again later.",
  [BUSY_PARAM.visitor]:
    "You've started several tests recently. Each one uses up an address for good, so please finish those first or try again later.",
  [BUSY_PARAM.everyone]: "A lot of tests started in the last hour. Please try again a little later.",
};

const longDay = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

export async function RunTestView({
  network,
  preselected: asked,
  preselectedType,
  busy,
}: {
  network: NetworkId;
  preselected?: string;
  preselectedType?: string;
  busy?: string;
}) {
  if (!canCreateTests(network)) {
    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-xl border border-line bg-surface p-6 shadow-card">
        <h1 className="text-2xl font-semibold tracking-tight">Run a test</h1>
        <p className="text-muted">
          Mainnet tests aren&apos;t open yet. You can try the whole flow with free test coins on the{" "}
          <Link href="/testnet/test" className="font-medium text-foreground underline underline-offset-2">
            testnet
          </Link>
          .
        </p>
      </div>
    );
  }
  const services = await listServices(network);
  const preselected = pickService(services, asked);
  const unit = NETWORKS[network].unit;
  const base = basePath(network);
  const cooldowns = await allCooldowns(getDb(), network);
  const cooldownViews: Record<string, Record<string, CooldownView>> = {};
  for (const [serviceId, byType] of Object.entries(cooldowns)) {
    for (const [t, c] of Object.entries(byType)) {
      if (!c) continue;
      (cooldownViews[serviceId] ??= {})[t] = {
        verifiedOn: longDay(c.verifiedAt),
        opensOn: longDay(c.opensAt),
        block: c.height.toLocaleString("en-US"),
        href: c.testId ? `${base}/test/${c.testId}` : null,
      };
    }
  }
  const type = ADDRESS_TYPES.find((t) => t === preselectedType);
  const startType = defaultAddressType(ADDRESS_TYPES, type, preselected ? cooldownViews[preselected] : undefined);
  const freshNote = busy === BUSY_FRESH && preselected && type ? cooldownViews[preselected]?.[type] : undefined;
  const serviceNames = Object.fromEntries(services.map((s) => [s.id, s.name]));

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="space-y-6">
        <Stepper current={0} />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Run a test</h1>
          <p className="mt-2 text-pretty text-muted">
            Pick a service and an address type. You&apos;ll get a fresh, throwaway address; send the smallest amount of {unit} the service
            allows, and the scanner records which pool it lands in, with the txid and block.
          </p>
        </div>
      </div>

      {busy === BUSY_FRESH && (
        <p role="status" className="rounded-xl border border-line bg-surface-2 p-4 text-sm">
          {freshNote && preselected && type ? (
            <>
              <strong className="font-semibold">
                {serviceNames[preselected]} ({ADDRESS_TYPE_LABEL[type]}) {freshNote.href ? "was verified on" : "has a payment being checked since"}{" "}
                {freshNote.verifiedOn}
              </strong>
              , in block {freshNote.block}. Every test uses up an address for good, so it can be retested from {freshNote.opensOn}, or sooner if a
              network upgrade activates first.{" "}
              {freshNote.href && (
                <>
                  <Link href={freshNote.href} className="font-medium underline underline-offset-2">
                    See the proof
                  </Link>
                  .{" "}
                </>
              )}
              You can pick another address type or service.
            </>
          ) : (
            <>That service and address type was verified recently, so it can&apos;t be retested yet. Pick another address type or service.</>
          )}
        </p>
      )}
      {busy && busy !== BUSY_FRESH && (
        <p role="status" className="rounded-xl border border-line bg-surface-2 p-4 text-sm">
          {BUSY_TEXT[busy] ?? BUSY_TEXT[BUSY_PARAM.pool]}
          {network === "mainnet" && (
            <>
              {" "}
              You can try the whole flow on the{" "}
              <Link href="/testnet/test" className="font-medium underline underline-offset-2">
                testnet
              </Link>{" "}
              meanwhile.
            </>
          )}
        </p>
      )}

      <form action={createTest} className="space-y-6 rounded-xl border border-line bg-surface p-6 shadow-card">
        <input type="hidden" name="network" value={network} />
        <div className="space-y-2">
          <label htmlFor="serviceId" className="text-sm font-medium">
            Service
          </label>
          <select
            id="serviceId"
            name="serviceId"
            required
            defaultValue={preselected ?? ""}
            className="h-11 w-full rounded-lg border border-line-strong bg-surface px-4 text-sm"
          >
            <option value="" disabled>
              Choose a service…
            </option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {services.length === 0 && <p className="text-xs text-subtle">No services on this board yet.</p>}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Address type</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {ADDRESS_TYPES.map((t) => (
              <label
                key={t}
                className="flex cursor-pointer flex-col gap-1 rounded-lg border border-line p-4 has-[:checked]:border-accent-ink has-[:checked]:bg-surface-2 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-ink"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="radio"
                    name="addressType"
                    value={t}
                    defaultChecked={t === startType}
                    className="accent-[var(--accent-ink)]"
                  />
                  {ADDRESS_TYPE_LABEL[t]}
                </span>
                <span className="text-xs text-subtle">{ADDRESS_TYPE_HINT[t]}</span>
              </label>
            ))}
          </div>
          <p className="text-xs text-subtle">Sapling addresses aren&apos;t tested: since NU8, no new ZEC can enter the Sapling pool.</p>
        </fieldset>

        <div className="space-y-2">
          <label htmlFor="appVersion" className="text-sm font-medium">
            App version <span className="font-normal text-subtle">(optional)</span>
          </label>
          <input
            id="appVersion"
            name="appVersion"
            type="text"
            maxLength={APP_VERSION_MAX}
            pattern={APP_VERSION_HTML_PATTERN}
            title="Letters, numbers, spaces and . , ( ) _ + - only"
            autoComplete="off"
            aria-describedby="appVersionHint"
            className="h-11 w-full rounded-lg border border-line-strong bg-surface px-4 text-sm"
          />
          <p id="appVersionHint" className="text-xs text-subtle">
            The version you are testing, for example: 0.53.4, Android. Shown on the receipt as reported by you, so the service&apos;s team can tell
            which release was tested.
          </p>
        </div>

        {network === "mainnet" && <CooldownHint cooldowns={cooldownViews} labels={serviceNames} alreadyShown={freshNote ? `${preselected}|${type}` : undefined} />}

        <SubmitOnce
          label="Generate test address"
          busyLabel="Preparing your address…"
          className="inline-flex items-center gap-2 rounded-lg bg-btn px-4 py-2 text-sm font-medium text-btn-fg shadow-card transition-opacity duration-150 hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
        />
      </form>
      {depositsEnabled(network) && (
        <p className="text-sm text-muted">
          Want to know if a service accepts deposits from a shielded wallet?{" "}
          <Link href={`${basePath(network)}/test/deposit`} className="font-medium text-foreground underline underline-offset-2">
            Check a deposit
          </Link>
          .
        </p>
      )}
    </div>
  );
}

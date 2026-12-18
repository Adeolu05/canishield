import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { CopyButton } from "@/components/copy-button";
import { TryLiveList } from "@/components/try-live-list";
import { BRAND, CONTACT } from "@/lib/brand";
import { SITE_URL } from "@/lib/site";
import { VERDICT_MEANING, WALLET_LIST_FORMAT, type Verdict } from "@/lib/wallet-list";

const title = "Developers";
const description = `Show your users which exchanges can send ZEC privately. One small JSON file from ${BRAND.name}, free to use, no key, no tracking.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/developers" },
  openGraph: { title, description, images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

const LIST_URL = `${SITE_URL}/api/v1/services.json`;

const QUICKSTART = `// Download the whole list once, then filter on the device.
const res = await fetch("${LIST_URL}");
const { services } = await res.json();

const exchanges = services.filter((s) => s.kind === "exchange");
const sendsPrivately = exchanges.filter((s) => s.verdict === "private");
// e.g. show sendsPrivately on your Receive screen, each linking to s.url`;

const SAMPLE = `{
  "format": "${WALLET_LIST_FORMAT}",
  "source": { "name": "${BRAND.name}", "url": "${SITE_URL}", "docs": "${SITE_URL}/developers" },
  "generatedAt": "2026-12-17T21:00:00.000Z",
  "network": "mainnet",
  "verdicts": { "private": "…", "public_only": "…", "refused": "…", "no_proof": "…" },
  "services": [
    {
      "slug": "cake-wallet",
      "name": "Cake Wallet",
      "kind": "wallet",
      "verdict": "private",
      "pool": "ironwood",
      "lastChecked": "2026-12-17",
      "testedAfterNu8": true,
      "url": "${SITE_URL}/services/cake-wallet"
    }
  ],
  "license": { "name": "CC BY 4.0", "attribution": "${BRAND.compact}" }
}`;

const EMBED = `<iframe src="${SITE_URL}/embed/binance" title="Before you send shielded ZEC to Binance" width="100%" height="280" style="border:0;max-width:560px" loading="lazy"></iframe>`;

function Code({ code, label }: { code: string; label: string }) {
  return (
    <div className="relative">
      <pre tabIndex={0} className="overflow-x-auto rounded-xl border border-line bg-surface-2 p-4 pr-24 font-mono text-[13px] leading-6 text-foreground">
        <code>{code}</code>
      </pre>
      <div className="absolute right-2 top-2">
        <CopyButton value={code} label={label} />
      </div>
    </div>
  );
}

const ENDPOINTS: { path: string; what: string; best: string }[] = [
  { path: "/api/v1/services.json", what: "Every mainnet service with one plain verdict. Small.", best: "Wallets and apps (recommended)" },
  { path: "/api/services/{slug}", what: "One exchange or swap: its verdict, deposit result and exit reports, plus its embed link.", best: "Sites showing one exchange" },
  { path: "/embed/{slug}", what: "A ready-made \u201cBefore you send\u201d card for an iframe. Runs no script.", best: "Wikis, blogs, explorers" },
  { path: "/api/results.json", what: "The full evidence: every test, txid, report and listing.", best: "Research and mirrors" },
  { path: "/api/status.json", what: "Live open or paused ZEC deposits and withdrawals per exchange.", best: "Status widgets" },
  { path: "/status/feed.xml", what: "An Atom feed of pauses and reopenings.", best: "Feed readers, bots" },
];

const VERDICT_ORDER: Verdict[] = ["private", "public_only", "refused", "no_proof"];

export default function DevelopersPage() {
  return (
    <ProsePage
      eyebrow="Developers"
      title="Put the proof in your app"
      intro={
        <p>
          Show your users which exchanges can send ZEC privately, right where they need it. One small JSON file, free to use, no API key, no
          cookies, no tracking.
        </p>
      }
      updated="2026-12-17"
      sections={[
        {
          id: "quickstart",
          title: "Quick start",
          body: (
            <>
              <p>
                Fetch <a href="/api/v1/services.json" className="font-mono text-sm">/api/v1/services.json</a>, keep it for a few minutes, and
                filter it in your app:
              </p>
              <Code code={QUICKSTART} label="quick start code" />
              <p>
                The best place for it in a wallet: the Receive screen, under &ldquo;Withdrawing from an exchange?&rdquo;. That is the moment
                users find out, too late, that an exchange only pays transparent addresses.
              </p>
            </>
          ),
        },
        {
          id: "privacy",
          title: "Privacy: download the whole list",
          body: (
            <>
              <p>
                <strong>Please don&apos;t query one exchange at a time from a user&apos;s device.</strong> A request for one exchange tells the
                server, and anyone watching the network, which exchange that user is about to use. The full list is small: download all of it
                and look up on the device, so no request ever says who is interested in what.
              </p>
              <p>
                The list sets no cookies and takes no parameters. Responses are cached for 5 minutes, so polling more often than that only
                returns the same file.
              </p>
            </>
          ),
        },
        {
          id: "fields",
          title: "What each field means",
          body: (
            <>
              <ul>
                <li>
                  <strong>verdict:</strong> one of the four below.
                </li>
                <li>
                  <strong>pool:</strong> the best shielded pool a verified withdrawal landed in (<code>ironwood</code>, <code>orchard</code> or{" "}
                  <code>sapling</code>), or <code>null</code>.
                </li>
                <li>
                  <strong>lastChecked:</strong> the day of the newest on-chain or community evidence, or <code>null</code>.
                </li>
                <li>
                  <strong>testedAfterNu8:</strong> <code>true</code> when a verified payment landed at or after block 3,685,000.
                </li>
                <li>
                  <strong>url:</strong> the public page with the receipts. Link to it so users can check for themselves.
                </li>
              </ul>
              <div tabIndex={0} className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-2 text-xs text-subtle">
                    <tr>
                      <th scope="col" className="px-4 py-2 font-medium">
                        verdict
                      </th>
                      <th scope="col" className="px-4 py-2 font-medium">
                        Meaning
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {VERDICT_ORDER.map((v) => (
                      <tr key={v}>
                        <td className="whitespace-nowrap px-4 py-2 align-top font-mono text-[13px] text-foreground">{v}</td>
                        <td className="px-4 py-2 text-muted">{VERDICT_MEANING[v]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>A sample response:</p>
              <Code code={SAMPLE} label="sample response" />
              <TryLiveList />
            </>
          ),
        },
        {
          id: "embed",
          title: "No code? Embed the card",
          body: (
            <>
              <p>A ready-made &ldquo;Before you send&rdquo; card for any exchange or swap on the board. It runs no script and loads nothing from other sites. Add <code>?theme=dark</code> or <code>?theme=light</code> to fix its colours.</p>
              <Code code={EMBED} label="embed code" />
              <iframe
                src="/embed/binance"
                title="Preview: before you send shielded ZEC to Binance"
                width="100%"
                height="280"
                loading="lazy"
                className="max-w-[560px] rounded-xl border-0"
              />
            </>
          ),
        },
        {
          id: "endpoints",
          title: "All endpoints",
          body: (
            <div tabIndex={0} className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-2 text-xs text-subtle">
                  <tr>
                    <th scope="col" className="px-4 py-2 font-medium">
                      Path
                    </th>
                    <th scope="col" className="px-4 py-2 font-medium">
                      What it returns
                    </th>
                    <th scope="col" className="px-4 py-2 font-medium">
                      Best for
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {ENDPOINTS.map((e) => (
                    <tr key={e.path}>
                      <td className="whitespace-nowrap px-4 py-2 align-top font-mono text-[13px] text-foreground">{e.path}</td>
                      <td className="px-4 py-2 align-top text-muted">{e.what}</td>
                      <td className="px-4 py-2 align-top text-muted">{e.best}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
        {
          id: "stability",
          title: "Stability and licence",
          body: (
            <>
              <ul>
                <li>
                  Fields in <code>{WALLET_LIST_FORMAT}</code> won&apos;t be renamed or removed. New fields may be added, so ignore ones you
                  don&apos;t know.
                </li>
                <li>A breaking change would ship as a new version at a new path, announced on this page first.</li>
                <li>
                  The data is free to use under{" "}
                  <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noreferrer" target="_blank">
                    CC BY 4.0
                  </a>
                  : credit {BRAND.compact} and link to the service page. Read <Link href="/about#method">how each result is checked</Link>.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "contact",
          title: "Building something?",
          body: (
            <p>
              Tell us and we&apos;ll help, or prioritise testing the exchanges your users ask about. Message{" "}
              <a href={CONTACT.x.url} rel="noreferrer" target="_blank">
                {CONTACT.x.handle}
              </a>{" "}
              or open an issue on{" "}
              <a href={CONTACT.issues} rel="noreferrer" target="_blank">
                GitHub
              </a>
              .
            </p>
          ),
        },
      ]}
    />
  );
}

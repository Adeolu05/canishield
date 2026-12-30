import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { ProsePage } from "@/components/prose-page";
import { QrCode } from "@/components/qr";
import { BRAND, CONTACT } from "@/lib/brand";
import { zip321Uri } from "@/lib/present";
import { SUPPORT } from "@/lib/support";

const title = "Support";
const description = `Help keep ${BRAND.name} running with a shielded ZEC donation. Donations never change a result.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/support" },
  // Pages that set openGraph replace the root's, so name the site card again.
  openGraph: { title, description, images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

export default function SupportPage() {
  return (
    <ProsePage
      eyebrow="Support"
      title="Help keep the checks running"
      intro={
        <p>
          {BRAND.name} is free, open source and run by one person. If it saved you a bad withdrawal, you can chip in.
        </p>
      }
      updated={SUPPORT.asOf}
      sections={[
        {
          id: "donate",
          title: "Donate shielded ZEC",
          body: (
            <>
              <div className="flex flex-col gap-6 rounded-xl border border-line bg-surface p-6 shadow-card sm:flex-row sm:items-start">
                <div className="shrink-0 self-center rounded-xl border border-line bg-white p-2 sm:self-start">
                  <QrCode value={zip321Uri(SUPPORT.address)} label={`QR code for the ${BRAND.name} donation address`} />
                </div>
                <div className="min-w-0 flex-1 space-y-4">
                  <p className="hash rounded-lg bg-surface-2 p-4 text-sm text-foreground">{SUPPORT.address}</p>
                  <CopyButton value={SUPPORT.address} label="donation address" />
                  <p className="text-sm">
                    Any amount helps. The address takes shielded payments only. Sent from an Ironwood balance, both the amount and
                    your address stay private. From an older pool, the amount is public.
                  </p>
                </div>
              </div>
              <p>
                Check that the first and last characters match in your wallet before you send. A payment can&apos;t be undone.
              </p>
            </>
          ),
        },
        {
          id: "costs",
          title: "What it pays for",
          body: (
            <>
              <p>
                Hosting cost <strong>${SUPPORT.monthlyCostUsd.toFixed(2)}</strong> last month. That covers this site, the scanner that
                watches the chain, the database, and{" "}
                <a href={SUPPORT.linkable} rel="noreferrer" target="_blank">
                  Am I Linkable?
                </a>
                , a second free privacy tool by the same developer.
              </p>
              <p>Anything beyond that goes to test payments, exchange fees and time spent re-testing after network upgrades.</p>
            </>
          ),
        },
        {
          id: "independence",
          title: "Donations never change a result",
          body: (
            <>
              <p>
                Nobody can pay to be listed, tested sooner or shown in a better light. Results come from payments on the chain and
                reviewed reports, and every verified one has a receipt you can check yourself.
              </p>
              <p>
                Shielded donations are private, so we usually can&apos;t tell who sent one. You can read{" "}
                <Link href="/about#method">how each test works</Link>.
              </p>
            </>
          ),
        },
        {
          id: "other-ways",
          title: "Other ways to help",
          body: (
            <ul>
              <li>
                <Link href="/test">Run a test</Link> on a service that has no result yet.
              </li>
              <li>
                <Link href="/report/outcome">Report what happened</Link> when you sent shielded ZEC to a service.
              </li>
              <li>
                <a href={CONTACT.issues} rel="noreferrer" target="_blank">
                  Open an issue on GitHub
                </a>{" "}
                if something is wrong or out of date.
              </li>
            </ul>
          ),
        },
      ]}
    />
  );
}

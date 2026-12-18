import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";
import { BRAND, CONTACT } from "@/lib/brand";

const title = "Privacy";
const description = `What ${BRAND.name} stores, what it publishes, and what it never collects. No accounts, no ads, no tracking.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/privacy" },
  // Pages that set openGraph replace the root's, so name the site card again.
  openGraph: { title, description, images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

export default function PrivacyPage() {
  return (
    <ProsePage
      eyebrow="Privacy"
      title="A privacy tool should collect almost nothing"
      intro={<p>No accounts, no ads, no analytics and no tracking cookies. Here is everything the site does keep, and why.</p>}
      updated="2026-12-17"
      sections={[
        {
          id: "never",
          title: "What we never collect",
          body: (
            <ul>
              <li>Seed phrases, passwords or spending keys. We will never ask for them.</li>
              <li>Your name, email or exchange account details. There is no sign-up.</li>
              <li>Analytics, ad trackers or third-party scripts. The site loads nothing from other domains.</li>
            </ul>
          ),
        },
        {
          id: "public",
          title: "What is public by design",
          body: (
            <>
              <p>The point of the site is a public record, so these are published:</p>
              <ul>
                <li>
                  <strong>Test results:</strong> the service, the address type, the transaction id, the block, the pool and the viewing key of
                  the one-time test address.
                </li>
                <li>
                  <strong>Reviewed reports:</strong> what you submit about a service, once reviewed. Don&apos;t include anything personal.
                </li>
                <li>
                  <strong>Form-check screenshots:</strong> published with location and other photo metadata removed. Crop out balances,
                  emails and account numbers before you upload.
                </li>
              </ul>
              <p>
                Screenshot links sent with a deposit check are seen only by the maintainer and deleted after review.
              </p>
            </>
          ),
        },
        {
          id: "cookies",
          title: "Cookies and browser storage",
          body: (
            <>
              <p>Only functional ones, never for tracking:</p>
              <ul>
                <li>
                  <strong>Test cookie:</strong> proves your browser started a test, so only you can add its withdrawal time or mark it as
                  refused. Lasts up to 7 days.
                </li>
                <li>
                  <strong>Open tests cookie:</strong> sends you back to a test you already started instead of creating a duplicate. Lasts 3
                  days.
                </li>
                <li>
                  <strong>Reporter cookie:</strong> a random token, stored on our side only as a hash, so one browser can&apos;t report the
                  same service twice within 30 days. Lasts up to 180 days.
                </li>
                <li>
                  <strong>Theme:</strong> your light or dark choice, kept in your own browser.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "limits",
          title: "Limits on new tests",
          body: (
            <p>
              Every test uses up a one-time address for good, so we limit how many tests one visitor can start. For that we keep a keyed,
              one-way hash of your network address (for IPv6, of its /64 block), never the address itself, next to the test. It is deleted
              after 24 hours and is never published.
            </p>
          ),
        },
        {
          id: "hosting",
          title: "Hosting",
          body: (
            <p>
              The site runs on Vercel, and the scanner and database run on Railway. Like any web host, they keep standard request logs, such as
              IP addresses, to run and protect the service. We don&apos;t use those logs to identify anyone.
            </p>
          ),
        },
        {
          id: "removal",
          title: "Removal requests",
          body: (
            <p>
              Submitted something you want taken down? Message{" "}
              <a href={CONTACT.x.url} rel="noreferrer" target="_blank">
                {CONTACT.x.handle}
              </a>{" "}
              or open an issue on{" "}
              <a href={CONTACT.issues} rel="noreferrer" target="_blank">
                GitHub
              </a>{" "}
              (don&apos;t post personal details in a public issue).
            </p>
          ),
        },
      ]}
    />
  );
}

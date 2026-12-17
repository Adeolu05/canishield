import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";
import { BRAND, CONTACT } from "@/lib/brand";

const title = "Terms of use";
const description = `The ground rules for using ${BRAND.name}: what the results are, what they are not, and how you may reuse them.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/terms" },
  // Pages that set openGraph replace the root's, so name the site card again.
  openGraph: { title, description, images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

export default function TermsPage() {
  return (
    <ProsePage
      eyebrow="Terms"
      title="Terms of use"
      intro={<p>Short version: the results are a record of what we saw, not a promise about tomorrow. Check before you send.</p>}
      updated="2026-12-17"
      sections={[
        {
          id: "what",
          title: "What the results are",
          body: (
            <>
              <p>
                Each result records what a service did at the time it was checked. Services change their apps, networks and rules without
                notice, so a result can go out of date. Always look at its date and how it was checked.
              </p>
              <p>
                Nothing here is financial, legal or tax advice. You decide where to send your money, and you carry the risk of that choice.
              </p>
            </>
          ),
        },
        {
          id: "funds",
          title: "Your funds",
          body: (
            <ul>
              <li>We never hold your money and never ask for your seed phrase or keys.</li>
              <li>If you run a test, send the smallest amount the service allows. Test funds aren&apos;t returned.</li>
              <li>Anyone asking for your seed phrase in our name is a scammer.</li>
            </ul>
          ),
        },
        {
          id: "reports",
          title: "If you submit a report",
          body: (
            <ul>
              <li>Report only what you saw yourself, and only share screenshots you are allowed to share.</li>
              <li>Leave out personal details: names, emails, balances, account numbers.</li>
              <li>We review reports and may edit, decline or remove any of them.</li>
              <li>Published reports are shared under CC BY 4.0, like the rest of the results.</li>
            </ul>
          ),
        },
        {
          id: "reuse",
          title: "Reusing the data",
          body: (
            <p>
              Results are free to reuse under{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noreferrer" target="_blank">
                CC BY 4.0
              </a>
              : credit {BRAND.compact} and link back. Listings adapted from the ZecHub Wiki stay under CC BY-SA 4.0. The code is MIT.
            </p>
          ),
        },
        {
          id: "warranty",
          title: "No warranty",
          body: (
            <p>
              The site is provided as is, without warranty of any kind. To the extent the law allows, {BRAND.compact} and its maintainer are not
              liable for losses from using it or from relying on its results.
            </p>
          ),
        },
        {
          id: "names",
          title: "Names and logos",
          body: (
            <p>
              {BRAND.name} is independent and not affiliated with the services listed. Their names and logos belong to their owners and are
              used only to identify them.
            </p>
          ),
        },
        {
          id: "contact",
          title: "Contact",
          body: (
            <p>
              Questions about these terms: message{" "}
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

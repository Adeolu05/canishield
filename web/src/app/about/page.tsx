import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";
import { BRAND, CONTACT } from "@/lib/brand";
import { STALE_AFTER_DAYS } from "@/lib/evidence";

const title = "About and method";
const description = `What ${BRAND.name} is, who runs it, and exactly how each result is checked before it goes on the board.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/about" },
  openGraph: { title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function AboutPage() {
  return (
    <ProsePage
      eyebrow="About"
      title="Proof, not promises"
      intro={
        <p>
          {BRAND.name} answers one question: can this exchange or wallet send ZEC privately? Every answer shows how it was checked, so you
          never have to take our word for it.
        </p>
      }
      updated="2026-12-30"
      sections={[
        {
          id: "why",
          title: "Why it exists",
          body: (
            <>
              <p>
                Zcash can hide who paid whom and how much. That only helps if the money stays private. Some services can only send to public
                addresses, and their own help pages are often vague or out of date.
              </p>
              <p>
                So we check with real payments. Before you move your ZEC, you can see what a service actually did, when, and the receipt for it.
              </p>
            </>
          ),
        },
        {
          id: "method",
          title: "How a test works",
          body: (
            <ol>
              <li>
                <strong>A fresh address.</strong> Each test gets a brand-new address of the type being tested, used once. Its keys are made on
                an offline machine. The server only holds a read-only viewing key, so it can see payments but never spend them.
              </li>
              <li>
                <strong>A real withdrawal.</strong> A tester withdraws a small amount from the service to that address, the same way any user
                would.
              </li>
              <li>
                <strong>The scanner checks the chain.</strong> It finds the payment and records which pool it landed in: shielded (private) or
                transparent (public).
              </li>
              <li>
                <strong>Double-checked.</strong> On Mainnet a result is marked verified only after 10 confirmations and an
                independent block explorer check.
              </li>
              <li>
                <strong>New results are reviewed.</strong> A payment proves money reached the address, not who sent it. So on Mainnet, a
                result that would change what the board says about a service (its first result, a different answer, or its first after a
                network upgrade) is checked by a maintainer before it counts. Repeats of what the board already shows go straight on.
              </li>
              <li>
                <strong>Retests wait 30 days.</strong> Every Mainnet test uses up an address for good, so the same service and address type
                is tested again 30 days after its last verified result, or sooner when a network upgrade activates, the moment shielded
                sending is most likely to break.
              </li>
              <li>
                <strong>The receipt is published.</strong> The transaction id and the viewing key go on the test page, so anyone can check it
                again.
              </li>
            </ol>
          ),
        },
        {
          id: "evidence",
          title: "How sure is each answer?",
          body: (
            <>
              <p>Every result carries a label for how it was made, strongest first:</p>
              <ul>
                <li>
                  <strong>On-chain verified:</strong> a real payment we found and checked ourselves.
                </li>
                <li>
                  <strong>Community reported:</strong> a payment or a withdrawal-form check someone else made. Each one shows whether it has been reviewed yet.
                </li>
                <li>
                  <strong>Source-checked:</strong> read from a wallet&apos;s code. Not a payment.
                </li>
                <li>
                  <strong>The service&apos;s own rule:</strong> what an exchange or wallet says on its own site, with the link and the day we read it. Not a
                  test, so it never counts as one.
                </li>
                <li>
                  <strong>Unverified listing:</strong> someone else&apos;s claim, such as the ZecHub Wiki. Shown, but never counted as tested.
                </li>
              </ul>
              <p>Results older than {STALE_AFTER_DAYS} days are marked stale, because services change.</p>
            </>
          ),
        },
        {
          id: "who",
          title: "Who runs it",
          body: (
            <>
              <p>
                {BRAND.name} is built and maintained by David Peluola, an independent developer. It is not affiliated with, paid by or
                sponsored by any exchange or wallet on the board. Running costs are paid by David and by{" "}
                <a href="/support">donations</a>, which never change a result.
              </p>
              <p>
                The code is open source (MIT) on{" "}
                <a href={CONTACT.repo} rel="noreferrer" target="_blank">
                  GitHub
                </a>
                . The results are free to reuse under CC BY 4.0, and the full data is at{" "}
                <a href="/api/results.json" className="font-mono text-sm">
                  /api/results.json
                </a>
                .
              </p>
            </>
          ),
        },
        {
          id: "corrections",
          title: "Corrections",
          body: (
            <p>
              Think a result is wrong or out of date? Open an issue on{" "}
              <a href={CONTACT.issues} rel="noreferrer" target="_blank">
                GitHub
              </a>{" "}
              or message{" "}
              <a href={CONTACT.x.url} rel="noreferrer" target="_blank">
                {CONTACT.x.handle}
              </a>
              . We re-test, and fix or remove what doesn&apos;t hold up.
            </p>
          ),
        },
      ]}
    />
  );
}

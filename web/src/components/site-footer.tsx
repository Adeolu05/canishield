import Link from "next/link";
import { Wordmark } from "./logo";
import { BRAND, CONTACT } from "@/lib/brand";

const COLUMNS: { title: string; links: { href: string; label: string; external?: boolean }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/", label: "Board" },
      { href: "/status", label: "Exchange status" },
      { href: "/nu8", label: "NU8 guide" },
      { href: "/sapling", label: "Moving out of Sapling" },
      { href: "/nu7", label: "NU7 guide" },
      { href: "/testnet", label: "Testnet" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/about", label: "About and method" },
      { href: "/report/outcome", label: "Report an outcome" },
      { href: "/developers", label: "Developers and API" },
      { href: "/support", label: "Support" },
      { href: CONTACT.repo, label: "Source code", external: true },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
  {
    title: "Contact",
    links: [
      { href: CONTACT.x.url, label: `X ${CONTACT.x.handle}`, external: true },
      { href: CONTACT.issues, label: "GitHub issues", external: true },
    ],
  },
];

const link = "text-muted transition-colors duration-150 hover:text-foreground";
const fine = "underline underline-offset-2 hover:text-foreground";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))]">
          <div className="space-y-3">
            <Link href="/" aria-label={`${BRAND.compact} home`} className="inline-block rounded-md">
              <Wordmark />
            </Link>
            <p className="max-w-xs text-sm text-muted">Real withdrawals, public receipts. Check a service before you send your ZEC.</p>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="space-y-3 text-sm">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-subtle">{col.title}</h2>
              <ul className="space-y-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    {l.external ? (
                      <a href={l.href} className={link} rel="noreferrer" target="_blank">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className={link}>
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 space-y-2 border-t border-line pt-6 text-xs leading-5 text-subtle">
          <p>
            Results (verified tests and community reports) are licensed{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/" className={fine} rel="license noreferrer" target="_blank">
              CC BY 4.0
            </a>
            . Unverified listings are adapted from the ZecHub Wiki (ZecHub contributors) and stay under{" "}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" className={fine} rel="license noreferrer" target="_blank">
              CC BY-SA 4.0
            </a>
            . The code is MIT.
          </p>
          <p>
            Claims marked &ldquo;per community research (orb)&rdquo;:{" "}
            <a href="https://x.com/ArtofOrb" className={fine} rel="noreferrer" target="_blank">
              community research by orb
            </a>{" "}
            ·{" "}
            <a href="https://zec-os.com" className={fine} rel="noreferrer" target="_blank">
              zec-os.com
            </a>
            , read from official pages. The tex1 table marked &ldquo;Source-checked by Cryppit&rdquo;:{" "}
            <a href="https://x.com/CryppitHQ" className={fine} rel="noreferrer" target="_blank">
              research by Cryppit
            </a>
            , under CC BY 4.0, read from wallet code. Neither is tested by {BRAND.compact}.
          </p>
          <p>{BRAND.name} is independent and not affiliated with the services listed. Names and logos belong to their owners.</p>
          <p>
            Built by David Peluola ·{" "}
            <a href={CONTACT.x.url} className={fine} rel="me noreferrer" target="_blank">
              X {CONTACT.x.handle}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

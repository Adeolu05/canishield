import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { InlineScript } from "@/components/inline-script";
import { THEME_INIT_SCRIPT } from "@/components/theme-toggle";
import { NEW_HERE_INIT_SCRIPT } from "@/components/new-here";
import { SITE_URL } from "@/lib/site";
import { BRAND, CONTACT } from "@/lib/brand";
import { canCreateTests } from "@/lib/network";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});


export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: BRAND.name, template: `%s · ${BRAND.compact}` },
  description: BRAND.description,
  applicationName: BRAND.name,
  openGraph: { siteName: BRAND.name, type: "website" },
  twitter: { card: "summary_large_image" },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${BRAND.url}/#website`,
      url: BRAND.url,
      name: BRAND.name,
      description: BRAND.description,
      inLanguage: "en",
      publisher: { "@id": `${BRAND.url}/#maintainer` },
    },
    {
      "@type": "Person",
      "@id": `${BRAND.url}/#maintainer`,
      name: "David Peluola",
      url: CONTACT.x.url,
      sameAs: [CONTACT.x.url, "https://github.com/Adeolu05"],
    },
  ],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Applies a saved light/dark choice before first paint (no flash). */}
        <InlineScript html={THEME_INIT_SCRIPT} />
        {/* Hides the "New to Zcash?" chip before first paint for anyone who dismissed it. */}
        <InlineScript html={NEW_HERE_INIT_SCRIPT} />
        {/* Tells search engines and AI what the site is and who runs it. Static data, "<" escaped as the Next.js guide advises. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-btn px-4 py-2 text-sm text-btn-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          Skip to content
        </a>
        <SiteHeader mainnetTests={canCreateTests("mainnet")} />
        {/* Full-bleed backgrounds inside main use 100vw; clip them here (not on body,
            which would hand the overflow to the viewport) so nothing scrolls sideways.
            At least a screen tall (minus the header), so the footer starts below the fold
            and never jumps down while streamed content arrives. */}
        <div className="min-h-[calc(100svh-3.5rem)] flex-1 overflow-x-clip">
          <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
            {children}
          </main>
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}

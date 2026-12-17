"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Wordmark } from "./logo";
import { BRAND } from "@/lib/brand";
import { ScannerPill } from "./scanner-pill";
import { ThemeToggle } from "./theme-toggle";
import { CommandPalette } from "./command-palette";

// Board stays highlighted on mainnet service pages, Testnet on testnet ones.
// On phones the tabs scroll sideways, and the current one is scrolled into view.
const NAV = [
  { href: "/", label: "Board", match: (p: string) => p === "/" || p.startsWith("/services/") },
  { href: "/status", label: "Status", match: (p: string) => p === "/status" },
  { href: "/nu8", label: "NU8", match: (p: string) => p === "/nu8" },
  { href: "/nu7", label: "NU7", match: (p: string) => p === "/nu7" },
  { href: "/testnet", label: "Testnet", match: (p: string) => p.startsWith("/testnet") },
  { href: "/about", label: "About", match: (p: string) => p === "/about" },
  { href: "/api/results.json", label: "API", match: () => false },
];

export function SiteHeader({ mainnetTests }: { mainnetTests: boolean }) {
  const pathname = usePathname() ?? "/";
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = nav.current;
    const active = el?.querySelector<HTMLElement>("[aria-current]");
    if (!el || !active || el.scrollWidth <= el.clientWidth) return;
    // centre the current tab, measured against the nav itself (offsetLeft counts from the
    // header, which pushed the tab off the left edge); only the nav scrolls, never the page
    const left = active.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft;
    el.scrollLeft = left - (el.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:gap-8 sm:px-6">
        <Link href="/" aria-label={`${BRAND.compact} home`} className="shrink-0 rounded-md">
          <Wordmark />
        </Link>
        <nav
          ref={nav}
          aria-label="Main"
          className="flex min-w-0 items-center gap-1 text-sm max-sm:flex-1 max-sm:overflow-x-auto max-sm:pr-8 max-sm:[mask-image:linear-gradient(90deg,#000_80%,transparent)] max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden"
        >
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? (pathname === item.href ? "page" : "true") : undefined}
                className={`relative shrink-0 whitespace-nowrap rounded-md px-2 py-1 transition-colors duration-150 ${
                  active ? "text-foreground max-sm:bg-surface-2" : "text-muted hover:text-foreground"
                }`}
              >
                {item.label}
                {/* the scrolling nav on phones would clip this line, so phones mark the tab with a fill instead */}
                {active && <span aria-hidden="true" className="absolute inset-x-2 -bottom-[15px] h-0.5 rounded-full bg-accent max-sm:hidden" />}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <ScannerPill />
          <CommandPalette mainnetTests={mainnetTests} />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, X } from "lucide-react";
import { Wordmark } from "./logo";
import { BRAND } from "@/lib/brand";
import { ScannerPill } from "./scanner-pill";
import { ThemeToggle } from "./theme-toggle";
import { CommandPalette } from "./command-palette";

type NavItem = {
  href: string;
  label: string;
  hint?: string;
  match: (p: string) => boolean;
};

// Board stays highlighted on mainnet service pages, Testnet on testnet ones.
const NAV: NavItem[] = [
  {
    href: "/",
    label: "Board",
    hint: "Which services send ZEC privately",
    match: (p) => p === "/" || p.startsWith("/services/"),
  },
  {
    href: "/status",
    label: "Status",
    hint: "Can I move ZEC right now?",
    match: (p) => p === "/status",
  },
  {
    href: "/nu8",
    label: "NU8",
    hint: "What the upgrade changed",
    match: (p) => p === "/nu8",
  },
  {
    href: "/sapling",
    label: "Sapling",
    hint: "Move ZEC out of the Sapling pool",
    match: (p) => p === "/sapling",
  },
  {
    href: "/testnet",
    label: "Testnet",
    hint: "Practice a test without real ZEC",
    match: (p) => p.startsWith("/testnet"),
  },
  {
    href: "/about",
    label: "About",
    hint: "Who runs this and how tests work",
    match: (p) => p === "/about",
  },
  {
    href: "/developers",
    label: "Developers",
    hint: "Put the results in your app",
    match: (p) => p === "/developers",
  },
];

// Only in the phone menu (and the footer): kept off the desktop bar to keep it short.
const MORE: NavItem[] = [
  { href: "/nu7", label: "NU7 guide", match: (p) => p === "/nu7" },
  {
    href: "/report/outcome",
    label: "Report an outcome",
    match: (p) => p.startsWith("/report/outcome"),
  },
  { href: "/privacy", label: "Privacy", match: (p) => p === "/privacy" },
  { href: "/terms", label: "Terms", match: (p) => p === "/terms" },
];

const current = (item: NavItem, pathname: string) => (item.match(pathname) ? (pathname === item.href ? "page" : "true") : undefined);

/** Phones and tablets: a full-height sheet under the header with every page, big enough to tap. */
function MobileMenu({ pathname, mainnetTests }: { pathname: string; mainnetTests: boolean }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const id = useId();

  // Close when the page changes (a link was followed).
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden"; // no page scroll behind the sheet
    sheet.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !sheet.current) return;
      // Keep Tab inside the sheet and the toggle while it is open.
      const items = [button.current, ...sheet.current.querySelectorAll<HTMLElement>("a,button")].filter(Boolean) as HTMLElement[];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const testHref = mainnetTests ? "/test" : "/testnet/test";
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="grid size-9 place-items-center rounded-lg border border-line text-foreground transition-colors duration-150 hover:bg-surface-2 lg:hidden"
      >
        {open ? <X aria-hidden="true" className="size-4" /> : <Menu aria-hidden="true" className="size-4" />}
      </button>
      {/* Portalled to <body>: the header's backdrop blur would otherwise trap a fixed sheet inside the header. */}
      {open &&
        createPortal(
          <div
            ref={sheet}
            id={id}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-x-0 bottom-0 top-14 z-40 overflow-y-auto border-t border-line bg-background lg:hidden"
          >
            <nav aria-label="Main" className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
              <ul className="divide-y divide-line">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current(item, pathname)}
                      className="flex min-h-14 flex-col justify-center py-2 aria-[current]:text-accent-ink"
                    >
                      <span className="text-lg font-semibold tracking-tight">{item.label}</span>
                      {item.hint && <span className="text-sm text-subtle">{item.hint}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={testHref}
                className="mt-6 flex h-12 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-[#18181b] transition-[filter] duration-150 hover:brightness-105"
              >
                {mainnetTests ? "Run a test" : "Try a test on testnet"}
              </Link>
              <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                {MORE.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current(item, pathname)}
                      className="flex min-h-11 items-center text-muted transition-colors duration-150 hover:text-foreground aria-[current]:text-foreground"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>,
          document.body,
        )}
    </>
  );
}

export function SiteHeader({ mainnetTests }: { mainnetTests: boolean }) {
  const pathname = usePathname() ?? "/";
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:gap-8">
        <Link href="/" aria-label={`${BRAND.compact} home`} className="shrink-0 rounded-md">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="hidden min-w-0 items-center gap-1 text-sm lg:flex">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={current(item, pathname)}
                className={`relative shrink-0 whitespace-nowrap rounded-md px-2 py-1 transition-colors duration-150 ${
                  active ? "text-foreground" : "text-muted hover:text-foreground"
                }`}
              >
                {item.label}
                {active && <span aria-hidden="true" className="absolute inset-x-2 -bottom-[15px] h-0.5 rounded-full bg-accent" />}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <ScannerPill />
          <CommandPalette mainnetTests={mainnetTests} />
          <ThemeToggle />
          <MobileMenu pathname={pathname} mainnetTests={mainnetTests} />
        </div>
      </div>
    </header>
  );
}

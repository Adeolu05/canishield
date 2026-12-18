import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { NU8_MAINNET_HEIGHT } from "@/lib/nu8";

/** Homepage strip for NU8, live on Mainnet since block 3,685,000 (17 Dec 2026). */
export function Nu8Strip() {
  return (
    <Link
      href="/nu8"
      className="group flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-accent/40 bg-surface px-4 py-3 text-sm transition-colors duration-150 hover:border-accent"
    >
      <span className="inline-flex h-6 items-center rounded-full bg-accent px-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#18181b]">NU8</span>
      <span className="min-w-0 flex-1 text-muted">
        <span className="font-medium text-foreground">NU8 is live</span> since block{" "}
        <span className="tabular-nums">{NU8_MAINNET_HEIGHT.toLocaleString("en-US")}</span>.
        <span className="max-sm:hidden"> Results dated before it were tested before the upgrade.</span>
      </span>
      <span className="inline-flex items-center gap-1 font-medium text-accent-ink">
        What changed
        <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

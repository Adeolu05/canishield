// The wait before a test address exists (about 30 seconds). A QR-shaped field
// of gold dots breathes in a slow diagonal wave where the real QR will appear,
// two soft bars stand in for the address, and one short fact at a time says
// what happens next. It sits where the address will be, so the page does not
// jump when it arrives.
//
// Drawn on the server, moved by CSS only (globals.css, "Preparing address").
// The picture is decoration and hidden from screen readers; the facts are a
// plain list. With "reduce motion" the dots hold still and the facts show as a
// list, all at once.
import { SKETCH_SIZE, qrSketch } from "@/lib/qr-sketch";

/** Delay between one diagonal of dots and the next: the wave crosses the picture in about 3.6 s. */
const WAVE_STEP_MS = 90;
/** The last diagonal (bottom right corner). */
const LAST_BAND = 2 * (SKETCH_SIZE - 1);
/** Seconds each fact stays up. The zp-prep-fact keyframes assume four facts, a quarter of the cycle each. */
const FACT_SECONDS = 5;

export function PreparingAddress({ seed, unit }: { seed: string; unit: string }) {
  const dots = qrSketch(seed);
  const finders = dots.filter((d) => d.finder);
  // One group per diagonal, so the wave is about 40 animations and not one per dot. It runs from the top left to the bottom right.
  const diagonals = new Map<number, typeof dots>();
  for (const d of dots) {
    if (d.finder) continue;
    const band = diagonals.get(d.x + d.y) ?? [];
    band.push(d);
    diagonals.set(d.x + d.y, band);
  }
  const facts = [
    "This address is brand new. It is used for this one test and never again.",
    `Send the smallest amount of ${unit} the service allows. Test funds aren't returned.`,
    "When your payment lands, its txid, its block and a viewing key are published, so anyone can check it.",
    "You'll have 48 hours to send. This page keeps watching by itself.",
  ];

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <div className="shrink-0 self-center rounded-xl border border-line bg-surface-2 p-3 text-accent-ink">
        <svg aria-hidden="true" viewBox={`0 0 ${SKETCH_SIZE} ${SKETCH_SIZE}`} width={132} height={132} className="block">
          <g className="zp-prep-finder" fill="currentColor">
            {finders.map((d) => (
              <circle key={`${d.x}-${d.y}`} cx={d.x + 0.5} cy={d.y + 0.5} r={0.36} />
            ))}
          </g>
          {[...diagonals.entries()].map(([band, group]) => (
            <g key={band} className="zp-prep-dot" fill="currentColor" style={{ animationDelay: `${-(LAST_BAND - band) * WAVE_STEP_MS}ms` }}>
              {group.map((d) => (
                <circle key={`${d.x}-${d.y}`} cx={d.x + 0.5} cy={d.y + 0.5} r={0.36} />
              ))}
            </g>
          ))}
        </svg>
      </div>
      <div className="min-w-0 flex-1 space-y-4">
        <div className="space-y-2" aria-hidden="true">
          <div className="zp-prep-bar h-3 rounded-full bg-surface-2" />
          <div className="zp-prep-bar h-3 w-3/5 rounded-full bg-surface-2" style={{ animationDelay: "-700ms" }} />
        </div>
        <ul className="zp-prep-facts text-sm text-muted">
          {facts.map((fact, i) => (
            <li key={fact} style={{ animationDelay: `${i * FACT_SECONDS}s` }}>
              {fact}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

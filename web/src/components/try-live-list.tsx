"use client";

// Developers page: load the real /api/v1/services.json in the browser and show
// it next to the sample, with what came back (status, size, time, verdicts).
import { useState } from "react";
import { CopyButton } from "./copy-button";

type Result =
  | { kind: "ok"; status: number; ms: number; bytes: number; count: number; generatedAt: string | null; verdicts: [string, number][]; pretty: string }
  | { kind: "error"; message: string };

const PATH = "/api/v1/services.json";
const ORDER = ["private", "public_only", "refused", "no_proof"];

function size(bytes: number) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

export function TryLiveList() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function load() {
    setBusy(true);
    const start = performance.now();
    try {
      const res = await fetch(PATH, { headers: { accept: "application/json" } });
      const text = await res.text();
      const ms = Math.round(performance.now() - start);
      if (!res.ok) {
        setResult({ kind: "error", message: `The list answered HTTP ${res.status}. Try again in a moment.` });
        return;
      }
      const data = JSON.parse(text) as { generatedAt?: string; services?: { verdict?: string }[] };
      const services = Array.isArray(data.services) ? data.services : [];
      const counts = new Map<string, number>();
      for (const s of services) if (s.verdict) counts.set(s.verdict, (counts.get(s.verdict) ?? 0) + 1);
      setResult({
        kind: "ok",
        status: res.status,
        ms,
        bytes: new TextEncoder().encode(text).length,
        count: services.length,
        generatedAt: typeof data.generatedAt === "string" ? data.generatedAt : null,
        verdicts: ORDER.filter((v) => counts.has(v)).map((v) => [v, counts.get(v)!]),
        pretty: JSON.stringify(data, null, 2),
      });
    } catch {
      setResult({ kind: "error", message: "Couldn't load the list. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-sm font-medium text-foreground">Try it: the live list, right now</p>
        <button
          type="button"
          onClick={load}
          disabled={busy}
          className="inline-flex min-h-9 items-center rounded-lg bg-foreground px-3 text-sm font-medium text-background transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
        >
          {busy ? "Loading…" : result ? "Load again" : "Load the live list"}
        </button>
      </div>

      <div aria-live="polite" className="mt-3 space-y-3">
        {result?.kind === "error" && <p className="text-sm text-bad">{result.message}</p>}
        {result?.kind === "ok" && (
          <>
            <p className="font-mono text-xs text-muted">
              <span className="text-ok">{result.status} OK</span> · {result.count} services · {size(result.bytes)} · {result.ms} ms
              {result.generatedAt && <> · made {new Date(result.generatedAt).toISOString().slice(0, 16).replace("T", " ")} UTC</>}
            </p>
            {result.verdicts.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {result.verdicts.map(([v, n]) => (
                  <span key={v} className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-xs text-foreground">
                    {v} <span className="text-muted">{n}</span>
                  </span>
                ))}
              </div>
            )}
            <div className="relative">
              <pre
                tabIndex={0}
                aria-label="Live response"
                className="max-h-96 overflow-auto rounded-lg border border-line bg-surface-2 p-4 pr-24 font-mono text-[13px] leading-6 text-foreground"
              >
                <code>{result.pretty}</code>
              </pre>
              <div className="absolute right-2 top-2">
                <CopyButton value={result.pretty} label="live response" />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

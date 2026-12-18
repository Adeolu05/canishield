"use client";

// Test form: says straight away when the chosen service and address type was
// verified recently and can't be retested yet, before anyone presses the button.
// The server refuses it either way (see createTest); this only saves a round trip.
import { useEffect, useRef, useState } from "react";

export interface CooldownView {
  verifiedOn: string;
  opensOn: string;
  block: string;
  /** null while the result is still being confirmed or reviewed. */
  href: string | null;
}

export function CooldownHint({
  cooldowns,
  labels,
  alreadyShown,
}: {
  cooldowns: Record<string, Record<string, CooldownView>>;
  labels: Record<string, string>;
  /** "serviceId|type" the page already explains above the form (after a refused submit). */
  alreadyShown?: string;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const [pick, setPick] = useState<{ service: string; type: string } | null>(null);

  useEffect(() => {
    const form = anchor.current?.closest("form");
    if (!form) return;
    const read = () => {
      const data = new FormData(form);
      setPick({ service: String(data.get("serviceId") ?? ""), type: String(data.get("addressType") ?? "") });
    };
    read();
    form.addEventListener("change", read);
    return () => form.removeEventListener("change", read);
  }, []);

  const cd = pick && `${pick.service}|${pick.type}` !== alreadyShown ? cooldowns[pick.service]?.[pick.type] : undefined;
  const serviceName = pick ? labels[pick.service] : undefined;
  return (
    <div ref={anchor} role="status" aria-live="polite">
      {cd && pick && (
        <p className="rounded-lg border border-line bg-surface-2 p-3 text-sm text-muted">
          <strong className="font-semibold text-foreground">{cd.href ? "Already verified recently." : "Already being checked."}</strong>{" "}
          {serviceName} with this address type {cd.href ? "was verified" : "has a payment being checked since"} {cd.verifiedOn} (block{" "}
          {cd.block}). To save test addresses it can be retested from {cd.opensOn}, or sooner if a network upgrade activates first.{" "}
          {cd.href && (
            <>
              <a href={cd.href} className="font-medium text-foreground underline underline-offset-2">
                See the proof
              </a>
              .{" "}
            </>
          )}
          You can pick another address type or service.
        </p>
      )}
    </div>
  );
}

"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};
const parts = { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" } as const;

/**
 * A moment in the reader's own time zone, like "Tue 16 Dec, 14:05 WAT". The server
 * doesn't know the reader's zone, so it renders the time in UTC and the browser
 * swaps in local time after hydration.
 */
export function LocalTime({ ms }: { ms: number }) {
  const local = useSyncExternalStore(noSubscribe, () => true, () => false);
  const text = new Intl.DateTimeFormat(local ? undefined : "en-GB", {
    ...parts,
    timeZone: local ? undefined : "UTC",
    timeZoneName: "short",
  }).format(ms);
  return (
    <time dateTime={new Date(ms).toISOString()}>
      {text}
    </time>
  );
}

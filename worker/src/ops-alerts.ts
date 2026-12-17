// Alerts to the operator when the scanner needs a human: a problem that has
// lasted a while (failed cycles, no endpoint, scan errors), test keys running
// low, or an explorer that disagrees with a payment. Sent with the same
// Telegram bot as the status alerts (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID);
// without it they are only logged, prefixed "ALERT".
//
// A dead worker can't report itself: point an uptime monitor at /api/health.
import { sendTelegram, telegramConfig } from "./telegram";
import type { Fetch } from "./explorer";

/**
 * Remembers when each problem started. A problem alerts once, after it has
 * lasted `holdMs`, and says so again when it clears. Pure, for tests.
 */
export class Watch {
  private readonly since = new Map<string, number>();
  private readonly alerted = new Set<string>();

  constructor(private readonly holdMs: number) {}

  observe(key: string, bad: boolean, now: number): "alert" | "recovered" | null {
    if (!bad) {
      this.since.delete(key);
      if (!this.alerted.delete(key)) return null;
      return "recovered";
    }
    const start = this.since.get(key) ?? now;
    this.since.set(key, start);
    if (this.alerted.has(key) || now - start < this.holdMs) return null;
    this.alerted.add(key);
    return "alert";
  }

  /** After a failed send: alert again on the next bad observation. */
  forget(key: string) {
    this.alerted.delete(key);
  }
}

/** Below this many unused mainnet keys, say so before testers start seeing "no address free". */
export const LOW_KEYS = 10;
/** How long a problem lasts before it is worth a message (about 10 cycles). */
export const HOLD_MS = 5 * 60_000;

export class OpsAlerts {
  private readonly lasting = new Watch(HOLD_MS);
  private readonly instant = new Watch(0);

  constructor(
    private readonly network: string,
    private readonly env: Record<string, string | undefined> = process.env,
    private readonly fetchFn: Fetch = fetch,
  ) {}

  /** A problem that only matters if it lasts. `detail` goes in the message; keep secrets out of it. */
  async lastingProblem(key: string, bad: boolean, problem: string, detail?: string) {
    await this.report(this.lasting, key, bad, problem, detail);
  }

  /** A problem worth a message the first time it is seen. */
  async problem(key: string, bad: boolean, problem: string, detail?: string) {
    await this.report(this.instant, key, bad, problem, detail);
  }

  private async report(watch: Watch, key: string, bad: boolean, problem: string, detail?: string) {
    const full = `${this.network}:${key}`;
    const change = watch.observe(full, bad, Date.now());
    if (!change) return;
    const text =
      change === "alert"
        ? [`CanIShield ${this.network}: ${problem}`, detail ? detail.slice(0, 300) : null].filter(Boolean).join("\n")
        : `CanIShield ${this.network}: resolved: ${problem}`;
    console.error(`ALERT     ${text.replace(/\n/g, " | ")}`);
    const cfg = telegramConfig(this.env);
    if (!cfg) return;
    const sent = await sendTelegram(cfg, text, this.fetchFn);
    if (!sent.ok) {
      console.error(`telegram  alert not sent (${sent.reason}); will try again next cycle`);
      if (change === "alert") watch.forget(full);
    }
  }
}

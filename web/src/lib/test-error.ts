// What a test page says about the scanner's last error, in plain words. The raw
// message stays available under "Technical detail". Pure, for tests.

export interface PlainError {
  /** One or two sentences for the tester. */
  text: string;
  /** true when it needs no action from the tester: the scanner retries by itself. */
  retrying: boolean;
}

export function plainTestError(raw: string): PlainError {
  if (/^Waiting for explorer/i.test(raw)) {
    return { text: "Waiting for an independent block explorer to show this transaction. That usually takes a few minutes.", retrying: true };
  }
  if (/^Explorer disagrees/i.test(raw)) {
    return {
      text: "A block explorer doesn't match what the scanner saw, so this is on hold until it is checked by hand. Nothing is lost.",
      retrying: false,
    };
  }
  if (/test addresses are in use/i.test(raw)) {
    return { text: "Every test address is in use right now. This test starts by itself once new ones are added.", retrying: true };
  }
  if (/UNAVAILABLE|DEADLINE_EXCEEDED|ECONN|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket|timed? ?out|No connection|No endpoint|connect/i.test(raw)) {
    return {
      text: "The scanner lost its connection to the Zcash network for a moment and is retrying. Nothing is lost: a payment to this address is still found.",
      retrying: true,
    };
  }
  return {
    text: "The scanner hit a problem reading the chain for this test and is trying again by itself. Nothing is lost: a payment to this address is still found.",
    retrying: true,
  };
}

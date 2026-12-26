// A wallet "sends"; an exchange or a swap pays out with a "withdrawal". One
// place for those words, so the board, the service page and the test page
// agree. Pure, so it can be unit tested.
import type { Service } from "@zecproof/db";

type Kind = Service["kind"] | null | undefined;

/** True for services you send from yourself: software and hardware wallets. */
export const isSelfSend = (kind: Kind): boolean => kind === "wallet" || kind === "hardware";

export interface MoveWords {
  /** Imperative, capitalised: "Send" or "Withdraw". */
  action: string;
  /** Singular noun: "send" or "withdrawal". */
  noun: string;
  /** Plural noun, capitalised: "Sends" or "Withdrawals". */
  plural: string;
  /** What the tester did: "pressed send" or "clicked withdraw". */
  pressed: string;
  /** Label for the tester's own time: "Sent" or "Withdrawal requested". */
  startedLabel: string;
  /** After the block time: "it was sent" or "the withdrawal was requested". */
  afterStarted: string;
  /** Plural, after a duration: "they were sent" or "they were requested". */
  afterStartedPlural: string;
  /** Whose clock: "send times" or "request times". */
  times: string;
  /** One clock reading: "send" or "request", as in "the reported send time". */
  timeWord: string;
}

const SEND: MoveWords = {
  action: "Send",
  noun: "send",
  plural: "Sends",
  pressed: "pressed send",
  startedLabel: "Sent",
  afterStarted: "it was sent",
  afterStartedPlural: "they were sent",
  times: "send times",
  timeWord: "send",
};

const WITHDRAW: MoveWords = {
  action: "Withdraw",
  noun: "withdrawal",
  plural: "Withdrawals",
  pressed: "clicked withdraw",
  startedLabel: "Withdrawal requested",
  afterStarted: "the withdrawal was requested",
  afterStartedPlural: "they were requested",
  times: "request times",
  timeWord: "request",
};

/** The words for moving ZEC out of a service of this kind. */
export const moveWords = (kind: Kind): MoveWords => (isSelfSend(kind) ? SEND : WITHDRAW);

// Which address type the Run a test form starts on. Pure, so it can be unit tested.

/**
 * The type the link asked for, when it is a real one. Otherwise the first type
 * this service can still be tested with (not in a retest cooldown), so a
 * visitor doesn't land on "already verified recently". Falls back to the first.
 */
export function defaultAddressType<T extends string>(types: readonly T[], asked: T | undefined, cooled: Readonly<Record<string, unknown>> | undefined): T {
  if (asked && types.includes(asked)) return asked;
  return types.find((t) => !cooled?.[t]) ?? (types[0] as T);
}

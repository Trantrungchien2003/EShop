export type RequestIdState = {
  payloadKey: string;
  requestId: string;
};

type CryptoLike = Partial<Pick<Crypto, "randomUUID" | "getRandomValues">>;

/**
 * Generates an RFC 4122 v4 UUID using crypto.randomUUID when available,
 * falling back to crypto.getRandomValues for plain HTTP origins.
 */
export function generateRequestId(cryptoSource?: CryptoLike | null): string {
  const target =
    cryptoSource === undefined
      ? (globalThis.crypto as CryptoLike | undefined)
      : cryptoSource;

  if (target && typeof target.randomUUID === "function") {
    return target.randomUUID();
  }

  const bytes = new Uint8Array(16);
  if (target && typeof target.getRandomValues === "function") {
    target.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  // Set RFC 4122 version 4 and variant 1 bits.
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
}

/**
 * Reuses the previous requestId when the exact same payload key is submitted again
 * (e.g. network retry or double click), and mints a fresh id whenever anything changed.
 */
export function resolveRequestId(
  previous: RequestIdState | null,
  payloadKey: string,
  createId: () => string = generateRequestId,
): RequestIdState {
  if (previous && previous.payloadKey === payloadKey) {
    return previous;
  }

  return { payloadKey, requestId: createId() };
}

/** Counts the zero bits at the start of a hash. */
export function leadingZeroBits(bytes: Uint8Array) {
  let n = 0;
  for (const b of bytes) {
    if (b === 0) {
      n += 8;
      continue;
    }
    return n + Math.clz32(b) - 24;
  }
  return n;
}

/** A moment of work for one browser, a real cost for a script sending thousands. */
export async function solve(ticket: string, signal?: AbortSignal): Promise<string> {
  const bits = Number(ticket.split(".")[2]);
  const enc = new TextEncoder();
  for (let start = 0; ; start += 256) {
    if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
    const hits = await Promise.all(
      Array.from({ length: 256 }, async (_, i) => {
        const nonce = (start + i).toString(36);
        const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(`${ticket}:${nonce}`)));
        return leadingZeroBits(hash) >= bits ? nonce : null;
      }),
    );
    const found = hits.find((h) => h !== null);
    if (found) return found;
  }
}

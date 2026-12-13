import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { archive, readLetter, shelves } from "./letters";

/**
 * Cached reads. The functions inside check the date before anything is stored,
 * so nothing can be in here before opening day. API routes also call
 * requireOpen() first, to answer 423 early. Pages ask home() for the phase,
 * because prerendered code may not read the clock outside a cache.
 * A withdrawn letter is dropped from here at once.
 */

export async function cachedLetter(slug: string) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("letters");
  return readLetter(slug);
}

export async function cachedArchive(country: string | null, category: string | null, after: string | null) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("letters");
  return archive({ country, category, after });
}

export async function cachedShelves() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 120, expire: 3600 });
  cacheTag("letters");
  return shelves();
}

export const dropLetters = () => revalidateTag("letters", { expire: 0 });

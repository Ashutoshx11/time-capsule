"use client";

/** Sends JSON and turns any failure into a sentence a person can read. */
export async function call<T>(url: string, method: string, data?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  }).catch(() => {
    throw new Error("We couldn’t reach the capsule. Check your connection and try again.");
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.message ?? "Something went wrong. Please try again.");
  return out as T;
}

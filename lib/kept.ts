"use client";

import { useSyncExternalStore } from "react";
import { read, write } from "./store";

/** Letters this browser has sent or received. Only links are kept, and they stay shut. */
export type Kept = { hash: string; to: string; from: string; opensAt: number; sent: boolean; opened?: boolean };
const KEY = "letter:kept";
const NONE: Kept[] = [];
let cache: Kept[] | null = null;
const listeners = new Set<() => void>();

const all = () => (cache ??= read<Kept[]>(KEY) ?? NONE);
function put(next: Kept[]) {
  cache = next;
  const ok = write(KEY, next);
  listeners.forEach((l) => l());
  return ok;
}
/** The first time counts, so opening your own link doesn't make it a letter you received. */
export const keep = (k: Kept) => all().some((x) => x.hash === k.hash) || put([k, ...all()]);
export const markOpened = (hash: string) => put(all().map((x) => (x.hash === hash ? { ...x, opened: true } : x)));
export const drop = (hash: string) => put(all().filter((x) => x.hash !== hash));

function subscribe(cb: () => void) {
  const other = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = null;
    cb();
  };
  listeners.add(cb);
  addEventListener("storage", other);
  return () => {
    listeners.delete(cb);
    removeEventListener("storage", other);
  };
}
/** Null until the page is live. */
export const useKept = () => useSyncExternalStore<Kept[] | null>(subscribe, all, () => null);

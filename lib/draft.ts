"use client";

import type { Category, Receipt } from "./letter";

/** A half-written letter, kept only in this browser until it is sealed. */
export type Draft = { message: string; name: string; country: string; category: Category | ""; key: string };
const DRAFT = "capsule:draft";
const RECEIPT = "capsule:receipt";

export const newDraft = (): Draft => ({ message: "", name: "", country: "", category: "", key: crypto.randomUUID() });

function get<T>(store: () => Storage, key: string): T | null {
  try {
    return JSON.parse(store().getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}
function set(store: () => Storage, key: string, value: unknown) {
  try {
    if (value === null) store().removeItem(key);
    else store().setItem(key, JSON.stringify(value));
  } catch {
    // Private windows can refuse storage. The letter still works, it just isn't saved.
  }
}

export const loadDraft = () => get<Draft>(() => localStorage, DRAFT);
export const saveDraft = (d: Draft | null) => set(() => localStorage, DRAFT, d);
// The private key survives a refresh but not a closed tab, in case the computer is shared.
export const loadReceipt = () => get<Receipt>(() => sessionStorage, RECEIPT);
export const saveReceipt = (r: Receipt | null) => set(() => sessionStorage, RECEIPT, r);

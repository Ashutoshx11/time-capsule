import { read, write } from "./store";

export const MAX_MESSAGE = 1500;
export const MAX_NAME = 40;

export const PROMPTS = [
  "What did you never get to tell them?",
  "What do you hope has changed by then?",
  "What should they stop worrying about?",
  "What do you want to remember about this year?",
  "What would you tell yourself in January?",
];

/** A half-written letter, kept only in this browser until it is sealed. */
export type Draft = { message: string; to: string; from: string };
export const blank: Draft = { message: "", to: "", from: "" };

const KEY = "letter:draft";
export const loadDraft = (): Draft => ({ ...blank, ...read<Partial<Draft>>(KEY) });
export const saveDraft = (d: Draft) => write(KEY, d.message || d.to || d.from ? d : null);

/** Counts characters the way people do, so an emoji is one and not two. */
export const lengthOf = (s: string) => Array.from(s).length;
export const cut = (s: string, max: number) => (lengthOf(s) > max ? Array.from(s).slice(0, max).join("") : s);
export const dear = (to: string) => `Dear ${to.trim() || "you"},`;

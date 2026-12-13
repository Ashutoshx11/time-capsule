import { z } from "zod";
import codes from "./countries.json";

export const MAX_MESSAGE = 2000;
export const MAX_NAME = 40;

export const CATEGORIES = {
  dream: "A dream",
  regret: "A regret",
  prediction: "A prediction",
  ambition: "An ambition",
  memory: "A memory",
  promise: "A promise",
  humanity: "Something to remember",
} as const;
export type Category = keyof typeof CATEGORIES;
export const categoryKeys = Object.keys(CATEGORIES) as [Category, ...Category[]];

export const REPORT_REASONS = {
  personal: "It shares someone's personal details",
  hate: "It's hateful",
  threat: "It threatens someone, or someone may be in danger",
  sexual: "It's sexual",
  spam: "It's an advert or spam",
  other: "Something else",
} as const;
export const reasonKeys = Object.keys(REPORT_REASONS) as [keyof typeof REPORT_REASONS, ...(keyof typeof REPORT_REASONS)[]];

export const PROMPTS = [
  "What are you hoping will change?",
  "What are you afraid of losing?",
  "Who do you want to become?",
  "What would you tell your future self?",
  "What do you think the world will look like?",
];

export const countryCodes = codes as string[];
const known = new Set(countryCodes);
const names = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code: string) => names.of(code) ?? code;

/** Counts characters the way people do, so an emoji is one and not two. */
export const lengthOf = (s: string) => Array.from(s).length;

// Strips control characters and invisible direction overrides, keeps newlines.
const clean = (s: string) =>
  s
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f‪-‮⁦-⁩]/g, (c) => (c === "\t" ? " " : ""))
    .trim();

const blankToNull = <T extends z.ZodType>(t: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : (v ?? null)), t.nullable());

export const letterInput = z.object({
  message: z
    .string()
    .max(MAX_MESSAGE * 4)
    .transform((s) => clean(s).replace(/\n{4,}/g, "\n\n\n"))
    .refine((s) => lengthOf(s) > 0, "Write something first.")
    .refine((s) => lengthOf(s) <= MAX_MESSAGE, `Keep it to ${MAX_MESSAGE} characters.`),
  name: blankToNull(
    z
      .string()
      .max(MAX_NAME * 4)
      .transform((s) => clean(s).replace(/\s+/g, " "))
      .refine((s) => lengthOf(s) <= MAX_NAME, `Keep your name to ${MAX_NAME} characters.`),
  ),
  country: blankToNull(z.string().refine((c) => known.has(c), "Choose a country from the list.")),
  category: blankToNull(z.enum(categoryKeys)),
  email: blankToNull(z.email("That email address doesn't look right.").max(254)),
  consent: z.literal(true, "Please agree before sealing your letter."),
  idempotencyKey: z.uuid(),
  ticket: z.string().max(300),
  nonce: z.string().max(32),
  turnstile: z.string().max(4096).optional(),
  // Hidden from people. Only scripts fill it in.
  website: z.string().max(0).optional(),
});
export type LetterInput = z.infer<typeof letterInput>;

export type Receipt = {
  number: number;
  shareId: string;
  sealedOn: string;
  withdrawToken: string;
  email: "none" | "check-inbox" | "failed";
};

export type Stats = { total: number; countries: Record<string, number>; now: number };
export type OpenLetter = {
  slug: string;
  name: string | null;
  message: string;
  country: string | null;
  category: Category | null;
  day: string;
};

import { card, CARD } from "@/lib/card";
import { BUILT_YEAR } from "@/lib/time";

export const alt = `An old envelope under warm light, beside the words: Write a letter to ${BUILT_YEAR}.`;
export const size = CARD;
export const contentType = "image/png";

export default function Image() {
  return card({ art: "home", first: "Write a letter", second: `to ${BUILT_YEAR}.`, line: "Seal it, send it, and let them wait. It opens at midnight on January 1." });
}

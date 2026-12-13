import { card, CARD } from "@/lib/card";

export const alt = "An envelope closed with red wax, beside the words: You have a letter.";
export const size = CARD;
export const contentType = "image/png";

export default function Image() {
  return card({ art: "wide", first: "You have", second: "a letter.", line: "It’s sealed until midnight on January 1. Nobody can open it sooner." });
}

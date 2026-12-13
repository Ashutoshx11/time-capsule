import localFont from "next/font/local";

export const fell = localFont({
  variable: "--fell",
  display: "swap",
  src: [
    { path: "../assets/fonts/im-fell-double-pica-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/im-fell-double-pica-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
});
export const read = localFont({
  variable: "--read",
  display: "swap",
  src: [
    { path: "../assets/fonts/newsreader-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/newsreader-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
});
export const mono = localFont({
  variable: "--mono",
  display: "swap",
  src: "../assets/fonts/courier-prime-latin-400-normal.woff2",
});
export const hand = localFont({
  variable: "--hand",
  display: "swap",
  src: "../assets/fonts/la-belle-aurore-latin-400-normal.woff2",
});

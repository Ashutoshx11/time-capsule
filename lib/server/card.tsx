import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE_HOST } from "../site";
import { capsuleNo, monthOf, type Phase } from "../time";

const asset = (...p: string[]) => readFile(join(process.cwd(), "assets", ...p));
const FONTS = [
  ["Fell", "im-fell-double-pica-latin-400-normal.woff", "normal"],
  ["Fell", "im-fell-double-pica-latin-400-italic.woff", "italic"],
  ["Mono", "courier-prime-latin-400-normal.woff", "normal"],
  ["Hand", "la-belle-aurore-latin-400-normal.woff", "normal"],
  ["Read", "newsreader-latin-400-normal.woff", "normal"],
] as const;

let fonts: Promise<{ name: string; data: Buffer; style: "normal" | "italic"; weight: 400 }[]>;
const loadFonts = () =>
  (fonts ??= Promise.all(FONTS.map(async ([name, file, style]) => ({ name, data: await asset("fonts", file), style, weight: 400 as const }))));

const art = new Map<string, Promise<string>>();
function background(name: string) {
  if (!art.has(name)) art.set(name, asset("cards", `${name}.jpg`).then((b) => `data:image/jpeg;base64,${b.toString("base64")}`));
  return art.get(name)!;
}

async function draw(name: string, width: number, height: number, children: React.ReactNode, headers?: Record<string, string>) {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width, height, position: "relative", color: "#f0e6d2", fontFamily: "Fell" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={await background(name)} width={width} height={height} style={{ position: "absolute", top: 0, left: 0 }} />
        {children}
      </div>
    ),
    { width, height, fonts: await loadFonts(), headers },
  );
}

const CAPS = { fontFamily: "Mono", letterSpacing: 3, textTransform: "uppercase" } as const;

export type Shape = "portrait" | "story" | "wide";

/** "I left a message for the future." Only a number and dates, never the words. */
export function shareCard(shape: Shape, c: { number: number; sealedOn: string }, headers?: Record<string, string>) {
  const no = capsuleNo(c.number);
  if (shape === "wide") {
    return draw(
      "wide",
      1200,
      630,
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 560, padding: "64px 0 60px 64px" }}>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 76, lineHeight: 1, letterSpacing: -1.5 }}>
          <span>I left a message</span>
          <span style={{ fontStyle: "italic" }}>for the future.</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 21, color: "#c9bda6", fontFamily: "Mono", lineHeight: 1.6 }}>
          <span style={{ fontSize: 40, color: "#e8d0a0", marginBottom: 8 }}>{`Capsule ${no}`}</span>
          <span>{`Sealed in ${monthOf(c.sealedOn)}`}</span>
          <span>Opening January 1, 2027</span>
          <span style={{ color: "#f0e6d2", marginTop: 16 }}>{SITE_HOST}</span>
        </div>
      </div>,
      headers,
    );
  }
  const tall = shape === "story";
  return draw(
    shape,
    1080,
    tall ? 1920 : 1350,
    <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 84, right: 84, top: tall ? 1170 : 806, bottom: tall ? 210 : 72, justifyContent: "space-between" }}>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 122, lineHeight: 0.96, letterSpacing: -3 }}>
        <span>I left a message</span>
        <span style={{ fontStyle: "italic", marginLeft: 60 }}>for the future.</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontFamily: "Mono", fontSize: 29, lineHeight: 1.5, color: "#c9bda6" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 56, color: "#e8d0a0", marginBottom: 8 }}>{`Capsule ${no}`}</span>
          <span>{`Sealed in ${monthOf(c.sealedOn)}`}</span>
          <span>Opening January 1, 2027</span>
        </div>
        <span style={{ color: "#f0e6d2" }}>{SITE_HOST}</span>
      </div>
    </div>,
    headers,
  );
}

const HOME: Record<Phase, [string, string, string]> = {
  collecting: ["Write a letter", "to 2027.", "It stays sealed until January 1. Then everyone’s letters open together."],
  open: ["The capsule", "is open.", "Last year, the internet left these words behind."],
};

export function homeCard(phase: Phase) {
  const [first, second, line] = HOME[phase];
  return draw(
    "home",
    1200,
    630,
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "54px 60px" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ ...CAPS, fontSize: 17, color: "#d99f5c" }}>An internet experiment — 2026</span>
        <span style={{ fontSize: 106, lineHeight: 0.97, letterSpacing: -3, marginTop: 14 }}>{first}</span>
        <span style={{ fontSize: 106, lineHeight: 0.97, letterSpacing: -3, fontStyle: "italic" }}>{second}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", fontFamily: "Read", fontSize: 27, lineHeight: 1.4, color: "#ddd2bd", width: 420 }}>
        {line}
      </div>
    </div>,
    { "Cache-Control": "public, max-age=3600, s-maxage=600" },
  );
}

/** A public letter, once the capsule is open. */
export function letterCard(l: { message: string; from: string; day: string }) {
  const words = Array.from(l.message.replace(/\s+/g, " "));
  const text = words.length > 190 ? `${words.slice(0, 188).join("").replace(/\s\S*$/, "")}…` : words.join("");
  return draw(
    "blank",
    1200,
    630,
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "60px 72px", width: 1200 }}>
      <span style={{ ...CAPS, fontSize: 18, color: "#d99f5c" }}>{`Written in ${monthOf(l.day)}`}</span>
      <span style={{ fontSize: text.length < 80 ? 78 : text.length < 140 ? 60 : 50, lineHeight: 1.14, letterSpacing: -0.5 }}>{text}</span>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Mono", fontSize: 22, color: "#c9bda6" }}>
        <span>{l.from}</span>
        <span>{SITE_HOST}</span>
      </div>
    </div>,
    { "Cache-Control": "public, max-age=300, s-maxage=3600" },
  );
}

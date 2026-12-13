import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

const asset = (...p: string[]) => readFile(join(process.cwd(), "assets", ...p));
export const CARD = { width: 1200, height: 630 };

/** The picture a chat shows beside a link. Drawn once, while the site is built. */
export async function card({ art, first, second, line }: { art: "home" | "wide"; first: string; second: string; line: string }) {
  const [picture, regular, italic, read] = await Promise.all([
    asset("cards", `${art}.jpg`),
    asset("fonts", "im-fell-double-pica-latin-400-normal.woff"),
    asset("fonts", "im-fell-double-pica-latin-400-italic.woff"),
    asset("fonts", "newsreader-latin-400-normal.woff"),
  ]);
  return new ImageResponse(
    (
      <div style={{ display: "flex", ...CARD, position: "relative", color: "#f0e6d2", fontFamily: "Fell" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={`data:image/jpeg;base64,${picture.toString("base64")}`} {...CARD} style={{ position: "absolute", top: 0, left: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "58px 60px" }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 108, lineHeight: 0.97, letterSpacing: -3 }}>
            <span>{first}</span>
            <span style={{ fontStyle: "italic", color: "#e8d0a0" }}>{second}</span>
          </div>
          <div style={{ display: "flex", fontFamily: "Read", fontSize: 29, lineHeight: 1.4, color: "#ddd2bd", width: 430 }}>{line}</div>
        </div>
      </div>
    ),
    {
      ...CARD,
      fonts: [
        { name: "Fell", data: regular, style: "normal", weight: 400 },
        { name: "Fell", data: italic, style: "italic", weight: 400 },
        { name: "Read", data: read, style: "normal", weight: 400 },
      ],
    },
  );
}

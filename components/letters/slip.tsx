import Link from "next/link";
import type { OpenLetter } from "@/lib/letter";
import { Label } from "./label";

/** One letter in the archive, with the start of it showing. */
export function Slip({ letter, i }: { letter: OpenLetter; i: number }) {
  const all = Array.from(letter.message);
  const text = all.length > 260 ? `${all.slice(0, 250).join("").replace(/\s+\S*$/, "")}…` : letter.message;
  return (
    <li className="mb-14 break-inside-avoid">
      <Link href={`/letters/${letter.slug}`} className="group block">
        <div
          className="paper px-7 pt-7 pb-9 shadow-[0_30px_50px_-18px_rgb(0_0_0/.85)] transition-transform duration-700 ease-settle group-hover:-translate-y-2 group-hover:rotate-0"
          style={{ rotate: `${[-1.1, 0.7, -0.4, 1.3, 0.2, -0.8][i % 6]}deg` }}
        >
          <p dir="auto" className={`font-hand whitespace-pre-line wrap-break-word ${all.length < 90 ? "text-[1.9rem] leading-[1.45]" : "text-[1.4rem] leading-[1.55]"}`}>
            {text}
          </p>
        </div>
        <Label letter={letter} className="mt-4 px-1 transition-colors group-hover:text-champagne" />
      </Link>
    </li>
  );
}

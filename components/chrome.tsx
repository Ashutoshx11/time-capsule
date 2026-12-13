import Link from "next/link";
import { cn } from "@/lib/utils";

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-4 px-5 py-5 sm:px-10 sm:py-7">
      <Link href="/" className="flex items-center gap-3 font-fell text-[1.05rem] leading-tight">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon.svg" alt="" width={26} height={26} />
        <span>The Internet’s Time Capsule</span>
      </Link>
      {children ?? (
        <Link href="/my-letter" className="quiet-link shrink-0 text-[0.95rem] text-ash">
          Find my letter
        </Link>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="relative px-5 pt-16 pb-10 sm:px-10">
      <div className="flex flex-col gap-6 border-t border-ivory/10 pt-7 text-[0.95rem] text-ash sm:flex-row sm:items-baseline sm:justify-between">
        <p className="font-hand text-2xl text-ivory/80">Made by strangers, for strangers.</p>
        <nav className="flex flex-wrap gap-x-7 gap-y-3">
          <Link className="quiet-link" href="/my-letter">
            Find or withdraw a letter
          </Link>
          <Link className="quiet-link" href="/privacy">
            Privacy and how it works
          </Link>
        </nav>
      </div>
    </footer>
  );
}

const solid =
  "group inline-flex min-h-13 items-center justify-center gap-3 bg-ivory px-7 py-3 font-fell text-[1.3rem] leading-none text-night transition-[background-color,transform] duration-300 hover:bg-champagne active:translate-y-px disabled:opacity-50";

export const Cta = ({ className, ...p }: React.ComponentProps<typeof Link>) => <Link className={cn(solid, className)} {...p} />;
export const Button = ({ className, ...p }: React.ComponentProps<"button">) => <button type="button" className={cn(solid, className)} {...p} />;

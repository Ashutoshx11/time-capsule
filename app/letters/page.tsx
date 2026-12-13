import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Footer, Header } from "@/components/chrome";
import { Filters } from "@/components/letters/filters";
import { Slip } from "@/components/letters/slip";
import { Locked } from "@/components/locked";
import { CATEGORIES, categoryKeys, countryCodes, countryName } from "@/lib/letter";
import { cachedArchive, cachedShelves } from "@/lib/server/cache";
import { home } from "@/lib/server/home";
import { longDate } from "@/lib/time";

type Props = PageProps<"/letters">;

export const metadata: Metadata = {
  title: "All the letters",
  description: "Last year, the internet left these words behind. Read them in the order they were written.",
  alternates: { canonical: "/letters" },
};

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Archive searchParams={searchParams} />
    </Suspense>
  );
}

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : null);

async function Archive({ searchParams }: Pick<Props, "searchParams">) {
  const q = await searchParams;
  if ((await home()).phase !== "open") return <Locked />;
  const country = countryCodes.find((c) => c === one(q.country)) ?? null;
  const category = categoryKeys.find((c) => c === one(q.category)) ?? null;
  const after = one(q.after)?.match(/^\d{4}-\d\d-\d\d_[a-z0-9]{14}$/)?.[0] ?? null;
  const [{ letters, next }, shelves] = await Promise.all([cachedArchive(country, category, after), cachedShelves()]);
  const filter = new URLSearchParams({ ...(country && { country }), ...(category && { category }) });
  const link = (extra: Record<string, string>) => `/letters?${new URLSearchParams({ ...Object.fromEntries(filter), ...extra })}`;

  return (
    <>
      <Header />
      <main id="main" className="min-h-dvh px-5 pt-32 pb-16 sm:px-10 sm:pt-40">
        <h1 className="max-w-[15ch] font-fell text-[clamp(2.9rem,7.4vw,6.4rem)] leading-[0.97] tracking-[-0.02em]">
          {category ? CATEGORIES[category] : "Every letter"}
          {country && (
            <>
              {" "}
              <em>from {countryName(country)}</em>
            </>
          )}
          {!category && !country && (
            <>
              , <em>in the order they came</em>
            </>
          )}
        </h1>
        <Filters
          countries={shelves.countries.map((s) => ({ ...s, label: countryName(s.key) })).sort((a, b) => a.label.localeCompare(b.label))}
          categories={shelves.categories.map((s) => ({ ...s, label: CATEGORIES[s.key as keyof typeof CATEGORIES] }))}
          country={country ?? ""}
          category={category ?? ""}
        />
        {letters.length === 0 ? (
          <p className="mt-20 font-fell text-3xl italic">No letters here. Try another shelf.</p>
        ) : (
          <>
            <p className="label mt-16 text-amber">{longDate(letters[0].day)}</p>
            <ul className="mt-8 gap-x-12 sm:columns-2 xl:columns-3">
              {letters.map((l, i) => (
                <Slip key={l.slug} letter={l} i={i} />
              ))}
            </ul>
          </>
        )}
        <nav aria-label="Pages" className="mt-6 flex justify-between gap-6 text-xl">
          {after ? (
            <Link className="quiet-link" href={link({})}>
              Back to the first day
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link className="quiet-link" href={link({ after: next })}>
              Later letters
            </Link>
          )}
        </nav>
      </main>
      <Footer />
    </>
  );
}

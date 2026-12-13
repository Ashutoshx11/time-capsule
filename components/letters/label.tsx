import { CATEGORIES, countryName, type OpenLetter } from "@/lib/letter";
import { longDate } from "@/lib/time";

/** The small card beside a thing in a museum. */
export function Label({ letter, className }: { letter: Pick<OpenLetter, "name" | "country" | "category" | "day">; className?: string }) {
  const who = letter.name ?? "Someone";
  return (
    <div className={className}>
      <p className="text-[1.1rem]">
        {who}
        {letter.country && `, ${countryName(letter.country)}`}
      </p>
      <p className="text-[0.98rem] text-ash">
        {letter.category && `${CATEGORIES[letter.category]}. `}
        {longDate(letter.day)}
      </p>
    </div>
  );
}

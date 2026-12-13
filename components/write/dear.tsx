import { cut, MAX_NAME } from "@/lib/draft";

/** "Dear ____," with a blank to fill in. */
export function Dear({ to, onChange, className }: { to: string; onChange: (to: string) => void; className?: string }) {
  return (
    <p className={className}>
      Dear{" "}
      <input
        aria-label="Who is it for?"
        value={to}
        onChange={(e) => onChange(cut(e.target.value, MAX_NAME))}
        placeholder="who?"
        size={Math.max(4, to.length)}
        autoComplete="off"
        className="field-sizing-content max-w-[70%] border-b border-ink/30 bg-transparent leading-none caret-wax outline-none placeholder:text-ink/65 focus:border-wax"
      />
      ,
    </p>
  );
}

import { SITE_HOST } from "./site";

/** Calendar files allow 75 bytes a line. Everything here is plain ASCII or escaped names. */
function fold(line: string) {
  const out: string[] = [];
  let part = "";
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 73) {
      out.push(part);
      part = " ";
      size = 1;
    }
    part += ch;
    size += n;
  }
  return [...out, part].join("\r\n");
}
const esc = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/[\r\n]+/g, " ");
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, "");

/** An event with the link inside, so the letter can't get lost in a chat. */
export function calendarFile({ title, url, at }: { title: string; url: string; at: number }) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${SITE_HOST}//Letters//EN`,
    "BEGIN:VEVENT",
    `UID:${crypto.randomUUID()}@${SITE_HOST.replace(/:.*/, "")}`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(at)}`,
    `DTEND:${stamp(at + 15 * 60_000)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(url)}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(title)}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}

export function saveFile(name: string, type: string, content: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}

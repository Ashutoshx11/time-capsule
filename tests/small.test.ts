import { describe, expect, it } from "vitest";
import { calendarFile } from "@/lib/calendar";
import { cut, dear } from "@/lib/draft";
import { inDistress } from "@/lib/screen";
import { split, when } from "@/lib/time";

describe("calendar file", () => {
  it("carries the whole link, in lines a calendar accepts", () => {
    const url = `https://example.com/letter#${"a1B-_.".repeat(400)}`;
    const file = calendarFile({ title: "A letter from मीरा, opens; now\nX:Y", url, at: Date.UTC(2027, 0, 1) });
    for (const line of file.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    const whole = file.replace(/\r\n /g, "");
    expect(whole).toContain(`\r\nURL:${url}\r\n`);
    expect(whole).toContain("DTSTART:20270101T000000Z");
    expect(whole).toContain("SUMMARY:A letter from मीरा\\, opens\\; now X:Y");
  });
});

it("says when a letter opens in the reader's own time", () => {
  expect(when(new Date(2027, 0, 1).getTime())).toBe("at midnight on January 1, 2027");
  expect(when(new Date(2026, 11, 31, 13, 30).getTime())).toBe("on December 31, 2026 at 1:30 PM, your time");
});

it("counts down", () => expect(split(90_061_000)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1 }));
it("greets", () => expect([dear(" Meera "), dear("")]).toEqual(["Dear Meera,", "Dear you,"]));
it("never cuts an emoji in half", () => expect(cut("🌊🌊🌊", 2)).toBe("🌊🌊"));
it("notices when someone may need help now", () => {
  expect(inDistress("some days I want to die")).toBe(true);
  expect(inDistress("I died laughing")).toBe(false);
});

"use client";

import { useState } from "react";
import { Button } from "@/components/chrome";
import { call } from "./post";

export function NotifyForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  if (state === "done") {
    return (
      <p role="status" className="max-w-md font-fell text-2xl leading-snug italic">
        Check your inbox. Once you confirm, we’ll write to you on January 1, 2027.
      </p>
    );
  }
  return (
    <form
      className="max-w-lg"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setError("");
        try {
          await call("/api/notify", "POST", { email });
          setState("done");
        } catch (err) {
          setError((err as Error).message);
          setState("idle");
        }
      }}
    >
      <label htmlFor="notify-email" className="text-lg text-ivory/85">
        Your email address
      </label>
      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end">
        <input
          id="notify-email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-13 w-full border-b border-ivory/35 bg-transparent font-mono text-base placeholder:text-smoke focus:border-champagne"
        />
        <Button type="submit" disabled={state === "busy"} className="shrink-0">
          Tell me
        </Button>
      </div>
      <p role="alert" className="mt-3 text-[#f0a58f] empty:hidden">
        {error}
      </p>
      <p className="mt-4 text-ash">One email on opening day, then we delete your address.</p>
    </form>
  );
}

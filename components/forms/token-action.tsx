"use client";

import { useState } from "react";
import { Button } from "@/components/chrome";
import { call } from "./post";

/** Needs a click, because mail scanners open every link they see. */
export function TokenAction({ token, kind }: { token: string; kind: "confirm" | "leave" }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  if (state === "done") {
    return (
      <p role="status" className="mt-10 font-fell text-3xl italic">
        {kind === "confirm" ? "Done. We’ll write to you on January 1, 2027." : "Done. Your address has been deleted."}
      </p>
    );
  }
  return (
    <>
      <Button
        className="mt-10"
        disabled={state === "busy"}
        onClick={async () => {
          setState("busy");
          try {
            await call("/api/notify", kind === "confirm" ? "PUT" : "DELETE", { token });
            setState("done");
          } catch (e) {
            setError((e as Error).message);
            setState("idle");
          }
        }}
      >
        {kind === "confirm" ? "Yes, tell me when it opens" : "Delete my address"}
      </Button>
      <p role="alert" className="mt-5 text-lg text-[#f0a58f] empty:hidden">
        {error}
      </p>
    </>
  );
}

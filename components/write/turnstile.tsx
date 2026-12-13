"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef } from "react";

type Api = { render: (el: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void };

/** Cloudflare's human check. Only loaded when a site key is set. */
export function Turnstile({ siteKey, onToken }: { siteKey: string; onToken: (t?: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  const api = () => (window as unknown as { turnstile?: Api }).turnstile;
  const render = useCallback(() => {
    if (id.current || !box.current || !api()) return;
    id.current = api()!.render(box.current, {
      sitekey: siteKey,
      theme: "dark",
      callback: (t: string) => onToken(t),
      "expired-callback": () => onToken(undefined),
    });
  }, [siteKey, onToken]);
  useEffect(() => {
    render();
    return () => {
      if (id.current) api()?.remove(id.current);
      id.current = null;
    };
  }, [render]);
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={render} />
      <div ref={box} className="mt-8" />
    </>
  );
}

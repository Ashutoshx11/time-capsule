"use client";

import { useEffect, useRef } from "react";

// Fixed positions, so server and browser agree.
const TWINKLES = [
  [8, 14, 2], [21, 62, 1.5], [33, 9, 1.5], [46, 27, 2], [57, 71, 1.5], [68, 12, 2.5],
  [79, 44, 1.5], [91, 23, 2], [94, 78, 1.5], [14, 86, 2], [39, 91, 1.5], [72, 88, 2],
];

/** The night behind every page. Painted once, then left alone. */
export function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    let width = 0;
    const paint = () => {
      // Mobile browsers change height as their bars hide. Only width matters.
      if (innerWidth === width) return;
      width = innerWidth;
      const dpr = Math.min(devicePixelRatio, 2);
      const h = Math.max(innerHeight, screen.height);
      canvas.width = width * dpr;
      canvas.height = h * dpr;
      canvas.style.height = `${h}px`;
      const c = canvas.getContext("2d")!;
      c.scale(dpr, dpr);
      let seed = 2028;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
      for (let i = 0; i < (width * h) / 3600; i++) {
        const b = rnd() ** 3;
        c.globalAlpha = 0.1 + b * 0.7;
        c.fillStyle = rnd() > 0.75 ? "#e8d0a0" : "#f0ebe0";
        c.beginPath();
        c.arc(rnd() * width, rnd() * h, 0.35 + b * 0.75, 0, 7);
        c.fill();
      }
    };
    paint();
    addEventListener("resize", paint);
    return () => removeEventListener("resize", paint);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_75%_110%,#1a1512_0%,transparent_55%),radial-gradient(90%_70%_at_10%_-10%,#11152a_0%,transparent_60%)]" />
      <canvas ref={ref} className="absolute inset-x-0 top-0 w-full" />
      {TWINKLES.map(([x, y, r], i) => (
        <span
          key={i}
          className="absolute animate-twinkle rounded-full bg-champagne"
          style={{ left: `${x}%`, top: `${y}%`, width: r, height: r, animationDelay: `${-i * 1.3}s`, animationDuration: `${4 + (i % 4) * 1.7}s` }}
        />
      ))}
    </div>
  );
}

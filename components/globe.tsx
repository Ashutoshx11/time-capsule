"use client";

import { useEffect, useRef, useState } from "react";
import { countryName } from "@/lib/letter";
import { cn } from "@/lib/utils";

type Data = { codes: string[]; centers: [number, number][]; dots: number[] };
const RAD = Math.PI / 180;

/**
 * Land as dots, letters as lights. A country lights one dot per letter until
 * it runs out of dots, after that the lights get brighter. Which dot lights up
 * says nothing about where in the country anyone is.
 */
export function Globe({ countries, className }: { countries: Record<string, number>; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const counts = useRef(countries);
  const repaint = useRef<() => void>(() => {});
  const [hover, setHover] = useState<{ code: string; x: number; y: number } | null>(null);

  useEffect(() => {
    counts.current = countries;
    repaint.current();
  }, [countries]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const abort = new AbortController();
    let data: Data | null = null;
    let n = 0;
    let P = new Float32Array(); // Unit vectors.
    let C = new Int16Array(); // Country of each dot.
    let order = new Int16Array(); // A dot's place in its country's queue to be lit.
    let size = 0;
    let dpr = 1;
    let yaw = -78 * RAD;
    let pitch = 16 * RAD;
    let spin = still ? 0 : 0.0011;
    let drag: { x: number; y: number; moved: boolean } | null = null;
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    let visible = false;
    let shown: string | null = null;

    const glow = document.createElement("canvas");
    glow.width = glow.height = 64;
    const g = glow.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,232,190,1)");
    grad.addColorStop(0.16, "rgba(240,180,105,.85)");
    grad.addColorStop(0.45, "rgba(217,140,70,.22)");
    grad.addColorStop(1, "rgba(217,140,70,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);

    const draw = () => {
      if (!size) return;
      const R = size * 0.46;
      const mid = size / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      // Night side, with a thin warm rim where the light catches.
      const ball = ctx.createRadialGradient(mid - R * 0.45, mid - R * 0.55, R * 0.1, mid, mid, R);
      ball.addColorStop(0, "#1b1d2b");
      ball.addColorStop(0.6, "#0d0f19");
      ball.addColorStop(1, "#090a11");
      ctx.globalAlpha = 1;
      ctx.fillStyle = ball;
      ctx.beginPath();
      ctx.arc(mid, mid, R, 0, 7);
      ctx.fill();
      const rim = ctx.createLinearGradient(mid - R, mid - R, mid + R * 0.4, mid + R * 0.6);
      rim.addColorStop(0, "rgba(232,208,160,.85)");
      rim.addColorStop(0.55, "rgba(217,159,92,.1)");
      rim.addColorStop(1, "rgba(217,159,92,0)");
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      if (!data) return;

      const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
      const dot = Math.max(1.1, size / 430);
      const lit: [number, number, number][] = [];
      let best = 18 * 18;
      let found = -1;
      ctx.fillStyle = "#b9ad95";
      for (let i = 0; i < n; i++) {
        const x0 = P[i * 3], y0 = P[i * 3 + 1], z0 = P[i * 3 + 2];
        const x = x0 * cy + z0 * sy;
        const z1 = z0 * cy - x0 * sy;
        const y = y0 * cp - z1 * sp;
        const z = y0 * sp + z1 * cp;
        if (z < 0.02) continue;
        const px = mid + x * R;
        const py = mid - y * R;
        const c = C[i];
        if (pointer && c >= 0) {
          const d = (pointer.x - px) ** 2 + (pointer.y - py) ** 2;
          if (d < best) [best, found] = [d, c];
        }
        const letters = c >= 0 ? (counts.current[data.codes[c]] ?? 0) : 0;
        if (letters > order[i]) lit.push([px, py, z * Math.min(1, 0.72 + Math.log10(letters) * 0.1)]);
        else {
          ctx.globalAlpha = 0.14 + z * (c >= 0 && data.codes[c] === shown ? 0.86 : 0.5);
          ctx.fillRect(px - dot / 2, py - dot / 2, dot, dot);
        }
      }
      ctx.globalCompositeOperation = "lighter";
      for (const [x, y, a] of lit) {
        const s = dot * 12;
        ctx.globalAlpha = a;
        ctx.drawImage(glow, x - s / 2, y - s / 2, s, s);
      }
      ctx.globalCompositeOperation = "source-over";

      const code = found >= 0 ? data.codes[found] : null;
      if (pointer && code) setHover({ code, x: pointer.x, y: pointer.y });
      if (code !== shown) {
        shown = code;
        if (!code) setHover(null);
      }
    };

    const loop = () => {
      frame = 0;
      if (!drag) yaw += pointer ? spin * 0.15 : spin;
      draw();
      if (visible && !still) frame = requestAnimationFrame(loop);
    };
    const once = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    repaint.current = once;

    const resize = new ResizeObserver(([e]) => {
      size = e.contentRect.width;
      dpr = Math.min(devicePixelRatio, 2);
      canvas.width = canvas.height = Math.round(size * dpr);
      once();
    });
    resize.observe(canvas);

    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) return;
      once();
      if (data) return;
      fetch("/globe.json", { signal: abort.signal })
        .then((r) => r.json())
        .then((d: Data) => {
          n = d.dots.length / 3;
          P = new Float32Array(n * 3);
          C = new Int16Array(n);
          order = new Int16Array(n);
          const perCountry = new Map<number, number[]>();
          for (let i = 0; i < n; i++) {
            const lon = (d.dots[i * 3] / 10) * RAD;
            const lat = (d.dots[i * 3 + 1] / 10) * RAD;
            P[i * 3] = Math.cos(lat) * Math.sin(lon);
            P[i * 3 + 1] = Math.sin(lat);
            P[i * 3 + 2] = Math.cos(lat) * Math.cos(lon);
            C[i] = d.dots[i * 3 + 2];
            perCountry.set(C[i], [...(perCountry.get(C[i]) ?? []), i]);
          }
          // A fixed shuffle, so the same dots light up for everyone.
          for (const list of perCountry.values()) {
            list.sort((a, b) => ((a * 7919) % 10007) - ((b * 7919) % 10007));
            list.forEach((i, k) => (order[i] = k));
          }
          data = d;
          once();
        })
        .catch(() => {});
    }, { rootMargin: "200px" });
    seen.observe(canvas);

    const at = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) =>
      canvas.addEventListener(type, fn, { signal: abort.signal });
    on("pointerdown", (e) => {
      drag = { ...at(e), moved: false };
      canvas.setPointerCapture(e.pointerId);
    });
    on("pointermove", (e) => {
      const p = at(e);
      if (drag) {
        const k = 1 / (size * 0.46);
        yaw += (p.x - drag.x) * k;
        // Vertical swipes on touch screens belong to the page.
        if (e.pointerType !== "touch") pitch = Math.max(-1.1, Math.min(1.1, pitch + (p.y - drag.y) * k));
        if (!still) spin = Math.sign(p.x - drag.x || spin) * 0.0011;
        drag = { ...p, moved: true };
      }
      pointer = p;
      once();
    });
    const leave = () => {
      drag = null;
      pointer = null;
      once();
    };
    on("pointerup", (e) => {
      drag = null;
      if (e.pointerType === "touch") setTimeout(leave, 2500);
    });
    on("pointercancel", leave);
    on("pointerleave", leave);
    on("keydown", (e) => {
      const turn = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }[e.key];
      if (!turn) return;
      e.preventDefault();
      yaw += turn[0];
      pitch = Math.max(-1.1, Math.min(1.1, pitch + turn[1]));
      once();
    });

    return () => {
      abort.abort();
      resize.disconnect();
      seen.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const n = hover ? (countries[hover.code] ?? 0) : 0;
  return (
    <div className={cn("relative aspect-square", className)}>
      <div aria-hidden className="absolute -inset-[8%] rounded-full bg-[radial-gradient(closest-side,rgb(217_159_92/.13),transparent)]" />
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label="A globe with a light for each letter from a country. Use the arrow keys to turn it. The same numbers are in the list below."
        className="relative h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
      />
      {hover && (
        <p
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+14px)] bg-night/85 px-3 py-1.5 text-center whitespace-nowrap backdrop-blur-sm"
          style={{ left: hover.x, top: hover.y }}
        >
          <span className="block font-fell text-lg leading-tight">{countryName(hover.code)}</span>
          <span className="font-mono text-xs text-ash">
            {n ? `${n.toLocaleString("en-US")} ${n === 1 ? "letter" : "letters"}` : "no letters yet"}
          </span>
        </p>
      )}
    </div>
  );
}

// Samples land into evenly spaced dots, each tagged with its country.
//   node scripts/art/globe.mjs   ->  public/globe.json, lib/countries.json
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoContains, geoCentroid, geoBounds } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const iso = require("i18n-iso-countries");
const topo = JSON.parse(readFileSync(require.resolve("world-atlas/countries-50m.json"), "utf8"));
const shapes = feature(topo, topo.objects.countries).features
  .filter((f) => f.properties.name !== "Antarctica")
  .map((f) => ({ f, code: f.id ? iso.numericToAlpha2(f.id) : f.properties.name === "Kosovo" ? "XK" : undefined, box: geoBounds(f) }));

const inBox = ([[w, s], [e, n]], [x, y]) => y >= s && y <= n && (w <= e ? x >= w && x <= e : x >= w || x <= e);

const codes = [];
const index = new Map();
const idx = (c) => {
  if (!c) return -1;
  if (!index.has(c)) { index.set(c, codes.length); codes.push(c); }
  return index.get(c);
};

const N = 21000;
const golden = Math.PI * (3 - Math.sqrt(5));
const dots = [];
for (let i = 0; i < N; i++) {
  const y = 1 - (i / (N - 1)) * 2;
  const lat = (Math.asin(y) * 180) / Math.PI;
  if (lat < -58) continue;
  const lon = ((((i * golden * 180) / Math.PI) % 360) + 540) % 360 - 180;
  const hit = shapes.find((s) => inBox(s.box, [lon, lat]) && geoContains(s.f, [lon, lat]));
  if (hit) dots.push([lon, lat, idx(hit.code)]);
}
// Small countries can slip between samples. Give each one a dot of its own.
const seen = new Set(dots.map((d) => d[2]));
for (const s of shapes) {
  const i = idx(s.code);
  if (i >= 0 && !seen.has(i)) { const [x, y] = geoCentroid(s.f); dots.push([x, y, i]); seen.add(i); }
}
const centers = codes.map((c) => {
  const own = shapes.filter((s) => s.code === c);
  const [x, y] = geoCentroid(own[0].f);
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
});
const flat = dots.flatMap(([x, y, c]) => [Math.round(x * 10), Math.round(y * 10), c]);
writeFileSync("public/globe.json", JSON.stringify({ codes, centers, dots: flat }));

const all = new Set([...Object.keys(iso.getAlpha2Codes()), "XK"]);
writeFileSync("lib/countries.json", JSON.stringify([...all].sort()));
console.log(dots.length, "dots,", codes.length, "countries on the globe,", all.size, "selectable");

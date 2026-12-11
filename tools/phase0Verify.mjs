// DEV: verifikasi set final Phase 0 (centroid asli gedung) terhadap semua syarat.
import { readFileSync } from 'node:fs';

const els = JSON.parse(readFileSync(new URL('../osm_buildings_cache.json', import.meta.url), 'utf8').replace(/^\uFEFF/, '')).elements;
const roads = JSON.parse(readFileSync(new URL('../osm_roads_cached.json', import.meta.url), 'utf8').replace(/^\uFEFF/, '')).elements.filter(w => w.geometry && w.tags?.highway);

const distM = (a, b) => {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(Math.min(1, h)));
};
function distToSegment(p, a, b) {
  const kx = 111320 * Math.cos((p.lat * Math.PI) / 180), ky = 110574;
  const px = (p.lon - a.lon) * kx, py = (p.lat - a.lat) * ky;
  const bx = (b.lon - a.lon) * kx, by = (b.lat - a.lat) * ky;
  const l2 = bx * bx + by * by;
  if (!l2) return Math.hypot(px, py);
  const t = Math.max(0, Math.min(1, (px * bx + py * by) / l2));
  return Math.hypot(px - t * bx, py - t * by);
}
const distLine = (p, pts) => {
  if (!pts?.length) return Infinity;
  if (pts.length === 1) return distM(p, pts[0]);
  let b = Infinity;
  for (let i = 0; i < pts.length - 1; i++) b = Math.min(b, distToSegment(p, pts[i], pts[i + 1]));
  return b;
};
const inPoly = (p, pts) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].lon, yi = pts[i].lat, xj = pts[j].lon, yj = pts[j].lat;
    if (((yi > p.lat) !== (yj > p.lat)) && (p.lon < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
};
const water = els.filter(e => e.tags?.waterway || e.tags?.natural === 'water');
const waterD = p => {
  let b = Infinity;
  for (const w of water) {
    if (!w.geometry) continue;
    if (w.tags?.natural === 'water' && w.geometry.length > 3 && inPoly(p, w.geometry)) return 0;
    b = Math.min(b, distLine(p, w.geometry));
  }
  return b;
};
const roadD = p => {
  let b = Infinity, name = '';
  for (const r of roads) { const d = distLine(p, r.geometry); if (d < b) { b = d; name = r.tags?.name || '(dalam kawasan)'; } }
  return { d: b, name };
};

const OLD = {
  G: [-7.3330, 112.7525], D: [-7.3325, 112.7515], CC: [-7.3319, 112.7505], IP: [-7.3328, 112.7525],
  A1: [-7.3322, 112.7535], A2: [-7.3315, 112.7555], A3: [-7.3305, 112.7560], A4: [-7.3295, 112.7575],
  N1: [-7.3330, 112.7540], N2: [-7.3325, 112.7560], N3: [-7.3305, 112.7580], N4: [-7.3290, 112.7590],
  S1: [-7.3315, 112.7520], S2: [-7.3305, 112.7535], S3: [-7.3290, 112.7560], S4: [-7.3275, 112.7585],
  T11: [-7.3300, 112.7520], T01: [-7.3290, 112.7550], T04: [-7.3305, 112.7575], T08: [-7.3290, 112.7540],
  T02: [-7.3315, 112.7515], T10: [-7.3280, 112.7570], T09: [-7.3295, 112.7550],
};

const NEW = {
  A2: [-7.331862, 112.755390],
  N2: [-7.332688, 112.755352],
  A3: [-7.329821, 112.756400],
  T04: [-7.331029, 112.758141],
  N3: [-7.330841, 112.758641],
  T01: [-7.329157, 112.755143],
  T09: [-7.329186, 112.754540],
};

const final = {};
for (const [k, v] of Object.entries(OLD)) final[k] = NEW[k] ? { lat: NEW[k][0], lon: NEW[k][1] } : { lat: v[0], lon: v[1] };

console.log('marker | baru lat,lon | geser(m) | jalan(m, nama) | air(m) | gap terdekat(m)');
for (const k of Object.keys(NEW)) {
  const p = final[k], o = { lat: OLD[k][0], lon: OLD[k][1] };
  const r = roadD(p);
  const others = Object.entries(final).filter(([kk]) => kk !== k);
  let gap = Infinity, other = '';
  for (const [kk, q] of others) { const d = distM(p, q); if (d < gap) { gap = d; other = kk; } }
  console.log(`${k.padEnd(4)} | ${p.lat.toFixed(6)},${p.lon.toFixed(6)} | ${Math.round(distM(o, p))} | ${Math.round(r.d)} (${r.name.slice(0, 24)}) | ${Math.round(waterD(p))} | ${Math.round(gap)} (${other})`);
}

console.log('\npasangan < 40 m:');
const keys = Object.keys(final);
let bad = 0;
for (let i = 0; i < keys.length; i++) {
  for (let j = i + 1; j < keys.length; j++) {
    const d = distM(final[keys[i]], final[keys[j]]);
    if (d < 40) { bad++; console.log(`  ${keys[i]} - ${keys[j]}: ${Math.round(d)} m`); }
  }
}
if (!bad) console.log('  (tidak ada)');

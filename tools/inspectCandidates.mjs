// DEV: bandingkan kandidat gedung untuk tiap marker (radius gerak + syarat).
import { readFileSync } from 'node:fs';

const els = JSON.parse(readFileSync(new URL('../osm_buildings_cache.json', import.meta.url), 'utf8').replace(/^\uFEFF/, '')).elements;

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
  let t = Math.max(0, Math.min(1, (px * bx + py * by) / l2));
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

const roads = JSON.parse(readFileSync(new URL('../osm_roads_cached.json', import.meta.url), 'utf8').replace(/^\uFEFF/, '')).elements.filter(w => w.geometry && w.tags?.highway);
const water = els.filter(e => e.tags?.waterway || e.tags?.natural === 'water');
const bld = els.filter(e => e.tags?.building && e.geometry?.length > 3).map(e => {
  const c = { lat: e.geometry.reduce((s, p) => s + p.lat, 0) / e.geometry.length, lon: e.geometry.reduce((s, p) => s + p.lon, 0) / e.geometry.length };
  return { id: e.id, pts: e.geometry, c, name: e.tags.name || '' };
});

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

const CUR = {
  G: [-7.3330, 112.7525], D: [-7.3325, 112.7515], CC: [-7.3319, 112.7505], IP: [-7.3328, 112.7525],
  A1: [-7.3322, 112.7535], A2: [-7.3315, 112.7555], A3: [-7.3305, 112.7560], A4: [-7.3295, 112.7575],
  N1: [-7.3330, 112.7540], N2: [-7.3325, 112.7560], N3: [-7.3305, 112.7580], N4: [-7.3290, 112.7590],
  S1: [-7.3315, 112.7520], S2: [-7.3305, 112.7535], S3: [-7.3290, 112.7560], S4: [-7.3275, 112.7585],
  T11: [-7.3300, 112.7520], T01: [-7.3290, 112.7550], T04: [-7.3305, 112.7575], T08: [-7.3290, 112.7540],
  T02: [-7.3315, 112.7515], T10: [-7.3280, 112.7570], T09: [-7.3295, 112.7550],
};

const FIX = process.argv[2] ? process.argv[2].split(',') : ['A2', 'N2', 'A3', 'T04', 'N3', 'T08', 'T01', 'T09', 'S3'];
const RADIUS = Number(process.argv[3] || 250);

for (const k of FIX) {
  const o = { lat: CUR[k][0], lon: CUR[k][1] };
  const others = Object.entries(CUR).filter(([kk]) => kk !== k).map(([, v]) => ({ lat: v[0], lon: v[1] }));
  console.log(`\n### ${k} @ ${o.lat},${o.lon}  (radius ${RADIUS} m)`);
  const rows = bld
    .map(b => ({ b, move: distM(o, b.c) }))
    .filter(x => x.move <= RADIUS)
    .map(x => ({ ...x, w: waterD(x.b.c), r: roadD(x.b.c), gap: Math.min(...others.map(p => distM(x.b.c, p))) }))
    .filter(x => x.w >= 10 && x.r.d <= 60)
    .sort((a, b) => a.move - b.move)
    .slice(0, 8);
  if (!rows.length) { console.log('  (tidak ada kandidat memenuhi syarat)'); continue; }
  rows.forEach(x => console.log(
    `  #${x.b.id} ${x.b.name ? '(' + x.b.name + ')' : ''} geser ${Math.round(x.move)}m | jalan ${Math.round(x.r.d)}m ${x.r.name.slice(0, 26)} | air ${Math.round(x.w)}m | gap ${Math.round(x.gap)}m`,
  ));
}

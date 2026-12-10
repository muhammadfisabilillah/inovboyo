// DEV-TIME saja: usulkan posisi marker aset dari data OSM (gedung + kanal).
// Jalankan: node tools/proposeMarkerPositions.mjs
// Tidak menulis file aplikasi — hanya mencetak tabel usulan.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const OUT_CACHE = new URL('../osm_buildings_cache.json', import.meta.url);
const ENDPOINTS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

// Bbox lebih rapat dari osm_roads_cached.json: inti kawasan SIER.
const BBOX = [-7.3390, 112.7480, -7.3230, 112.7665];

const QUERY = `[out:json][timeout:120];
(
  way["building"](${BBOX.join(',')});
  way["waterway"](${BBOX.join(',')});
  relation["waterway"](${BBOX.join(',')});
);
out geom;`;

async function fetchOsm() {
  if (existsSync(OUT_CACHE)) {
    const raw = readFileSync(OUT_CACHE, 'utf8').replace(/^\uFEFF/, '');
    const j = JSON.parse(raw);
    if (j.elements?.length) {
      console.log('pakai cache:', OUT_CACHE.pathname, '|', j.elements.length, 'elemen');
      return j.elements;
    }
  }
  for (const ep of ENDPOINTS) {
    try {
      const res = await fetch(ep + '?data=' + encodeURIComponent(QUERY), { signal: AbortSignal.timeout(120000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      if (j.elements?.length) {
        writeFileSync(OUT_CACHE, JSON.stringify(j));
        console.log('fetch OK dari', ep, '|', j.elements.length, 'elemen');
        return j.elements;
      }
    } catch (e) {
      console.warn('endpoint gagal:', ep, e.message);
    }
  }
  throw new Error('semua endpoint Overpass gagal (dan tidak ada cache)');
}

const elements = await fetchOsm();

// === Utilitas geometri ===
const distM = (a, b) => {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(Math.min(1, h)));
};

// jarak titik ke segmen garis (meter, proyeksi datar lokal)
function distToSegment(p, a, b) {
  const kx = 111320 * Math.cos((p.lat * Math.PI) / 180);
  const ky = 110574;
  const px = (p.lon - a.lon) * kx, py = (p.lat - a.lat) * ky;
  const bx = (b.lon - a.lon) * kx, by = (b.lat - a.lat) * ky;
  const len2 = bx * bx + by * by;
  if (len2 === 0) return Math.hypot(px, py);
  let t = (px * bx + py * by) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - t * bx, py - t * by);
}

const distToLine = (p, pts) => {
  if (!pts?.length) return Infinity;
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    best = Math.min(best, distToSegment(p, pts[i], pts[i + 1]));
  }
  if (pts.length === 1) best = Math.min(best, distM(p, pts[0]));
  return best;
};

const centroid = (pts) => {
  let n = 0, lat = 0, lon = 0;
  for (let i = 0; i < pts.length - 1; i++) { // ring terbuka: abaikan titik terakhir (= pertama)
    lat += pts[i].lat; lon += pts[i].lon; n++;
  }
  return { lat: lat / n, lon: lon / n };
};

const areaM2 = (pts) => {
  if (pts.length < 3) return 0;
  const kx = 111320 * Math.cos((pts[0].lat * Math.PI) / 180);
  const ky = 110574;
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const x1 = pts[i].lon * kx, y1 = pts[i].lat * ky;
    const x2 = pts[i + 1].lon * kx, y2 = pts[i + 1].lat * ky;
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s) / 2;
};

// titik di dalam poligon (ray casting)
const inPolygon = (p, pts) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].lon, yi = pts[i].lat;
    const xj = pts[j].lon, yj = pts[j].lat;
    if (((yi > p.lat) !== (yj > p.lat)) && (p.lon < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
};

// === Data: bangunan & air ===
const buildings = elements
  .filter(e => e.type === 'way' && e.tags?.building && e.geometry?.length > 3)
  .map(e => ({ id: e.id, pts: e.geometry, area: areaM2(e.geometry), c: centroid(e.geometry) }))
  .filter(b => b.area > 150); // abaikan struktur kecil

const water = elements.filter(e => e.tags?.waterway || e.tags?.natural === 'water');

// jalan (dari cache Overpass sebelumnya)
let roads = [];
try {
  const raw = readFileSync(new URL('../osm_roads_cached.json', import.meta.url), 'utf8').replace(/^\uFEFF/, '');
  roads = JSON.parse(raw).elements.filter(w => w.geometry && w.tags?.highway);
} catch { console.warn('cache jalan tidak ada — jarak jalan tidak dihitung'); }

const distToWater = (p) => {
  let best = Infinity;
  for (const w of water) {
    if (!w.geometry) continue;
    if (w.tags?.natural === 'water' && w.geometry.length > 3 && inPolygon(p, w.geometry)) return 0;
    best = Math.min(best, distToLine(p, w.geometry));
  }
  return best;
};

const distToRoad = (p) => {
  let best = Infinity, name = '';
  for (const r of roads) {
    const d = distToLine(p, r.geometry);
    if (d < best) { best = d; name = r.tags?.name || '(jalan dalam kawasan)'; }
  }
  return { d: best, name };
};

// === Marker saat ini ===
const MAP_NODE_COORDS = {
  G: { lat: -7.3330, lon: 112.7525 },
  D: { lat: -7.3325, lon: 112.7515 },
  CC: { lat: -7.3319, lon: 112.7505 },
  IP: { lat: -7.3328, lon: 112.7525 },
  A1: { lat: -7.3322, lon: 112.7535 },
  A2: { lat: -7.3315, lon: 112.7555 },
  A3: { lat: -7.3305, lon: 112.7560 },
  A4: { lat: -7.3295, lon: 112.7575 },
  N1: { lat: -7.3330, lon: 112.7540 },
  N2: { lat: -7.3325, lon: 112.7560 },
  N3: { lat: -7.3305, lon: 112.7580 },
  N4: { lat: -7.3290, lon: 112.7590 },
  S1: { lat: -7.3315, lon: 112.7520 },
  S2: { lat: -7.3305, lon: 112.7535 },
  S3: { lat: -7.3290, lon: 112.7560 },
  S4: { lat: -7.3275, lon: 112.7585 },
  T11: { lat: -7.3300, lon: 112.7520 },
  T01: { lat: -7.3290, lon: 112.7550 },
  T04: { lat: -7.3305, lon: 112.7575 },
  T08: { lat: -7.3290, lon: 112.7540 },
  T02: { lat: -7.3315, lon: 112.7515 },
  T10: { lat: -7.3280, lon: 112.7570 },
  T09: { lat: -7.3295, lon: 112.7550 },
};

const FIX = ['A2', 'N2', 'A3', 'T04', 'N3', 'T08', 'T01', 'T09', 'S3'];
const IMMOVABLE = Object.keys(MAP_NODE_COORDS).filter(k => !FIX.includes(k));

// === Diagnosa posisi lama ===
console.log('\n=== POSISI LAMA ===');
for (const k of FIX) {
  const p = MAP_NODE_COORDS[k];
  const r = distToRoad(p);
  const w = distToWater(p);
  const inB = buildings.find(b => inPolygon(p, b.pts));
  console.log(`${k.padEnd(4)} jalan ${Math.round(r.d).toString().padStart(5)}m (${r.name}) | air ${Math.round(w).toString().padStart(5)}m | gedung ${inB ? '#' + inB.id : '—'}`);
}

// === Kandidat: gedung terdekat yang memenuhi syarat ===
const MIN_GAP = 40; // antar marker
const MAX_ROAD = 60;

const placed = Object.fromEntries(Object.entries(MAP_NODE_COORDS).map(([k, v]) => [k, { ...v }]));

console.log('\n=== USULAN POSISI BARU ===');
console.log('marker | lama -> baru | geser(m) | gedung OSM | luas(m2) | jalan(m, nama) | air(m) | jarak marker(m)');

for (const k of FIX) {
  const old = MAP_NODE_COORDS[k];
  const others = Object.entries(placed).filter(([ok]) => ok !== k).map(([, v]) => v);

  // urutkan gedung berdasarkan jarak centroid ke posisi lama (geser minimal)
  const cands = buildings
    .map(b => ({ b, move: distM(old, b.c) }))
    .sort((x, y) => x.move - y.move);

  let pick = null;
  let relaxed = '';
  for (const { b, move } of cands) {
    if (move > 400) break; // jangan pindah blok jauh
    const p = b.c;
    const w = distToWater(p);
    if (w < 10) continue;
    const r = distToRoad(p);
    if (r.d > MAX_ROAD) continue;
    const gap = Math.min(...others.map(o => distM(p, o)));
    if (gap < MIN_GAP) continue;
    pick = { p, b, move, w, r, gap };
    break;
  }

  if (!pick) {
    // longgarkan: abaikan syarat marker-gap, tetap hindari air & jalan jauh
    for (const { b, move } of cands) {
      if (move > 400) break;
      const p = b.c;
      const w = distToWater(p);
      if (w < 10) continue;
      const r = distToRoad(p);
      if (r.d > MAX_ROAD) continue;
      const gap = Math.min(...others.map(o => distM(p, o)));
      pick = { p, b, move, w, r, gap };
      relaxed = ' (gap dilonggarkan)';
      break;
    }
  }

  if (!pick) {
    console.log(`${k.padEnd(4)} | TIDAK ADA KANDIDAT memenuhi syarat`);
    continue;
  }

  placed[k] = pick.p;
  console.log(
    `${k.padEnd(4)} | ${old.lat.toFixed(5)},${old.lon.toFixed(5)} -> ${pick.p.lat.toFixed(5)},${pick.p.lon.toFixed(5)} | ` +
    `${Math.round(pick.move)} | #${pick.b.id} | ${Math.round(pick.b.area)} | ${Math.round(pick.r.d)} (${pick.r.name.slice(0, 28)}) | ${Math.round(pick.w)} | ${Math.round(pick.gap)}${relaxed}`,
  );
}

// === Cek akhir: jarak antar marker yang berdekatan ===
console.log('\n=== PASANGAN MARKER < 60 m (setelah usulan) ===');
const keys = Object.keys(placed);
for (let i = 0; i < keys.length; i++) {
  for (let j = i + 1; j < keys.length; j++) {
    const d = distM(placed[keys[i]], placed[keys[j]]);
    if (d < 60) console.log(`  ${keys[i]} - ${keys[j]}: ${Math.round(d)} m`);
  }
}

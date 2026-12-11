// Pra-kompute geometri ruas status (MAP_EDGES) + posisi marker aset.
// Jalankan sekali: node tools/precomputeSegments.mjs (butuh internet).
// Hasil ditulis ke src/data/segmentGeometry.ts — tidak ada panggilan OSRM
// saat aplikasi berjalan untuk daftar ruas tetap ini.
import { readFileSync, writeFileSync } from 'node:fs';

const OSRM = 'https://router.project-osrm.org/route/v1/driving';
const CONCURRENCY = 3; // jangan banjir server publik
const CACHE = new URL('../segment_cache.json', import.meta.url);
const OUT = new URL('../src/data/segmentGeometry.ts', import.meta.url);

// === Titik status (sama dengan MAP_NODE_COORDS di src/utils/mapGeo.ts) ===
const MAP_NODE_COORDS = {
  G: { lat: -7.3330, lon: 112.7525 },
  D: { lat: -7.3325, lon: 112.7515 },
  CC: { lat: -7.3319, lon: 112.7505 },
  IP: { lat: -7.3328, lon: 112.7525 },
  A1: { lat: -7.3322, lon: 112.7535 },
  A2: { lat: -7.331862, lon: 112.755390 },
  A3: { lat: -7.329821, lon: 112.756400 },
  A4: { lat: -7.3295, lon: 112.7575 },
  N1: { lat: -7.3330, lon: 112.7540 },
  N2: { lat: -7.332688, lon: 112.755352 },
  N3: { lat: -7.330841, lon: 112.758641 },
  N4: { lat: -7.3290, lon: 112.7590 },
  S1: { lat: -7.3315, lon: 112.7520 },
  S2: { lat: -7.3305, lon: 112.7535 },
  S3: { lat: -7.3290, lon: 112.7560 },
  S4: { lat: -7.3275, lon: 112.7585 },
  T11: { lat: -7.3300, lon: 112.7520 },
  T01: { lat: -7.329157, lon: 112.755143 },
  T04: { lat: -7.331029, lon: 112.758141 },
  T08: { lat: -7.3290, lon: 112.7540 },
  T02: { lat: -7.3315, lon: 112.7515 },
  T10: { lat: -7.3280, lon: 112.7570 },
  T09: { lat: -7.329186, lon: 112.754540 },
};

// === Ruas status (sama dengan MAP_EDGES) ===
const MAP_EDGES = [
  { k: 'G-D', a: 'G', b: 'D' },
  { k: 'D-A1', a: 'D', b: 'A1' },
  { k: 'CC-D', a: 'CC', b: 'D' },
  { k: 'D-IP', a: 'D', b: 'IP' },
  { k: 'A1-A2', a: 'A1', b: 'A2' },
  { k: 'A2-A3', a: 'A2', b: 'A3' },
  { k: 'A3-A4', a: 'A3', b: 'A4' },
  { k: 'A1-T11', a: 'A1', b: 'T11' },
  { k: 'T11-N1', a: 'T11', b: 'N1' },
  { k: 'N1-N2', a: 'N1', b: 'N2' },
  { k: 'N2-T04', a: 'N2', b: 'T04' },
  { k: 'T04-N3', a: 'T04', b: 'N3' },
  { k: 'N3-N4', a: 'N3', b: 'N4' },
  { k: 'N2-T01', a: 'N2', b: 'T01' },
  { k: 'T01-A2', a: 'T01', b: 'A2' },
  { k: 'N3-A3', a: 'N3', b: 'A3' },
  { k: 'N4-A4', a: 'N4', b: 'A4' },
  { k: 'A1-S1', a: 'A1', b: 'S1' },
  { k: 'A2-T08', a: 'A2', b: 'T08' },
  { k: 'T08-S2', a: 'T08', b: 'S2' },
  { k: 'A3-T09', a: 'A3', b: 'T09' },
  { k: 'T09-S3', a: 'T09', b: 'S3' },
  { k: 'A4-S4', a: 'A4', b: 'S4' },
  { k: 'S1-T02', a: 'S1', b: 'T02' },
  { k: 'T02-S2', a: 'T02', b: 'S2' },
  { k: 'S2-S3', a: 'S2', b: 'S3' },
  { k: 'S3-T10', a: 'S3', b: 'T10' },
  { k: 'T10-S4', a: 'T10', b: 'S4' },
];

// Jarak meter (haversine) — tidak lagi dipakai untuk validasi cache.
const distM = null;
void distM;

// Cache dianggap valid hanya bila endpoint INPUT saat komputasi sama dengan
// endpoint sekarang (±0.5 m). Geometri OSRM men-snap ke jalan, jadi titik
// pertama/terakhir geometri TIDAK boleh dipakai sebagai pembanding.
const CACHE_TOL_DEG = 5e-6;
function cacheValid(c, a, b) {
  if (!c?.pts || c.pts.length < 2) return false;
  if (!c.from || !c.to) return false; // cache lama tanpa endpoint: route ulang
  return Math.abs(c.from.lat - a.lat) <= CACHE_TOL_DEG
    && Math.abs(c.from.lon - a.lon) <= CACHE_TOL_DEG
    && Math.abs(c.to.lat - b.lat) <= CACHE_TOL_DEG
    && Math.abs(c.to.lon - b.lon) <= CACHE_TOL_DEG;
}

// === Cache: pakai hasil sebelumnya bila ada ===
let cached = {};
try {
  cached = JSON.parse(readFileSync(CACHE, 'utf8').replace(/^\uFEFF/, ''));
} catch { /* belum ada */ }

async function osrm(a, b) {
  const url = `${OSRM}/${a.lon.toFixed(6)},${a.lat.toFixed(6)};${b.lon.toFixed(6)},${b.lat.toFixed(6)}?overview=full&geometries=geojson`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const j = await res.json();
  const route = j?.routes?.[0];
  if (!route?.geometry?.coordinates?.length) throw new Error('no route');
  return {
    pts: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    lenM: route.distance,
  };
}

// Jalankan dengan batas konkurensi
async function pooled(items, worker) {
  const results = [];
  let idx = 0;
  const runners = Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await worker(items[i], i).catch(e => ({ error: e.message }));
    }
  });
  await Promise.all(runners);
  return results;
}

const tasks = MAP_EDGES.map(e => {
  const a = MAP_NODE_COORDS[e.a];
  const b = MAP_NODE_COORDS[e.b];
  const c = cached[e.k];
  return { k: e.k, a, b, cached: c, valid: cacheValid(c, a, b) };
});

const results = await pooled(tasks, async (t) => {
  if (t.valid) {
    console.log('  cache:', t.k);
    return { pts: t.cached.pts, lenM: t.cached.lenM, src: 'cache' };
  }
  if (t.cached) console.log('  stale:', t.k, '(endpoint berubah — route ulang)');
  const r = await osrm(t.a, t.b);
  console.log('  osrm :', t.k, Math.round(r.lenM) + 'm', r.pts.length, 'titik');
  return { pts: r.pts, lenM: r.lenM, src: 'osrm', from: t.a, to: t.b };
});

const out = {};
const cacheOut = {};
let fail = 0;
results.forEach((r, i) => {
  const k = tasks[i].k;
  if (r && r.pts) {
    // TS hanya pts + lenM (sesuai tipe SegmentGeom).
    out[k] = { pts: r.pts, lenM: Math.round(r.lenM) };
    // Cache menyimpan endpoint input untuk validasi di run berikutnya.
    cacheOut[k] = {
      pts: r.pts,
      lenM: Math.round(r.lenM),
      from: r.from ?? tasks[i].cached?.from,
      to: r.to ?? tasks[i].cached?.to,
    };
  } else {
    out[k] = null;
    fail++;
    console.log('GAGAL:', k, r?.error);
  }
});

console.log('ruas OK:', MAP_EDGES.length - fail, '| gagal:', fail);

// === Tulis TS + cache ===
const ts = `// Geometri ruas status (MAP_EDGES) & marker aset — di-pra-kompute via OSRM
// (demo server, gratis) pada ${new Date().toISOString().slice(0, 10)}.
// Aplikasi TIDAK memanggil OSRM untuk ruas ini — geometri sudah statis.
// Regenerasi: node tools/precomputeSegments.mjs

export interface SegmentGeom {
  pts: [number, number][]; // [lat, lon]
  lenM: number;
}

// Ruas status yang gagal di-route: null → fallback garis putus di GeoMap.
export const SEGMENT_GEOM: Record<string, SegmentGeom | null> = ${JSON.stringify(out, null, 1)};

// Posisi aset: snap ke jalan OSM terdekat (dari cache Overpass) bila selisih
// < 60 m; kalau lebih, tetap dipakai & dilaporkan di konsol dev.
`;

writeFileSync(OUT, ts);
writeFileSync(CACHE, JSON.stringify(cacheOut, null, 1));
console.log('ditulis:', OUT.pathname, '&', CACHE.pathname);

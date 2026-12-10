// Ekstrak geometri jalan OSM (Overpass) di kawasan SIER -> graph node+edge
// yang siap dipakai routing di GeoMap. Hasil ditulis ke src/data/roadGraph.ts.
// Jalankan sekali: node tools/buildRoadGraph.mjs (butuh koneksi internet ke Overpass).
import { writeFileSync } from 'node:fs';

const BBOX = [-7.3390, 112.7480, -7.3230, 112.7665]; // [minLat, minLon, maxLat, maxLon]
const ENDPOINTS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

const QUERY = `[out:json][timeout:90];way["highway"~"primary|tertiary|unclassified"](${BBOX.join(',')});out geom;`;

// Cache hasil Overpass agar tidak menembus rate-limit saat iterasi.
const CACHE_ROADS = new URL('../osm_roads_cached.json', import.meta.url);

async function fetchRoads() {
  // 1) Coba cache hasil sebelumnya (jika pernah sukses).
  try {
    const { readFileSync, existsSync } = await import('node:fs');
    if (existsSync(CACHE_ROADS)) {
      const raw = readFileSync(CACHE_ROADS, 'utf8').replace(/^\uFEFF/, '');
      const j = JSON.parse(raw);
      if (j.elements?.length) { console.log('pakai cache:', CACHE_ROADS.pathname); return j.elements; }
    }
  } catch { /* cache tidak ada, lanjut fetch */ }

  for (const ep of ENDPOINTS) {
    try {
      const res = await fetch(ep + '?data=' + encodeURIComponent(QUERY), { signal: AbortSignal.timeout(90000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (json.elements?.length) {
        const { writeFileSync } = await import('node:fs');
        writeFileSync(CACHE_ROADS, JSON.stringify(json));
        console.log('fetch OK dari', ep, '-', json.elements.length, 'ways (di-cache)');
        return json.elements;
      }
    } catch (e) {
      console.warn('endpoint gagal:', ep, e.message);
    }
  }
  throw new Error('semua endpoint Overpass gagal (dan tidak ada cache)');
}

const roads = (await fetchRoads()).filter(w => {
  const hw = w.tags?.highway;
  // Buang gang parkir/driveway/pejalan: bikin peta berisik & rute aneh.
  return hw && ['primary', 'tertiary', 'unclassified', 'residential'].includes(hw);
});
console.log('ways diterima (terfilter):', roads.length);

// === Rakit node unik berdasarkan koordinat dibulat (~0.5 m) ===
const nodeKey = (lat, lon) => `${lat.toFixed(6)},${lon.toFixed(6)}`;
const nodes = new Map(); // key -> {id, lat, lon}
const edges = [];        // {a, b, name, hw, pts:[[lat,lon]...]}

function getNode(lat, lon) {
  const k = nodeKey(lat, lon);
  if (!nodes.has(k)) nodes.set(k, { id: nodes.size, lat, lon });
  return nodes.get(k).id;
}

for (const way of roads) {
  if (!way.geometry?.length) continue;
  const name = way.tags?.name || '(jalan dalam kawasan)';
  const hw = way.tags?.highway || 'unclassified';
  const ids = way.geometry.map(p => getNode(p.lat, p.lon));
  for (let i = 0; i < ids.length - 1; i++) {
    edges.push({ a: ids[i], b: ids[i + 1], name, hw, pts: [[way.geometry[i].lat, way.geometry[i].lon], [way.geometry[i + 1].lat, way.geometry[i + 1].lon]] });
  }
}

// === Ringkas: gabungkan edge segmen yang punya hanya 2 derajat koneksi jadi
// satu polyline panjang (biar file kecil) ===
const nodeEdges = new Map(); // nodeId -> [edgeIdx]
edges.forEach((e, i) => {
  for (const n of [e.a, e.b]) {
    if (!nodeEdges.has(n)) nodeEdges.set(n, []);
    nodeEdges.get(n).push(i);
  }
});

const used = new Set();
const merged = [];
for (let i = 0; i < edges.length; i++) {
  if (used.has(i)) continue;
  used.add(i);
  const e = edges[i];
  const pts = [e.a, e.b];

  // Extend dari kedua ujung selalu node hanya punya 2 edge (linear chain)
  for (const dir of [1, -1]) {
    let cur = dir === 1 ? e.b : e.a;
    let prevIdx = i;
    while (true) {
      const list = (nodeEdges.get(cur) || []).filter(x => x !== prevIdx && !used.has(x));
      if (list.length !== 1) break;
      const nxt = list[0];
      const ne = edges[nxt];
      const other = ne.a === cur ? ne.b : ne.a;
      // degree of "other"?
      const deg = (nodeEdges.get(other) || []).length;
      used.add(nxt);
      if (dir === 1) pts.push(other);
      else pts.unshift(other);
      prevIdx = nxt;
      cur = other;
      if (deg !== 2) break; // berhenti di persimpangan
    }
  }

  merged.push({ name: e.name, hw: e.hw, pts });
}

console.log('node unik:', nodes.size, '-> polyline:', merged.length);

// === Tulis file TS ===
const nodeArr = Array.from(nodes.values()).map(n => [round6(n.lat), round6(n.lon)]);
function round6(x) { return Math.round(x * 1e6) / 1e6; }

const out = `// Jalan kawasan SIER — diekstrak dari OpenStreetMap (Overpass API) pada
// ${new Date().toISOString().slice(0, 10)}. Sumber: (c) OpenStreetMap contributors, ODbL.
// Dipakai untuk routing yang mengikuti geometri jalan asli di GeoMap.

export interface RoadNode { id: number; lat: number; lon: number; }
export interface RoadSegment { name: string; hw: string; pts: number[]; } // indeks ke ROAD_NODES

export const ROAD_NODES: [number, number][] = ${JSON.stringify(nodeArr)};

export const ROAD_SEGMENTS: RoadSegment[] = ${JSON.stringify(merged, null, 1)};
`;

writeFileSync(new URL('../src/data/roadGraph.ts', import.meta.url), out);
console.log('ditulis: src/data/roadGraph.ts');

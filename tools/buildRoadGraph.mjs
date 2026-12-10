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

// === Rakit node unik ===
// OSM memakai koordinat node sendiri per way; node kembar (persimpangan yang
// tiap way-nya punya titik sendiri) bisa berselisih beberapa cm. Gabungkan
// semua titik yang jaraknya < 1 m supaya graf tersambung (tidak pecah).
const CELL = 1e-5; // ~1.1 m per sel
const cellKey = (lat, lon) => `${Math.round(lat / CELL)},${Math.round(lon / CELL)}`;
const cellNode = new Map(); // cellKey -> nodeId yang sudah ada di sel itu
const nodes = new Map();    // id -> {id, lat, lon}
const edges = [];           // {a, b, name, hw}

function approxEq(a, b) {
  // 1e-5 derajat ≈ 1.1 m (lat) / 1.1 m (lon di khatulistiwa). Kalau mau lebih
  // toleran (2 m), naikkan ke 2e-5.
  return Math.abs(a - b) <= CELL;
}

function getNode(lat, lon) {
  const ck = cellKey(lat, lon);
  // cek sel ini + 8 sel tetangga (titik bisa jatuh di sisi sel berbeda)
  const [cx, cy] = ck.split(',').map(Number);
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const cand = cellNode.get(`${cx + dx},${cy + dy}`);
      if (cand === undefined) continue;
      const n = nodes.get(cand);
      if (approxEq(n.lat, lat) && approxEq(n.lon, lon)) return cand;
    }
  }
  const id = nodes.size;
  nodes.set(id, { id, lat, lon });
  cellNode.set(ck, id);
  return id;
}

for (const way of roads) {
  if (!way.geometry?.length) continue;
  const name = way.tags?.name || '(jalan dalam kawasan)';
  const hw = way.tags?.highway || 'unclassified';
  const ids = way.geometry.map(p => getNode(p.lat, p.lon));
  for (let i = 0; i < ids.length - 1; i++) {
    // lewati segmen nol-panjang akibat penggabungan node kembar
    if (ids[i] === ids[i + 1]) continue;
    edges.push({ a: ids[i], b: ids[i + 1], name, hw });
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

// === Sambungkan komponen graf ===
// Setelah filter jalan, sebagian jalan bisa terisolasi (tidak ada penghubung
// karena way penghubung ikut terbuang). Sambungkan tiap komponen ke komponen
// terbesar lewat pasangan node terdekat, agar semua titik bisa dirutekan.
{
  const nodeArrAll = Array.from(nodes.values());
  const nAll = nodeArrAll.length;
  const dLatLon = (a, b) => {
    const R = 6371000;
    const dLat = ((b.lat - a.lat) * Math.PI) / 180;
    const dLon = ((b.lon - a.lon) * Math.PI) / 180;
    const la1 = (a.lat * Math.PI) / 180;
    const la2 = (b.lat * Math.PI) / 180;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(Math.min(1, h)));
  };

  // adjacency ringkas dari polyline
  const adj = Array.from({ length: nAll }, () => []);
  merged.forEach((seg) => {
    for (let i = 0; i < seg.pts.length - 1; i++) {
      adj[seg.pts[i]].push(seg.pts[i + 1]);
      adj[seg.pts[i + 1]].push(seg.pts[i]);
    }
  });

  // label komponen
  const comp = new Int32Array(nAll).fill(-1);
  let nComp = 0;
  const compNodes = [];
  for (let i = 0; i < nAll; i++) {
    if (comp[i] !== -1) continue;
    const list = [];
    const stack = [i];
    comp[i] = nComp;
    while (stack.length) {
      const u = stack.pop();
      list.push(u);
      for (const v of adj[u]) if (comp[v] === -1) { comp[v] = nComp; stack.push(v); }
    }
    compNodes.push(list);
    nComp++;
  }

  // komponen utama = terbesar
  let mainIdx = 0;
  for (let c = 1; c < nComp; c++) if (compNodes[c].length > compNodes[mainIdx].length) mainIdx = c;

  const inMain = new Uint8Array(nComp);
  inMain[mainIdx] = 1;
  let bridges = 0;
  for (let c = 0; c < nComp; c++) {
    if (inMain[c]) continue;
    // cari pasangan terdekat antara komponen c dan node yang sudah di-main
    let bestA = -1, bestB = -1, bestD = Infinity;
    for (const a of compNodes[c]) {
      for (let c2 = 0; c2 < nComp; c2++) {
        if (!inMain[c2]) continue;
        for (const b of compNodes[c2]) {
          const dd = dLatLon(nodeArrAll[a], nodeArrAll[b]);
          if (dd < bestD) { bestD = dd; bestA = a; bestB = b; }
        }
      }
    }
    if (bestA !== -1) {
      merged.push({ name: '(penghubung)', hw: 'unclassified', pts: [bestA, bestB] });
      inMain[c] = 1;
      bridges++;
    }
  }
  console.log('komponen:', nComp, '| bridge ditambahkan:', bridges);
}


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

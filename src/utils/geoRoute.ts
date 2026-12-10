// Routing di atas graf jalan OSM kawasan SIER (roadGraph.ts).
// Rute mengikuti geometri jalan asli — bukan garis lurus antar node skema.
import { ROAD_NODES, ROAD_SEGMENTS } from '../data/roadGraph';

export interface LatLon { lat: number; lon: number; }

// Jarak haversine (meter).
export function distM(a: LatLon, b: LatLon): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// === Adjacency (dibangun sekali, lazy) ===
type AdjEntry = { to: number; len: number; seg: number };
let ADJ: AdjEntry[][] | null = null;

function adjacency(): AdjEntry[][] {
  if (ADJ) return ADJ;
  ADJ = ROAD_NODES.map(() => [] as AdjEntry[]);
  ROAD_SEGMENTS.forEach((seg, segIdx) => {
    for (let i = 0; i < seg.pts.length - 1; i++) {
      const a = seg.pts[i];
      const b = seg.pts[i + 1];
      const na: LatLon = { lat: ROAD_NODES[a][0], lon: ROAD_NODES[a][1] };
      const nb: LatLon = { lat: ROAD_NODES[b][0], lon: ROAD_NODES[b][1] };
      const len = distM(na, nb);
      ADJ![a].push({ to: b, len, seg: segIdx });
      ADJ![b].push({ to: a, len, seg: segIdx });
    }
  });
  return ADJ;
}

// Node graf terdekat dari titik lat/lon (linear scan — 1112 node, murah).
export function nearestNode(p: LatLon): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < ROAD_NODES.length; i++) {
    const n: LatLon = { lat: ROAD_NODES[i][0], lon: ROAD_NODES[i][1] };
    const d = distM(p, n);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

// Dijkstra node-ke-node. Mengembalikan indeks node berurutan (kosong bila tak terjangkau).
export function routeNodeIndices(from: number, to: number): number[] {
  const adj = adjacency();
  const N = ROAD_NODES.length;
  const dist = new Float64Array(N).fill(Infinity);
  const prev = new Int32Array(N).fill(-1);
  const visited = new Uint8Array(N);
  dist[from] = 0;

  for (;;) {
    // pilih node belum-visited dengan dist terkecil (O(N²) cukup untuk N≈1112)
    let u = -1;
    let du = Infinity;
    for (let i = 0; i < N; i++) {
      if (!visited[i] && dist[i] < du) { du = dist[i]; u = i; }
    }
    if (u === -1 || u === to) break;
    visited[u] = 1;
    for (const e of adj[u]) {
      const nd = dist[u] + e.len;
      if (nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = u; }
    }
  }

  if (!Number.isFinite(dist[to])) return [];
  const path: number[] = [];
  for (let cur = to; cur !== -1; cur = prev[cur]) path.push(cur);
  path.reverse();
  return path;
}

// Hasil rute lengkap: polyline lat/lon mengikuti geometri jalan + panjang (m).
export interface GeoRoute { pts: [number, number][]; lenM: number; }

export function geoRoute(from: LatLon, to: LatLon): GeoRoute | null {
  const a = nearestNode(from);
  const b = nearestNode(to);
  const idxPath = routeNodeIndices(a, b);
  if (idxPath.length < 2) return null;

  const pts: [number, number][] = [[from.lat, from.lon]];
  let lenM = 0;
  for (let i = 0; i < idxPath.length - 1; i++) {
    const u = idxPath[i];
    const v = idxPath[i + 1];
    // ambil segmen yang menghubungkan u->v (untuk geometri antar-node)
    const e = adjacency()[u].find(x => x.to === v);
    if (!e) return null;
    const seg = ROAD_SEGMENTS[e.seg];
    // susun koordinat sub-path u..v sesuai arah dalam segmen
    const posU = seg.pts.indexOf(u);
    const posV = seg.pts.indexOf(v);
    const step = posU < posV ? 1 : -1;
    for (let k = posU + step; ; k += step) {
      const idx = seg.pts[k];
      const prev = seg.pts[k - step];
      const pn: LatLon = { lat: ROAD_NODES[prev][0], lon: ROAD_NODES[prev][1] };
      const cn: LatLon = { lat: ROAD_NODES[idx][0], lon: ROAD_NODES[idx][1] };
      lenM += distM(pn, cn);
      pts.push([cn.lat, cn.lon]);
      if (idx === v) break;
    }
  }
  pts.push([to.lat, to.lon]);
  return { pts, lenM };
}

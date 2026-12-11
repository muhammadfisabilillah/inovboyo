// DEV: cetak centroid persis untuk gedung terpilih (dipakai Phase 0).
import { readFileSync } from 'node:fs';

const els = JSON.parse(readFileSync(new URL('../osm_buildings_cache.json', import.meta.url), 'utf8').replace(/^\uFEFF/, '')).elements;
const wanted = {
  A2: 451616887,
  N2: 451593147,
  A3: 451301377,
  T04: 451599921,
  N3: 451303895,
  T01: 311609662,
  T09: 311609770,
};

for (const [k, id] of Object.entries(wanted)) {
  const e = els.find(x => x.type === 'way' && x.id === id);
  if (!e) { console.log(k, 'GEDUNG TIDAK DITEMUKAN', id); continue; }
  const pts = e.geometry;
  let n = 0, lat = 0, lon = 0;
  for (let i = 0; i < pts.length - 1; i++) { lat += pts[i].lat; lon += pts[i].lon; n++; }
  console.log(k, '#' + id, (lat / n).toFixed(6) + ',' + (lon / n).toFixed(6), '| nama:', e.tags?.name || '—');
}

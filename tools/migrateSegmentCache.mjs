// Migrasi sekali: tambahkan penanda endpoint (from/to) ke segment_cache.json
// untuk ruas yang endpoint-nya TIDAK berubah di Phase 0. Ruas yang endpoint-nya
// berubah dibiarkan tanpa penanda → akan di-route ulang oleh precomputeSegments.
import { readFileSync, writeFileSync } from 'node:fs';

const CACHE = new URL('../segment_cache.json', import.meta.url);

// Koordinat SEBELUM Phase 0.
const OLD = {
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

const CHANGED = new Set(['A2', 'A3', 'N2', 'N3', 'T01', 'T04', 'T09']);

const EDGES = [
  ['G-D', 'G', 'D'], ['D-A1', 'D', 'A1'], ['CC-D', 'CC', 'D'], ['D-IP', 'D', 'IP'],
  ['A1-A2', 'A1', 'A2'], ['A2-A3', 'A2', 'A3'], ['A3-A4', 'A3', 'A4'], ['A1-T11', 'A1', 'T11'],
  ['T11-N1', 'T11', 'N1'], ['N1-N2', 'N1', 'N2'], ['N2-T04', 'N2', 'T04'], ['T04-N3', 'T04', 'N3'],
  ['N3-N4', 'N3', 'N4'], ['N2-T01', 'N2', 'T01'], ['T01-A2', 'T01', 'A2'], ['N3-A3', 'N3', 'A3'],
  ['N4-A4', 'N4', 'A4'], ['A1-S1', 'A1', 'S1'], ['A2-T08', 'A2', 'T08'], ['T08-S2', 'T08', 'S2'],
  ['A3-T09', 'A3', 'T09'], ['T09-S3', 'T09', 'S3'], ['A4-S4', 'A4', 'S4'], ['S1-T02', 'S1', 'T02'],
  ['T02-S2', 'T02', 'S2'], ['S2-S3', 'S2', 'S3'], ['S3-T10', 'S3', 'T10'], ['T10-S4', 'T10', 'S4'],
];

const cache = JSON.parse(readFileSync(CACHE, 'utf8').replace(/^\uFEFF/, ''));
let seeded = 0, cleared = 0;

for (const [k, a, b] of EDGES) {
  if (!cache[k]) continue;
  if (cache[k].from && cache[k].to) continue; // sudah punya penanda
  if (CHANGED.has(a) || CHANGED.has(b)) {
    delete cache[k].from;
    delete cache[k].to;
    cleared++;
    console.log('  stale (endpoint berubah):', k);
  } else {
    cache[k].from = OLD[a];
    cache[k].to = OLD[b];
    seeded++;
  }
}

writeFileSync(CACHE, JSON.stringify(cache, null, 1));
console.log(`penanda ditambahkan: ${seeded} | ruas perlu route ulang: ${cleared}`);

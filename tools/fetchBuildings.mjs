// Ambil gedung + kanal dari Overpass (maps.mail.ru) per petak kecil agar tidak
// timeout. Tidak menulis file aplikasi — hanya osm_buildings_cache.json.
import { writeFileSync, existsSync, readFileSync } from 'node:fs';

const OUT = new URL('../osm_buildings_cache.json', import.meta.url);
const HOST = 'https://maps.mail.ru/osm/tools/overpass/api/interpreter';

// Bagi inti kawasan jadi grid 0.0025° (~275 m) per petak.
const LAT0 = -7.3390, LAT1 = -7.3230, LON0 = 112.7480, LON1 = 112.7665;
const STEP = 0.0025;

if (existsSync(OUT)) {
  try {
    const j = JSON.parse(readFileSync(OUT, 'utf8').replace(/^\uFEFF/, ''));
    if (j.elements?.length > 100) {
      console.log('cache sudah ada:', j.elements.length, 'elemen');
      process.exit(0);
    }
  } catch { /* lanjut */ }
}

const seen = new Map();
let ok = 0, fail = 0;

for (let lat = LAT0; lat < LAT1; lat += STEP) {
  for (let lon = LON0; lon < LON1; lon += STEP) {
    const bbox = [lat, lon, Math.min(lat + STEP, LAT1), Math.min(lon + STEP, LON1)]
      .map(v => v.toFixed(4)).join(',');
    const q = `[out:json][timeout:45];(way["building"](${bbox});way["waterway"](${bbox});way["natural"="water"](${bbox}););out geom;`;
    let done = false;
    for (let attempt = 0; attempt < 3 && !done; attempt++) {
      try {
        await new Promise(r => setTimeout(r, 400));
        const res = await fetch(HOST + '?data=' + encodeURIComponent(q), { signal: AbortSignal.timeout(50000) });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const j = await res.json();
        (j.elements || []).forEach(e => seen.set(e.type + '/' + e.id, e));
        ok++;
        done = true;
        process.stdout.write('.');
      } catch (e) {
        if (attempt === 2) { fail++; process.stdout.write('X'); }
      }
    }
  }
}

const elements = Array.from(seen.values());
writeFileSync(OUT, JSON.stringify({ version: 0.6, elements }));
const b = elements.filter(e => e.tags?.building).length;
const w = elements.filter(e => e.tags?.waterway || e.tags?.natural === 'water').length;
console.log(`\npetak OK ${ok} | gagal ${fail} | total ${elements.length} elemen | gedung ${b} | air ${w}`);

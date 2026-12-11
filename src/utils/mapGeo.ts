// Koordinat real kawasan SIER (Surabaya Rungkut) — sumber: OSM/Nominatim
// (Kawasan Industri Rungkut bbox: -7.3386619,-7.3235824,112.7484147,112.7658522).
// SVG map di `SvgMap` memakai koordinat x/y; posisi tiap node diberi transform
// `translate(lat, lon)` ke elemen map, jadi semua koordinat SVG tetap dari
// prototipe dan tidak tersentuh.

export const MAP_BOUNDS = {
  minLat: -7.3386619,
  maxLat: -7.3235824,
  minLon: 112.7484147,
  maxLon: 112.7658522,
};

// Titik tengah kawasan (pusat proyeksi untuk pergeseran bbox).
export const MAP_CENTER = {
  lat: (MAP_BOUNDS.minLat + MAP_BOUNDS.maxLat) / 2,
  lon: (MAP_BOUNDS.minLon + MAP_BOUNDS.maxLon) / 2,
};

// Lat/lon siap untuk setiap node peta (kunci sama dengan MAP_NODES).
// Titik: gerbang G, IPAL D, simpang K-06 (A2), simpang K-11 (T11),
// Pompa K-02 (T02), Pompa K-10 (T10), PJU K-09 (T09).
export const MAP_NODE_COORDS: Record<string, { lat: number; lon: number }> = {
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

// Titik lain yang muncul di SVG (lingkungan/kejadian) — lokasi relatif terhadap
// tiap node utama. Disetelah `c.lokCode`/edge untuk akurat, atau fallback
// ke posisi default dekat node terdekat.
export const SCENARIO_COORDS: Record<string, { lat: number; lon: number }> = {
  banjir: { lat: -7.3312, lon: 112.7528 },
  kecelakaan: { lat: -7.3312, lon: 112.7545 },
  kemacetan: { lat: -7.3320, lon: 112.7538 },
  kebakaran: { lat: -7.3300, lon: 112.7535 },
};

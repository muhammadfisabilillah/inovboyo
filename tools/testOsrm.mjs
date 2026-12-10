// Uji OSRM demo server: jarak rute vs garis lurus (detour ratio).
// Jalankan: node tools/testOsrm.mjs
const pts = [
  ['G->T01', [112.7525, -7.3330], [112.7550, -7.3290]],
  ['G->T10', [112.7525, -7.3330], [112.7570, -7.3280]],
  ['G->T02', [112.7525, -7.3330], [112.7515, -7.3315]],
  ['T11->T10', [112.7520, -7.3300], [112.7570, -7.3280]],
  ['G->T09', [112.7525, -7.3330], [112.7550, -7.3295]],
];

const straight = (a, b) => {
  const R = 6371000;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLon = ((b[0] - a[0]) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos((a[1] * Math.PI) / 180) * Math.cos((b[1] * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

for (const [label, a, b] of pts) {
  const url = `https://router.project-osrm.org/route/v1/driving/${a[0]},${a[1]};${b[0]},${b[1]}?overview=false`;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    const j = await r.json();
    const dd = j.routes?.[0]?.distance;
    const s = straight(a, b);
    console.log(label, dd ? Math.round(dd) + 'm' : 'FAIL ' + j.code, '| lurus', Math.round(s) + 'm', '| detour', dd ? (dd / s).toFixed(2) : '-');
  } catch (e) {
    console.log(label, 'ERR', e.message);
  }
}

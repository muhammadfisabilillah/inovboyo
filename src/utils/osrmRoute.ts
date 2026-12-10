// Rute via OSRM (demo server, gratis) dengan cache + fallback.
// OSRM memakai urutan koordinat lon,lat — BUKAN lat,lon.
// Kalau OSRM gagal (offline/rate-limit), pemanggil jatuh ke graf lokal/garis lurus.
import type { LatLon } from './geoRoute';

export interface OsrmRoute {
  pts: [number, number][]; // [lat, lon] siap untuk Leaflet
  lenM: number;
  source: 'osrm';
}

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
const CACHE_PREFIX = 'osrm-route:v1';
const CACHE_TTL_MS = 7 * 24 * 3600 * 1000; // 7 hari
const TIMEOUT_MS = 6000;

// Kunci cache: koordinat dibulat 5 desimal (~1 m) agar rute sama bisa dipakai ulang.
const key = (a: LatLon, b: LatLon) =>
  `${CACHE_PREFIX}:${a.lat.toFixed(5)},${a.lon.toFixed(5)}:${b.lat.toFixed(5)},${b.lon.toFixed(5)}`;

interface CachedRoute { pts: [number, number][]; lenM: number; ts: number; }

function readCache(k: string): OsrmRoute | null {
  try {
    const raw = localStorage.getItem(k);
    if (!raw) return null;
    const c = JSON.parse(raw) as CachedRoute;
    if (!Array.isArray(c.pts) || c.pts.length < 2) return null;
    if (Date.now() - c.ts > CACHE_TTL_MS) return null;
    return { pts: c.pts, lenM: c.lenM, source: 'osrm' };
  } catch {
    return null;
  }
}

function writeCache(k: string, r: OsrmRoute) {
  try {
    localStorage.setItem(k, JSON.stringify({ pts: r.pts, lenM: r.lenM, ts: Date.now() }));
  } catch {
    // localStorage penuh/diblokir: cache dilewati, rute tetap jalan.
  }
}

// Ambil rute OSRM. Mengembalikan null bila gagal (bukan melempar error).
export async function osrmRoute(from: LatLon, to: LatLon): Promise<OsrmRoute | null> {
  const k = key(from, to);
  const cached = readCache(k);
  if (cached) return cached;

  // OSRM: lon,lat;lon,lat
  const url = `${OSRM_BASE}/${from.lon.toFixed(6)},${from.lat.toFixed(6)};${to.lon.toFixed(6)},${to.lat.toFixed(6)}?overview=full&geometries=geojson`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return null;
    const json = await res.json();
    const route = json?.routes?.[0];
    const coords: unknown = route?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) return null;

    // GeoJSON: [lon, lat] -> Leaflet [lat, lon]
    const pts = (coords as [number, number][]).map(
      ([lon, lat]) => [lat, lon] as [number, number],
    );
    const result: OsrmRoute = {
      pts,
      lenM: typeof route.distance === 'number' ? route.distance : 0,
      source: 'osrm',
    };
    writeCache(k, result);
    return result;
  } catch {
    return null;
  }
}

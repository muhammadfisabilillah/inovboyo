// Data dummy utilitas & industri kawasan SIER untuk peta riil (Fase 2).
// Semua titik ditempatkan dekat marker terverifikasi (MAP_NODE_COORDS) dengan
// offset 15–35 m agar tampak di atas gedung/jalan, TANPA menggeser marker asli.
// Dipakai lagi di Fase 3 (daftar kendala) & Fase 4 (alur tugas per PIC).
import { MAP_NODE_COORDS } from '../utils/mapGeo';
import { TENANT_SEED } from './tenants';

export type UtilityStatus = 'Normal' | 'Waspada' | 'Gangguan' | 'Padam' | 'Offline';

export type UtilityLayer =
  | 'Bangunan'      // Industri (tenant)
  | 'Air'           // pompa & distribusi air
  | 'Listrik'       // gardu & panel
  | 'IPAL K-05'     // pengolahan air limbah
  | 'PJU'           // lampu jalan
  | 'CCTV';         // kamera

export type UtilityPic = 'Teknik' | 'Keamanan';

export interface UtilityPoint {
  id: string;
  layer: UtilityLayer;
  label: string;
  status: UtilityStatus;
  pic: UtilityPic;
  lat: number;
  lon: number;
  // Metrik dummy yang tampil di popup: [label, nilai].
  metrics: [string, string][];
}

const EARTH_M = 111320;
const EARTH_LAT = 110574;

// Geser titik dari marker terverifikasi (meter: timur, utara).
function off(anchor: keyof typeof MAP_NODE_COORDS, eastM: number, northM: number) {
  const base = MAP_NODE_COORDS[anchor];
  const lat = base.lat + northM / EARTH_LAT;
  const lon = base.lon + eastM / (EARTH_M * Math.cos((base.lat * Math.PI) / 180));
  return { lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)) };
}

// === Tenant / Industri: 12 kavling dari TENANT_SEED, ditempatkan dekat marker. ===
const TENANT_ANCHORS: Record<string, { anchor: keyof typeof MAP_NODE_COORDS; e: number; n: number }> = {
  'K-01': { anchor: 'T01', e: 20, n: 15 },
  'K-02': { anchor: 'T02', e: 25, n: -10 },
  'K-03': { anchor: 'S2', e: 18, n: 22 },
  'K-04': { anchor: 'T04', e: 22, n: 18 },
  'K-05': { anchor: 'IP', e: 30, n: 20 },
  'K-06': { anchor: 'A2', e: 26, n: -18 },
  'K-07': { anchor: 'N2', e: 24, n: 16 },
  'K-08': { anchor: 'T08', e: 20, n: -18 },
  'K-09': { anchor: 'T09', e: 22, n: 16 },
  'K-10': { anchor: 'T10', e: 20, n: -16 },
  'K-11': { anchor: 'T11', e: 24, n: -14 },
  'K-12': { anchor: 'S3', e: 20, n: 18 },
};

// Kavling yang ditandai "segera berakhir" (demo isi bermasalah).
const TENANT_EXPIRING = new Set<string>();

export const INDUSTRY_POINTS: UtilityPoint[] = TENANT_SEED.map(t => {
  const a = TENANT_ANCHORS[t.kavling];
  const { lat, lon } = a ? off(a.anchor, a.e, a.n) : MAP_NODE_COORDS.T01;
  const left = Math.ceil((new Date(t.kontrakAkhir).getTime() - Date.now()) / 86400000);
  return {
    id: t.id,
    layer: 'Bangunan',
    label: `${t.kavling} · ${t.nama}`,
    status: TENANT_EXPIRING.has(t.kavling) ? 'Waspada' : 'Normal',
    pic: 'Teknik',
    lat,
    lon,
    metrics: [
      ['Kavling', t.kavling],
      ['Sektor', t.bidang],
      ['Kontrak berakhir', new Date(t.kontrakAkhir).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })],
      ['Sisa kontrak', t.status === 'Berakhir' ? 'Berakhir' : `${left} hari`],
    ],
  };
});

// === Air: pompa & titik distribusi (PIC Teknik). 1 gangguan tekanan, 1 waspada. ===
export const WATER_POINTS: UtilityPoint[] = [
  {
    id: 'AIR-01', layer: 'Air', label: 'Pompa induk K-02', status: 'Normal', pic: 'Teknik',
    ...off('T02', 6, 8),
    metrics: [['Tekanan', '2.4 bar'], ['Debit', '38 L/s'], ['Sumber', 'PDAM + reservoar'], ['PIC', 'Teknik']],
  },
  {
    id: 'AIR-02', layer: 'Air', label: 'Pompa distribusi K-10', status: 'Gangguan', pic: 'Teknik',
    ...off('T10', 4, -10),
    metrics: [['Tekanan', '0.9 bar (rendah)'], ['Debit', '11 L/s'], ['Catatan', 'Tekanan turun — cek pompa'], ['PIC', 'Teknik']],
  },
  {
    id: 'AIR-03', layer: 'Air', label: 'Reservoar utara', status: 'Normal', pic: 'Teknik',
    ...off('N3', -14, 12),
    metrics: [['Level tangki', '78%'], ['Tekanan', '2.1 bar'], ['Debit', '25 L/s'], ['PIC', 'Teknik']],
  },
  {
    id: 'AIR-04', layer: 'Air', label: 'Pompa selatan S-1', status: 'Normal', pic: 'Teknik',
    ...off('S1', 16, -12),
    metrics: [['Tekanan', '2.0 bar'], ['Debit', '19 L/s'], ['Catatan', 'Stabil'], ['PIC', 'Teknik']],
  },
];

// === Listrik: gardu & panel (PIC Teknik). 1 beban lebih. ===
export const POWER_POINTS: UtilityPoint[] = [
  {
    id: 'LST-01', layer: 'Listrik', label: 'Gardu utama (Kantor SIER)', status: 'Normal', pic: 'Teknik',
    ...off('CC', 14, 10),
    metrics: [['Beban', '62%'], ['Tegangan', '20 kV'], ['Daya', '3.1 MW'], ['PIC', 'Teknik']],
  },
  {
    id: 'LST-02', layer: 'Listrik', label: 'Gardu K-04', status: 'Normal', pic: 'Teknik',
    ...off('T04', -16, 14),
    metrics: [['Beban', '71%'], ['Tegangan', '20 kV'], ['Catatan', 'Dalam batas normal'], ['PIC', 'Teknik']],
  },
  {
    id: 'LST-03', layer: 'Listrik', label: 'Panel PJU Jalan 3', status: 'Normal', pic: 'Teknik',
    ...off('T09', -12, -10),
    metrics: [['Beban', '41%'], ['Tegangan', '220 V'], ['Daya', '86 kW'], ['PIC', 'Teknik']],
  },
];

// === IPAL: kualitas air limbah (PIC Keamanan). 1 BOD/COD di atas ambang. ===
export const IPAL_POINTS: UtilityPoint[] = [
  {
    id: 'IPAL-01', layer: 'IPAL K-05', label: 'IPAL K-05 · outlet utama', status: 'Normal', pic: 'Keamanan',
    ...off('D', 10, 8),
    metrics: [['BOD', '22 mg/L'], ['COD', '68 mg/L'], ['Ambang BOD/COD', '30 / 100 mg/L'], ['Status', 'Memenuhi baku mutu']],
  },
  {
    id: 'IPAL-02', layer: 'IPAL K-05', label: 'IPAL kolam timur', status: 'Gangguan', pic: 'Keamanan',
    ...off('N3', 18, -14),
    metrics: [['BOD', '41 mg/L (tinggi)'], ['COD', '132 mg/L (tinggi)'], ['Ambang BOD/COD', '30 / 100 mg/L'], ['Status', 'Melebihi ambang — perlu tindakan']],
  },
];

// === PJU: lampu jalan (PIC Teknik). 1 padam. ===
export const PJU_POINTS: UtilityPoint[] = [
  {
    id: 'PJU-01', layer: 'PJU', label: 'PJU Jalan 3 (K-09)', status: 'Normal', pic: 'Teknik',
    ...off('T09', 8, -6),
    metrics: [['Kondisi', 'Menyala'], ['Daya', '120 W'], ['Jadwal', '18.00–05.00'], ['PIC', 'Teknik']],
  },
  {
    id: 'PJU-02', layer: 'PJU', label: 'PJU Jalan 2 (K-08)', status: 'Padam', pic: 'Teknik',
    ...off('T08', -10, 14),
    metrics: [['Kondisi', 'Padam'], ['Daya', '0 W'], ['Catatan', 'Lampu mati — lapor'], ['PIC', 'Teknik']],
  },
  {
    id: 'PJU-03', layer: 'PJU', label: 'PJU Jalan 4 (K-12)', status: 'Normal', pic: 'Teknik',
    ...off('A4', -8, -12),
    metrics: [['Kondisi', 'Menyala'], ['Daya', '120 W'], ['Jadwal', '18.00–05.00'], ['PIC', 'Teknik']],
  },
  {
    id: 'PJU-04', layer: 'PJU', label: 'PJU Jalan 4 selatan', status: 'Normal', pic: 'Teknik',
    ...off('S4', 10, 10),
    metrics: [['Kondisi', 'Menyala'], ['Daya', '120 W'], ['Jadwal', '18.00–05.00'], ['PIC', 'Teknik']],
  },
];

// === CCTV: kamera (PIC Keamanan). 1 offline. ===
export const CCTV_POINTS: UtilityPoint[] = [
  {
    id: 'CCTV-01', layer: 'CCTV', label: 'CCTV Simpang K-06', status: 'Normal', pic: 'Keamanan',
    ...off('A2', -10, 12),
    metrics: [['Status', 'Online'], ['Stream', '1080p · 25 fps'], ['AI', 'Deteksi kecelakaan'], ['PIC', 'Keamanan']],
  },
  {
    id: 'CCTV-02', layer: 'CCTV', label: 'CCTV Kavling K-04', status: 'Normal', pic: 'Keamanan',
    ...off('T04', 12, -12),
    metrics: [['Status', 'Online'], ['Stream', '1080p · 25 fps'], ['AI', 'Deteksi asap/api'], ['PIC', 'Keamanan']],
  },
  {
    id: 'CCTV-03', layer: 'CCTV', label: 'CCTV Gerbang utama', status: 'Offline', pic: 'Keamanan',
    ...off('G', 10, 12),
    metrics: [['Status', 'Offline'], ['Stream', '—'], ['Catatan', 'Tidak ada sinyal'], ['PIC', 'Keamanan']],
  },
  {
    id: 'CCTV-04', layer: 'CCTV', label: 'CCTV Simpang Jl. 3', status: 'Normal', pic: 'Keamanan',
    ...off('S3', -10, -12),
    metrics: [['Status', 'Online'], ['Stream', '1080p · 25 fps'], ['AI', 'Deteksi kemacetan'], ['PIC', 'Keamanan']],
  },
];

// Gabungan semua titik utilitas non-industri (untuk peta & Fase 3/4).
export const UTILITY_POINTS: UtilityPoint[] = [
  ...WATER_POINTS, ...POWER_POINTS, ...IPAL_POINTS, ...PJU_POINTS, ...CCTV_POINTS,
];

// Semua titik (industri + utilitas) — satu sumber untuk peta riil.
export const ALL_MAP_POINTS: UtilityPoint[] = [...INDUSTRY_POINTS, ...UTILITY_POINTS];

// Meta tampilan per lapisan: label Indonesia, warna, dan ikon inisial.
export const LAYER_META: Record<UtilityLayer, { label: string; color: string; short: string }> = {
  Bangunan: { label: 'Industri', color: '#0B7285', short: 'IN' },
  Air: { label: 'Air', color: '#1C7ED6', short: 'A' },
  Listrik: { label: 'Listrik', color: '#F59F00', short: 'L' },
  'IPAL K-05': { label: 'IPAL', color: '#5F3DC4', short: 'IP' },
  PJU: { label: 'PJU', color: '#E8590C', short: 'PJ' },
  CCTV: { label: 'CCTV', color: '#C92A2A', short: 'C' },
};

// Peta status → warna (dipakai marker & legenda).
export const UTILITY_STATUS_COLOR: Record<UtilityStatus, string> = {
  Normal: '#2F9E44',
  Waspada: '#E67700',
  Gangguan: '#D9480F',
  Padam: '#C92A2A',
  Offline: '#868E96',
};

// Jumlah item bermasalah (untuk ringkasan Fase 3/4).
export const UTILITY_FAULT_COUNT = ALL_MAP_POINTS.filter(p => p.status !== 'Normal').length;

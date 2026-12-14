// Data dummy utilitas & industri kawasan SIER untuk peta riil (Fase 2).
// Semua titik ditempatkan dekat marker terverifikasi (MAP_NODE_COORDS) dengan
// offset 15–35 m agar tampak di atas gedung/jalan, TANPA menggeser marker asli.
// Dipakai lagi di Fase 3 (daftar kendala) & Fase 4 (alur tugas per PIC).
import { MAP_NODE_COORDS } from '../utils/mapGeo';
import { TENANT_SEED } from './tenants';
import { METER_READINGS, formatMeterNilai, hasMeterPair, meterReading, worstMeterStatus } from './meterReadings';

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
  // Sampel kualitas untuk IPAL (BOD/COD vs ambang) — Fase 3.
  sampel?: { bod: number; cod: number; bodLimit: number; codLimit: number };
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
  // K-13..K-16 dummy CSV: anchor marker terverifikasi (bukan koordinat CSV),
  // offset dipilih ≥30 m dari titik lain — diverifikasi ulang di Checkpoint A.
  'K-13': { anchor: 'N3', e: -30, n: 34 },
  'K-14': { anchor: 'N4', e: 28, n: -18 },
  'K-15': { anchor: 'A4', e: 26, n: 16 },
  'K-16': { anchor: 'S4', e: -26, n: -18 },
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

// === Air: pompa & titik distribusi (PIC Teknik). 1 gangguan tekanan (AIR-02). ===
export const WATER_POINTS: UtilityPoint[] = [
  {
    id: 'AIR-01', layer: 'Air', label: 'Pompa induk K-02', status: 'Normal', pic: 'Teknik',
    ...off('T02', -18, 14),
    metrics: [['Tekanan', '2.4 bar'], ['Debit', '38 L/s'], ['Sumber', 'PDAM + reservoar'], ['PIC', 'Teknik']],
  },
  {
    id: 'AIR-02', layer: 'Air', label: 'Pompa distribusi utama', status: 'Gangguan', pic: 'Teknik',
    ...off('T10', -20, -16),
    metrics: [['Tekanan', '0.9 bar (rendah)'], ['Debit', '11 L/s'], ['Catatan', 'Tekanan turun — cek pompa'], ['PIC', 'Teknik']],
  },
  {
    id: 'AIR-03', layer: 'Air', label: 'Reservoar utara', status: 'Normal', pic: 'Teknik',
    ...off('N3', 24, 18),
    metrics: [['Level tangki', '78%'], ['Tekanan', '2.1 bar'], ['Debit', '25 L/s'], ['PIC', 'Teknik']],
  },
  {
    id: 'AIR-04', layer: 'Air', label: 'Pompa selatan S-1', status: 'Normal', pic: 'Teknik',
    ...off('S1', 20, -16),
    metrics: [['Tekanan', '2.0 bar'], ['Debit', '19 L/s'], ['Catatan', 'Stabil'], ['PIC', 'Teknik']],
  },
];

// === Listrik: gardu & panel (PIC Teknik). ===
export const POWER_POINTS: UtilityPoint[] = [
  {
    id: 'LST-01', layer: 'Listrik', label: 'Gardu utama (Kantor SIER)', status: 'Normal', pic: 'Teknik',
    ...off('CC', 20, -14),
    metrics: [['Beban', '62%'], ['Tegangan', '20 kV'], ['Daya', '3.1 MW'], ['PIC', 'Teknik']],
  },
  {
    id: 'LST-02', layer: 'Listrik', label: 'Gardu K-04', status: 'Normal', pic: 'Teknik',
    ...off('T04', -20, 16),
    metrics: [['Beban', '71%'], ['Tegangan', '20 kV'], ['Catatan', 'Dalam batas normal'], ['PIC', 'Teknik']],
  },
  {
    id: 'LST-03', layer: 'Listrik', label: 'Panel PJU Jalan 3', status: 'Normal', pic: 'Teknik',
    ...off('T09', -24, -32),
    metrics: [['Beban', '41%'], ['Tegangan', '220 V'], ['Daya', '86 kW'], ['PIC', 'Teknik']],
  },
];

// === IPAL: kualitas air limbah (PIC Keamanan). 1 BOD/COD di atas ambang. ===
export const IPAL_POINTS: UtilityPoint[] = [
  {
    id: 'IPAL-01', layer: 'IPAL K-05', label: 'IPAL K-05 · outlet utama', status: 'Normal', pic: 'Keamanan',
    ...off('D', 18, -14),
    metrics: [['BOD', '22 mg/L'], ['COD', '68 mg/L'], ['Ambang BOD/COD', '30 / 100 mg/L'], ['Status', 'Memenuhi baku mutu']],
    sampel: { bod: 22, cod: 68, bodLimit: 30, codLimit: 100 },
  },
  {
    id: 'IPAL-02', layer: 'IPAL K-05', label: 'IPAL kolam timur', status: 'Gangguan', pic: 'Keamanan',
    ...off('N3', 18, -14),
    metrics: [['BOD', '41 mg/L (tinggi)'], ['COD', '132 mg/L (tinggi)'], ['Ambang BOD/COD', '30 / 100 mg/L'], ['Status', 'Melebihi ambang — perlu tindakan']],
    sampel: { bod: 41, cod: 132, bodLimit: 30, codLimit: 100 },
  },
];

// === PJU: lampu jalan (PIC Teknik). 1 padam. ===
export const PJU_POINTS: UtilityPoint[] = [
  {
    id: 'PJU-01', layer: 'PJU', label: 'PJU Jalan 3 (K-09)', status: 'Normal', pic: 'Teknik',
    ...off('T09', 24, -18),
    metrics: [['Kondisi', 'Menyala'], ['Daya', '120 W'], ['Jadwal', '18.00–05.00'], ['PIC', 'Teknik']],
  },
  {
    id: 'PJU-02', layer: 'PJU', label: 'PJU Jalan 2 (K-08)', status: 'Padam', pic: 'Teknik',
    ...off('T08', -18, 20),
    metrics: [['Kondisi', 'Padam'], ['Daya', '0 W'], ['Catatan', 'Lampu mati — lapor'], ['PIC', 'Teknik']],
  },
  {
    id: 'PJU-03', layer: 'PJU', label: 'PJU Jalan 4 (K-12)', status: 'Normal', pic: 'Teknik',
    ...off('A4', -16, -18),
    metrics: [['Kondisi', 'Menyala'], ['Daya', '120 W'], ['Jadwal', '18.00–05.00'], ['PIC', 'Teknik']],
  },
  {
    id: 'PJU-04', layer: 'PJU', label: 'PJU Jalan 4 selatan', status: 'Normal', pic: 'Teknik',
    ...off('S4', 18, 16),
    metrics: [['Kondisi', 'Menyala'], ['Daya', '120 W'], ['Jadwal', '18.00–05.00'], ['PIC', 'Teknik']],
  },
];

// === CCTV: kamera (PIC Keamanan). 1 offline. ===
export const CCTV_POINTS: UtilityPoint[] = [
  {
    id: 'CCTV-01', layer: 'CCTV', label: 'CCTV Simpang K-06', status: 'Normal', pic: 'Keamanan',
    ...off('A2', -18, 18),
    metrics: [['Status', 'Online'], ['Stream', '1080p · 25 fps'], ['AI', 'Deteksi kecelakaan'], ['PIC', 'Keamanan']],
  },
  {
    id: 'CCTV-02', layer: 'CCTV', label: 'CCTV Kavling K-04', status: 'Normal', pic: 'Keamanan',
    ...off('T04', -12, -20),
    metrics: [['Status', 'Online'], ['Stream', '1080p · 25 fps'], ['AI', 'Deteksi asap/api'], ['PIC', 'Keamanan']],
  },
  {
    id: 'CCTV-03', layer: 'CCTV', label: 'CCTV Gerbang utama', status: 'Offline', pic: 'Keamanan',
    ...off('G', 18, -16),
    metrics: [['Status', 'Offline'], ['Stream', '—'], ['Catatan', 'Tidak ada sinyal'], ['PIC', 'Keamanan']],
  },
  {
    id: 'CCTV-04', layer: 'CCTV', label: 'CCTV Simpang Jl. 3', status: 'Normal', pic: 'Keamanan',
    ...off('S3', -20, -16),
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

// === Fase 3: kondisi Air & Listrik per Industri ===
// Tiap industri dilayani titik Air/Listrik dummy terdekat dari daftar di atas.
const distM2 = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const R = 6371000, p = Math.PI / 180;
  const dLat = (b.lat - a.lat) * p, dLon = (b.lon - a.lon) * p;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * p) * Math.cos(b.lat * p) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(Math.min(1, h)));
};

function nearestPoint(points: UtilityPoint[], target: UtilityPoint): { point: UtilityPoint; distM: number } {
  let best = points[0], bestD = Infinity;
  for (const pt of points) {
    const d = distM2(target, pt);
    if (d < bestD) { bestD = d; best = pt; }
  }
  return { point: best, distM: Math.round(bestD) };
}

export interface IndustryUtilityCondition {
  industry: UtilityPoint;
  water: UtilityPoint; waterDistM: number;
  power: UtilityPoint; powerDistM: number;
}

export const INDUSTRY_UTILITIES: IndustryUtilityCondition[] = INDUSTRY_POINTS.map(industry => {
  const w = nearestPoint(WATER_POINTS, industry);
  const p = nearestPoint(POWER_POINTS, industry);
  return { industry, water: w.point, waterDistM: w.distM, power: p.point, powerDistM: p.distM };
});

// Metrik kunci untuk daftar kendala, mis. "Tekanan 0.9 bar (rendah)" / "Beban 62%".
export const keyMetric = (pt: UtilityPoint): string =>
  pt.metrics[0] ? `${pt.metrics[0][0]} ${pt.metrics[0][1]}` : '-';

// IPAL melebihi ambang bila BOD atau COD melewati batasnya.
export const isOverLimit = (pt: UtilityPoint): boolean =>
  !!pt.sampel && (pt.sampel.bod > pt.sampel.bodLimit || pt.sampel.cod > pt.sampel.codLimit);

// === Bahasa sederhana untuk daftar Kendala aktif (rail & panel peta) ===
// Satu kalimat per task; ID TSK-* tetap di storage/Laporan, di UI hanya teks kecil.
const statusWord = (s: UtilityStatus): string => s.toLowerCase();

export function plainProblem(task: UtilityTask): string {
  // Task meter UA/UL: "K-13 · Listrik padam, 0 V"
  const meter = METER_READINGS.find(m => task.id === `TSK-${m.id}`);
  if (meter) {
    return `${meter.kavling} · ${meter.jenis} ${statusWord(meter.status)}, ${formatMeterNilai(meter)}`;
  }
  // Industri turunan penyebab eksplisit: "K-09 · Air terdampak Pompa distribusi utama"
  if (task.id.startsWith('TSK-T-')) {
    const kav = task.sourceLabel.split(' · ')[0];
    return `${kav} · ${task.type} terdampak Pompa distribusi utama`;
  }
  // IPAL: "IPAL kolam timur · BOD 41, melewati batas"
  const ipal = IPAL_POINTS.find(p => p.id === task.sourceId);
  if (ipal?.sampel) return `${task.sourceLabel} · BOD ${ipal.sampel.bod}, melewati batas`;
  // Titik utilitas lain: label sumber + metrik kunci (strip keterangan kurung, koma desimal)
  const pt = ALL_MAP_POINTS.find(p => p.id === task.sourceId);
  if (pt?.metrics[0]) {
    const v = pt.metrics[0][1].replace(/\s*\(.*\)$/, '').replace('.', ',');
    return `${task.sourceLabel} · ${v}`;
  }
  return `${task.sourceLabel} · ${statusWord(task.faultStatus)}`;
}

// Siapa yang harus bertindak pada status ini (mengikuti gating store yang ada).
export function giliranHint(task: UtilityTask): string {
  switch (task.status) {
    case 'Baru': return 'Menunggu operator memverifikasi';
    case 'Ditugaskan': return `Menunggu PIC ${task.pic} mulai mengerjakan`;
    case 'Dalam penanganan': return `Menunggu PIC ${task.pic} mengirim foto`;
    case 'Menunggu verifikasi': return 'Menunggu operator menyetujui';
    case 'Selesai': return 'Selesai';
  }
}

// Apakah peran yang sedang masuk adalah yang boleh bertindak pada status ini?
export function isMyTurn(task: UtilityTask, role: string | undefined): boolean {
  if (task.status === 'Baru' || task.status === 'Menunggu verifikasi') return role === 'op';
  if (task.status === 'Ditugaskan' || task.status === 'Dalam penanganan') return role === task.pic;
  return false;
}

// Indikator 5 langkah: indeks (0–4) dan label tampilnya ("Baru" dibaca Terdeteksi).
export const TASK_STEP_LABELS: Record<TaskStatus, string> = {
  Baru: 'Terdeteksi',
  Ditugaskan: 'Ditugaskan',
  'Dalam penanganan': 'Dalam penanganan',
  'Menunggu verifikasi': 'Menunggu verifikasi',
  Selesai: 'Selesai',
};

export const taskStepIndex = (t: UtilityTask): number => TASK_STATUS_ORDER.indexOf(t.status);

// === SLA PIC 1,5 jam (basis jam simulasi agar terlihat saat demo) ===
export const SLA_MINUTES = 90;

export function slaRemainingMin(assignedAt: number | null | undefined, now: number): number | null {
  return assignedAt == null ? null : SLA_MINUTES - (now - assignedAt);
}

export function slaLabel(status: string, assignedAt: number | null | undefined, now: number): string {
  if (assignedAt == null || status === 'Baru') return '—';
  if (status === 'Menunggu verifikasi') return 'foto terkirim';
  if (status === 'Selesai') return '✓ selesai';
  const rem = SLA_MINUTES - (now - assignedAt);
  const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}j ${m % 60} mnt` : `${m} mnt`);
  return rem > 0 ? `sisa ${fmt(rem)}` : `lewat ${fmt(-rem)}`;
}

// === Fase 4: satu alur fault -> task untuk semua jenis aset ===
// Titik/industri bermasalah otomatis menjadi task; PIC mengikuti titiknya
// (Teknik = Air/Listrik/PJU, Keamanan = IPAL/CCTV — sudah di field `pic`).
export type TaskStatus = 'Baru' | 'Ditugaskan' | 'Dalam penanganan' | 'Menunggu verifikasi' | 'Selesai';

export interface UtilityTask {
  id: string;
  sourceKind: 'point' | 'industry';
  sourceId: string;      // id titik utilitas (point) atau id industri (industry)
  industryId?: string;   // hanya untuk task industri
  mapId: string;         // marker peta tujuan tombol "Lihat di peta"
  type: string;          // Air | Listrik | IPAL | PJU | CCTV
  sourceLabel: string;
  description: string;
  severity: string;      // LOW | HIGH
  pic: UtilityPic;
  faultStatus: UtilityStatus;
  status: TaskStatus;
  createdAt: number;     // menit simulasi (negatif = sebelum jam 07:00)
  assignedAt?: number | null;
  startedAt?: number | null;
  doneAt?: number | null;
  // Bukti perbaikan (diisi PIC saat kirim foto; disetujui operator)
  photo?: string | null;
  note?: string;
  safe?: boolean;
  by?: string;
  submitAt?: number | null;
  approvedBy?: string | null;
  closedAt?: number | null;
  rejects?: number;
  rejectReason?: string;
  slaWarned?: boolean;
  slaOverdueNotified?: boolean;
  lat: number;
  lon: number;
}

export const TASK_STATUS_ORDER: TaskStatus[] = ['Baru', 'Ditugaskan', 'Dalam penanganan', 'Menunggu verifikasi', 'Selesai'];

export const TASK_STATUS_COLOR: Record<TaskStatus, string> = {
  Baru: '#C92A2A',
  Ditugaskan: '#E67700',
  'Dalam penanganan': '#1971C2',
  'Menunggu verifikasi': '#6741D9',
  Selesai: '#2F9E44',
};

const TASK_CREATED_AT: Record<string, number> = {
  'AIR-02': -45, 'IPAL-02': -30, 'PJU-02': -60, 'CCTV-03': -75,
};

const taskSeverity = (s: UtilityStatus): string => (s === 'Waspada' ? 'LOW' : 'HIGH');

const isFaultyPoint = (p: UtilityPoint): boolean =>
  p.status === 'Gangguan' || p.status === 'Padam' || p.status === 'Offline' ||
  (!!p.sampel && isOverLimit(p));

// Turunkan task awal: 4 titik bermasalah + 6 meter CSV bermasalah + industri
// turunan (tanpa meter) yang masih terkena gangguan titik terdekat (AIR-02).
// Total target Checkpoint B: 13 task (Teknik 11, Keamanan 2).
export function deriveUtilityTasks(): UtilityTask[] {
  const tasks: UtilityTask[] = [];

  for (const p of UTILITY_POINTS) {
    if (!isFaultyPoint(p)) continue;
    const overIp = !!p.sampel && isOverLimit(p);
    tasks.push({
      id: `TSK-${p.id}`,
      sourceKind: 'point',
      sourceId: p.id,
      mapId: p.id,
      type: LAYER_META[p.layer].label,
      sourceLabel: p.label,
      description: overIp && p.sampel
        ? `${p.label} — BOD ${p.sampel.bod} mg/L · COD ${p.sampel.cod} mg/L (ambang ${p.sampel.bodLimit}/${p.sampel.codLimit})`
        : `${p.label} — ${keyMetric(p)}`,
      severity: taskSeverity(p.status),
      pic: p.pic,
      faultStatus: p.status,
      status: 'Baru',
      createdAt: TASK_CREATED_AT[p.id] ?? -30,
      lat: p.lat,
      lon: p.lon,
    });
  }

  // Task meter CSV: satu task Teknik per meter bermasalah (UA/UL).
  for (const m of METER_READINGS) {
    if (m.status === 'Normal') continue;
    const ind = INDUSTRY_POINTS.find(x => x.metrics[0]?.[1] === m.kavling);
    if (!ind) continue;
    const label = m.jenis === 'Air' ? 'Tekanan' : 'Tegangan';
    tasks.push({
      id: `TSK-${m.id}`,
      sourceKind: 'industry',
      sourceId: ind.id,
      industryId: ind.id,
      mapId: ind.id,
      type: m.jenis,
      sourceLabel: ind.label,
      description: `${m.kavling} · ${m.industriCsvId} — ${m.id} ${label} ${formatMeterNilai(m)} (${m.status}, ${m.menitSejakPembaruan} mnt lalu)`,
      severity: taskSeverity(m.status),
      pic: 'Teknik',
      faultStatus: m.status,
      status: 'Baru',
      createdAt: -m.menitSejakPembaruan,
      lat: ind.lat,
      lon: ind.lon,
    });
  }

  // Industri turunan tanpa meter CSV: cascade AIR-02 kini hanya K-09/K-10/K-12
  // (K-01 meter Normal, K-08 digantikan task UL-03 di atas).
  for (const c of INDUSTRY_UTILITIES) {
    if (hasMeterPair(kavlingOf(c.industry))) continue;
    const sides = [
      { jenis: 'Air', pt: c.water, distM: c.waterDistM },
      { jenis: 'Listrik', pt: c.power, distM: c.powerDistM },
    ];
    for (const s of sides) {
      if (s.pt.status === 'Normal') continue;
      tasks.push({
        id: `TSK-${c.industry.id}-${s.jenis === 'Air' ? 'AIR' : 'LST'}`,
        sourceKind: 'industry',
        sourceId: c.industry.id,
        industryId: c.industry.id,
        mapId: c.industry.id,
        type: s.jenis,
        sourceLabel: c.industry.label,
        description: `${c.industry.label} — via ${s.pt.label}: ${keyMetric(s.pt)} (${s.distM} m)`,
        severity: taskSeverity(s.pt.status),
        pic: s.pt.pic,
        faultStatus: s.pt.status,
        status: 'Baru',
        createdAt: (TASK_CREATED_AT[s.pt.id] ?? -30) + 5,
        lat: c.industry.lat,
        lon: c.industry.lon,
      });
    }
  }

  return tasks;
}

// Status efektif sebuah titik setelah task ditangani: Selesai -> Normal (pulih).
// Industri bermeter CSV: status = terburuk UA/UL (aturan CSV), kecuali sisi
// yang task meternya sudah Selesai (dinormalkan per jenis).
export function effectiveStatus(p: UtilityPoint, tasks: UtilityTask[]): UtilityStatus {
  if (p.layer === 'Bangunan') {
    const kav = kavlingOf(p);
    if (hasMeterPair(kav)) {
      return worstMeterStatus(meterEffectiveStatus(p, 'Air', tasks), meterEffectiveStatus(p, 'Listrik', tasks));
    }
    const open = tasks.find(t => t.sourceKind === 'industry' && t.industryId === p.id && t.status !== 'Selesai');
    return open ? open.faultStatus : 'Normal';
  }
  const t = tasks.find(t => t.sourceKind === 'point' && t.sourceId === p.id);
  if (t) return t.status === 'Selesai' ? 'Normal' : t.faultStatus;
  return p.status;
}

// Kavling sebuah titik industri (metrik pertama INDUSTRY_POINTS).
export const kavlingOf = (p: UtilityPoint): string => p.metrics[0]?.[1] ?? '';

// Status efektif satu sisi meter (Air/Listrik) sebuah industri.
export function meterEffectiveStatus(industry: UtilityPoint, jenis: 'Air' | 'Listrik', tasks: UtilityTask[]): UtilityStatus {
  const m = meterReading(kavlingOf(industry), jenis);
  if (!m) return 'Normal';
  const done = tasks.some(t => t.sourceKind === 'industry' && t.industryId === industry.id && t.type === jenis && t.status === 'Selesai');
  return done ? 'Normal' : m.status;
}

// Industri turunan (tanpa meter CSV) yang dilayani titik utilitas tertentu —
// dipakai teks popup AIR-02 agar hanya industri terdampak nyata yang disebut.
export const industriServedByPoint = (pointId: string): UtilityPoint[] =>
  INDUSTRY_UTILITIES
    .filter(c => (c.water.id === pointId || c.power.id === pointId) && !hasMeterPair(kavlingOf(c.industry)))
    .map(c => c.industry);

// Task terkait sebuah titik (untuk tombol "Lihat tugas" di popup peta).
export function taskIdForPoint(p: UtilityPoint, tasks: UtilityTask[]): string | undefined {
  if (p.layer === 'Bangunan') {
    const mine = tasks.filter(t => t.sourceKind === 'industry' && t.industryId === p.id);
    return (mine.find(t => t.status !== 'Selesai') ?? mine[0])?.id;
  }
  return tasks.find(t => t.sourceKind === 'point' && t.sourceId === p.id)?.id;
}

// Usia data dummy sebuah titik (menit, deterministik dari id) — selalu ≤15
// menit agar laporan tidak tampak usang (Fase 5).
export const utilityAgeMin = (p: UtilityPoint): number => {
  let h = 0;
  for (const ch of p.id) h += ch.charCodeAt(0);
  return h % 13;
};

// Semua catatan kesegaran untuk laporan: titik peta + meter CSV (menit asli).
export interface FreshnessRecord { id: string; ageMin: number }

export function freshnessRecords(): FreshnessRecord[] {
  return [
    ...ALL_MAP_POINTS.map(p => ({ id: p.id, ageMin: utilityAgeMin(p) })),
    ...METER_READINGS.map(m => ({ id: m.id, ageMin: m.menitSejakPembaruan })),
  ];
}

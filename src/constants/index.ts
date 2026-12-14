import type { ScenarioConfig, CameraFeed, MapNode, MapEdge, User, IncidentType } from '../types';

export const USERS: User[] = [
  { u: 'operator', role: 'op', name: 'Operator Ruang Kontrol', ket: 'Verifikasi & tutup ruas' },
  { u: 'manajemen', role: 'mgmt', name: 'Manajemen SIER', ket: 'Ringkasan & laporan' },
  { u: 'pic.teknik', role: 'Teknik', name: 'PIC Teknik', ket: 'Tugas unit Teknik' },
  { u: 'pic.keamanan', role: 'Keamanan', name: 'PIC Keamanan', ket: 'Tugas unit Keamanan' },
  { u: 'pic.lingkungan', role: 'Lingkungan', name: 'PIC Lingkungan', ket: 'Tugas unit Lingkungan' },
  { u: 'pic.bisnis', role: 'Bisnis', name: 'PIC Bisnis', ket: 'Tugas unit Bisnis' },
];

export const ROLE_LABELS: Record<string, string> = {
  op: 'Operator',
  mgmt: 'Manajemen',
  guest: 'Tamu',
  Teknik: 'PIC',
  Keamanan: 'PIC',
  Lingkungan: 'PIC',
  Bisnis: 'PIC',
};

export const DEMO_PASSWORD = 'sier2026';

export const MAP_NODES: Record<string, MapNode> = {
  G: { id: 'G', x: 0, y: 430, label: 'Gerbang utama' },
  D: { id: 'D', x: 180, y: 430 },
  CC: { id: 'CC', x: 180, y: 262, label: 'Kantor SIER' },
  IP: { id: 'IP', x: 180, y: 522, label: 'IPAL K-05' },
  A1: { id: 'A1', x: 320, y: 430 },
  A2: { id: 'A2', x: 700, y: 430, label: 'Simpang K-06' },
  A3: { id: 'A3', x: 1060, y: 430 },
  A4: { id: 'A4', x: 1180, y: 430 },
  N1: { id: 'N1', x: 320, y: 80 },
  N2: { id: 'N2', x: 700, y: 80 },
  N3: { id: 'N3', x: 1060, y: 80 },
  N4: { id: 'N4', x: 1180, y: 80 },
  S1: { id: 'S1', x: 320, y: 790 },
  S2: { id: 'S2', x: 700, y: 790 },
  S3: { id: 'S3', x: 1060, y: 790 },
  S4: { id: 'S4', x: 1180, y: 790 },
  T11: { id: 'T11', x: 320, y: 180, label: 'Kavling K-11 (PT Contoh E)' },
  T01: { id: 'T01', x: 700, y: 180, label: 'Kavling K-01 (PT Contoh A)' },
  T04: { id: 'T04', x: 962, y: 80, label: 'Kavling K-04' },
  T08: { id: 'T08', x: 700, y: 680, label: 'Kavling K-08 (PT Contoh D)' },
  T02: { id: 'T02', x: 562, y: 790, label: 'Pompa K-02' },
  T10: { id: 'T10', x: 1134, y: 790, label: 'Pompa K-10' },
  T09: { id: 'T09', x: 1060, y: 600, label: 'PJU K-09 (Jalan 3)' },
};

export const MAP_EDGES: MapEdge[] = [
  { k: 'G-D', a: 'G', b: 'D', len: 180 },
  { k: 'D-A1', a: 'D', b: 'A1', len: 140 },
  { k: 'CC-D', a: 'CC', b: 'D', len: 168 },
  { k: 'D-IP', a: 'D', b: 'IP', len: 90 },
  { k: 'A1-A2', a: 'A1', b: 'A2', len: 380 },
  { k: 'A2-A3', a: 'A2', b: 'A3', len: 360 },
  { k: 'A3-A4', a: 'A3', b: 'A4', len: 120 },
  { k: 'A1-T11', a: 'A1', b: 'T11', len: 250 },
  { k: 'T11-N1', a: 'T11', b: 'N1', len: 100 },
  { k: 'N1-N2', a: 'N1', b: 'N2', len: 380 },
  { k: 'N2-T04', a: 'N2', b: 'T04', len: 262 },
  { k: 'T04-N3', a: 'T04', b: 'N3', len: 98 },
  { k: 'N3-N4', a: 'N3', b: 'N4', len: 120 },
  { k: 'N2-T01', a: 'N2', b: 'T01', len: 100 },
  { k: 'T01-A2', a: 'T01', b: 'A2', len: 250 },
  { k: 'N3-A3', a: 'N3', b: 'A3', len: 350 },
  { k: 'N4-A4', a: 'N4', b: 'A4', len: 350 },
  { k: 'A1-S1', a: 'A1', b: 'S1', len: 360 },
  { k: 'A2-T08', a: 'A2', b: 'T08', len: 250 },
  { k: 'T08-S2', a: 'T08', b: 'S2', len: 110 },
  { k: 'A3-T09', a: 'A3', b: 'T09', len: 170 },
  { k: 'T09-S3', a: 'T09', b: 'S3', len: 190 },
  { k: 'A4-S4', a: 'A4', b: 'S4', len: 360 },
  { k: 'S1-T02', a: 'S1', b: 'T02', len: 242 },
  { k: 'T02-S2', a: 'T02', b: 'S2', len: 138 },
  { k: 'S2-S3', a: 'S2', b: 'S3', len: 360 },
  { k: 'S3-T10', a: 'S3', b: 'T10', len: 74 },
  { k: 'T10-S4', a: 'T10', b: 'S4', len: 46 },
];

export const EDGE_WEIGHTS: Record<string, number> = {
  lancar: 1,
  waspada: 3,
  padat: 2,
  macet: 5,
  tutup: Infinity,
};

export const EDGE_COLORS: Record<string, string> = {
  lancar: '#2F9E44',
  waspada: '#FAB005',
  padat: '#FAB005',
  macet: '#E8590C',
  tutup: '#E03131',
};

export const STATUS_COLORS: Record<string, string> = {
  Normal: '#2F9E44',
  Waspada: '#E67700',
  Gangguan: '#D9480F',
  Padam: '#C92A2A',
};

export const FLOW_BADGES: Record<string, string> = {
  Normal: 'b-Normal',
  Terdeteksi: 'b-Terdeteksi',
  Terverifikasi: 'b-Terverifikasi',
  Ditugaskan: 'b-Ditugaskan',
  'Dalam penanganan': 'b-Dalam',
  'Menunggu verifikasi': 'b-Menunggu',
  Selesai: 'b-Selesai',
  Waspada: 'b-Waspada',
  Gangguan: 'b-Gangguan',
  Padam: 'b-Padam',
};

export const SEVERITY_COLORS: Record<string, string> = {
  LOW: '#F59F00',
  MEDIUM: '#E8590C',
  HIGH: '#C92A2A',
  Lancar: '#2F9E44',
  Padat: '#F59F00',
  Macet: '#C92A2A',
  NORMAL: '#2F9E44',
};

export const M_PER_PX = 1.5;

export const SCENARIOS: Record<string, ScenarioConfig> = {
  banjir: {
    judul: 'Banjir / genangan',
    ic: '🌊',
    icBg: '#D0EBFF',
    lok: 'Jl. 1 depan K-11',
    lokCode: 'K-11',
    kategori: 'Banjir',
    pic: 'Teknik',
    sensor: 'Sensor muka air',
    unit: 'cm',
    ai: 'genangan',
    conf: 0.91,
    cam: 'CAM-K11',
    dest: 'T11',
    at: [320, 260],
    val: (dt, rec) => rec == null ? Math.min(42, 2 + dt * 1.1) : Math.max(0, Math.min(42, 2 + rec * 1.1) - (dt - rec) * 3),
    level: (v) => v < 5 ? 'NORMAL' : v < 15 ? 'LOW' : v <= 30 ? 'MEDIUM' : 'HIGH',
    thr: 'Low 5–<15 cm · Medium 15–30 cm · High > 30 cm',
    size: (v) => [
      ['Kedalaman', Math.round(v) + ' cm'],
      ['Luas genangan', (Math.round(v * 95 / 10) * 10).toLocaleString('id-ID') + ' m²'],
      ['Panjang ruas terendam', (v < 15 ? 60 : v <= 30 ? 150 : 250) + ' m'],
    ],
    edges: {
      MEDIUM: { 'A1-T11': 'waspada' },
      HIGH: { 'A1-T11': 'tutup' },
    },
    tenant: 'K-11',
  },
  kecelakaan: {
    judul: 'Kecelakaan',
    ic: '🚧',
    icBg: '#FFE3E3',
    lok: 'Simpang K-06 (Jl. 2)',
    lokCode: 'K-06',
    kategori: 'Kecelakaan',
    pic: 'Keamanan',
    sensor: 'AI CCTV (antrean)',
    unit: 'm',
    ai: 'accident',
    conf: 0.87,
    cam: 'CAM-K06',
    dest: 'T09',
    at: [740, 430],
    val: (dt, rec) => rec == null ? Math.min(320, dt * 22) : Math.max(0, Math.min(320, rec * 22) - (dt - rec) * 40),
    level: (v) => v < 80 ? 'LOW' : v <= 200 ? 'MEDIUM' : 'HIGH',
    thr: 'Low antrean < 80 m · Medium 80–200 m · High > 200 m',
    size: (v) => [
      ['Kendaraan terlibat', '2 (car + truck)'],
      ['Panjang antrean', Math.round(v) + ' m'],
      ['Orang di badan jalan', '2'],
    ],
    edges: {
      LOW: { 'A2-A3': 'waspada' },
      MEDIUM: { 'A2-A3': 'tutup' },
      HIGH: { 'A2-A3': 'tutup', 'A2-T08': 'tutup' },
    },
  },
  kemacetan: {
    judul: 'Kemacetan',
    ic: '🚗',
    icBg: '#FFF3BF',
    lok: 'Jalan utama (Jl. 1 – Jl. 2)',
    lokCode: null,
    kategori: 'Kemacetan',
    pic: 'Keamanan',
    sensor: 'AI CCTV (kecepatan rata-rata)',
    unit: 'km/j',
    ai: 'kemacetan',
    conf: 0.9,
    cam: 'CAM-UT',
    dest: 'T01',
    at: [510, 430],
    val: (dt, rec) => rec == null ? Math.max(4, 28 - dt * 0.9) : Math.min(28, Math.max(4, 28 - rec * 0.9) + (dt - rec) * 2),
    level: (v) => v > 20 ? 'Lancar' : v >= 10 ? 'Padat' : 'Macet',
    thr: 'Lancar > 20 km/j · Padat 10–20 km/j · Macet < 10 km/j',
    size: (v) => [
      ['Kecepatan rata-rata', Math.round(v) + ' km/j'],
      ['Jumlah kendaraan di zona', Math.round(Math.min(46, 10 + (28 - v) * 1.5)) + ''],
      ['Panjang ruas', Math.round(380 * M_PER_PX) + ' m'],
    ],
    edges: {
      Padat: { 'A1-A2': 'padat' },
      Macet: { 'A1-A2': 'macet' },
    },
    auto: true,
  },
  kebakaran: {
    judul: 'Kebakaran',
    ic: '🔥',
    icBg: '#FFE8CC',
    lok: 'Kavling K-08 (PT Contoh D)',
    lokCode: 'K-08',
    kategori: 'Kebakaran',
    pic: 'Keamanan',
    sensor: 'Sensor suhu',
    unit: '°C',
    ai: 'fire + smoke',
    conf: 0.93,
    cam: 'CAM-K08',
    dest: 'T10',
    at: [560, 690],
    val: (dt, rec) => rec == null ? Math.min(185, 32 + dt * 9) : Math.max(32, Math.min(185, 32 + rec * 9) - (dt - rec) * 25),
    level: (v) => v < 60 ? 'LOW' : v <= 120 ? 'MEDIUM' : 'HIGH',
    thr: 'Low < 60 °C · Medium 60–120 °C · High > 120 °C',
    size: (v) => [
      ['Suhu titik api', Math.round(v) + ' °C'],
      ['Luas area api', Math.round(Math.max(0, v - 32) * 1.1) + ' m²'],
      ['Radius aman', (v < 60 ? 25 : v <= 120 ? 60 : 120) + ' m'],
    ],
    edges: {
      MEDIUM: { 'A2-T08': 'tutup', 'T08-S2': 'tutup' },
      HIGH: { 'A2-T08': 'tutup', 'T08-S2': 'tutup', 'S1-T02': 'tutup', 'T02-S2': 'tutup' },
    },
    tenant: 'K-08',
  },
};

export const CAMERA_FEEDS: CameraFeed[] = [
  { id: 'CAM-K06', name: 'CCTV K-06 · Simpang Jl. 2', sub: 'Normal', scene: 'junction', inc: 'kecelakaan' },
  { id: 'CAM-K11', name: 'CCTV-IR baru · Jalan 1 dekat K-11', sub: 'Usulan · deteksi genangan', scene: 'road', inc: 'banjir' },
  { id: 'CAM-UT', name: 'CCTV-IR baru · Jalan utama (Jl. 1–Jl. 2)', sub: 'Usulan · deteksi kemacetan', scene: 'road', inc: 'kemacetan' },
  { id: 'CAM-K08', name: 'Kamera termal baru · Kavling K-08', sub: 'Usulan upgrade', scene: 'building', inc: 'kebakaran' },
  { id: 'CAM-K12', name: 'CCTV K-12 · Simpang Jl. 3', sub: 'Gangguan', scene: 'junction', asset: 'K-12' },
  { id: 'CAM-GT', name: 'CCTV Gerbang utama', sub: 'Normal', scene: 'gate' },
  { id: 'DC-TEK', name: 'Dashcam Mobil Teknik', sub: 'Kendaraan PIC Teknik', scene: 'dash', inc: 'banjir', dash: true },
  { id: 'DC-KMN', name: 'Dashcam Patroli Keamanan', sub: 'Kendaraan PIC Keamanan', scene: 'dash', dash: true },
];

export const ASSET_ICONS: Record<string, [string, string]> = {
  Pompa: ['💧', '#E7F5FF'],
  PJU: ['💡', '#FFF9DB'],
  IPAL: ['🧪', '#E6FCF5'],
  Saluran: ['〰️', '#E7F5FF'],
  CCTV: ['📷', '#F1F3F5'],
  Kavling: ['🏭', '#F1F3F5'],
};

export const JENIS_FILTER = ['Banjir', 'Kecelakaan', 'Kemacetan', 'Kebakaran', 'Air', 'Listrik', 'IPAL', 'PJU', 'Saluran', 'CCTV', 'Kavling'];

export const FLOW_OPTIONS = ['Normal', 'Terdeteksi', 'Terverifikasi', 'Ditugaskan', 'Dalam penanganan', 'Menunggu verifikasi', 'Selesai'];

export const PIC_OPTIONS = ['Teknik', 'Keamanan'];

// Kontak darurat per jenis insiden (arahan SIER): telepon instansi terkait.
export const EMERGENCY_CONTACTS: Partial<Record<IncidentType, { label: string; phone: string }[]>> = {
  kebakaran: [{ label: 'Damkar', phone: '112' }],
  kemacetan: [{ label: 'Polisi', phone: '110' }],
  banjir: [
    { label: 'Basarnas', phone: '115' },
    { label: 'PLN', phone: '123' },
  ],
};

export const LAYERS = [
  { id: 'Bangunan', label: 'Industri', defaultOn: true },
  { id: 'Air', label: 'Air', defaultOn: true },
  { id: 'Listrik', label: 'Listrik', defaultOn: true },
  { id: 'IPAL K-05', label: 'IPAL', defaultOn: true },
  { id: 'PJU', label: 'PJU', defaultOn: true },
  { id: 'CCTV', label: 'CCTV', defaultOn: true },
  { id: 'Kartu status SIER09', label: 'Status aset', defaultOn: true },
  { id: 'lyr-traffic', label: 'Status ruas jalan', defaultOn: true },
  { id: 'lyr-inc', label: 'Kejadian', defaultOn: true },
  { id: 'lyr-route', label: 'Rute', defaultOn: true },
];
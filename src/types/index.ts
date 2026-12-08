export type UserRole = 'op' | 'mgmt' | 'Teknik' | 'Keamanan' | 'Lingkungan' | 'Bisnis' | 'guest';

export interface ToastMessage {
  id: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
}

// Satu entri di pusat notifikasi (lonceng di header).
export interface NotificationEntry {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  t: number;
  read: boolean;
}

export interface User {
  u: string;
  role: UserRole;
  name: string;
  ket: string;
}

export type AssetStatus = 'Normal' | 'Waspada' | 'Gangguan' | 'Padam';
export type IncidentFlow = 'Normal' | 'Terdeteksi' | 'Terverifikasi' | 'Ditugaskan' | 'Dalam penanganan' | 'Menunggu verifikasi' | 'Selesai';
export type IncidentType = 'banjir' | 'kecelakaan' | 'kemacetan' | 'kebakaran';
export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'Lancar' | 'Padat' | 'Macet' | 'NORMAL';

export interface BaseItem {
  id: string;
  kind: 'aset' | 'inc';
  lok: string;
  lokCode?: string;
  jenis: string;
  kategori: string;
  pic: string;
  flow: IncidentFlow;
  masalah: string;
  log: [number, string][];
  updAt: number;
  // Alur penanganan (dipakai aset maupun kejadian)
  wo?: string;
  verifiedAt?: number;
  assignedAt?: number;
  repStart?: number;
  doneAt?: number;
  submitAt?: number;
  closedAt?: number;
  photo?: string;
  note?: string;
  safe?: boolean;
  by?: string;
  photos?: { t: number; src: string; note: string; by: string }[];
  rejects?: number;
  rejectReason?: string;
  approvedBy?: string;
}

export interface AssetItem extends BaseItem {
  kind: 'aset';
  status: AssetStatus;
  ins: boolean;
  age0: number;
  nama: string;
  sev: SeverityLevel | '-';
  conf: null;
  src: string;
  off: number;
}

export interface IncidentItem extends BaseItem {
  kind: 'inc';
  type: IncidentType;
  start: number;
  conf: number;
  src: string;
  samples: [number, number][];
  lastLv?: SeverityLevel;
  lvSubmit?: SeverityLevel;
}

export type SIERItem = AssetItem | IncidentItem;

export interface MapNode {
  id: string;
  x: number;
  y: number;
  label?: string;
}

export interface MapEdge {
  k: string;
  a: string;
  b: string;
  len: number;
}

export interface RouteResult {
  path: string[];
  cost: number;
  len: number;
}

export interface ScenarioConfig {
  judul: string;
  ic: string;
  icBg: string;
  lok: string;
  lokCode?: string;
  kategori: string;
  pic: string;
  sensor: string;
  unit: string;
  ai: string;
  conf: number;
  cam: string;
  dest: string;
  at: [number, number];
  val: (dt: number, rec: number | null) => number;
  level: (v: number) => SeverityLevel;
  thr: string;
  size: (v: number) => [string, string][];
  edges: Partial<Record<SeverityLevel, Record<string, string>>>;
  tenant?: string;
  auto?: boolean;
}

export interface CameraFeed {
  id: string;
  name: string;
  sub: string;
  scene: 'road' | 'junction' | 'building' | 'gate' | 'dash';
  inc?: IncidentType;
  asset?: string;
  dash?: boolean;
}

export interface DetectionLog {
  cam: string;
  kelas: string;
  severity: SeverityLevel | null;
  conf: number;
  bbox: [number, number, number, number];
  mode: 'day' | 'IR';
  t: string;
}

export interface KPIData {
  label: string;
  value: string | number;
}

export interface ReportData {
  timestamp: string;
  generatedBy: string;
  assets: {
    total: number;
    normal: number;
    waspada: number;
    gangguan: number;
    padam: number;
    withActiveIncidents: number;
    staleCount: number;
    avgAge: number;
    maxAge: number;
    maxAgeAsset: string;
  };
  incidents: Array<{
    id: string;
    wo?: string;
    masalah: string;
    lokCode: string;
    severity: SeverityLevel;
    flow: IncidentFlow;
    pic: string;
    log: [number, string][];
  }>;
  roadStatus: Record<string, string>;
  route: {
    from: string;
    to: string;
    normalPath: string[];
    currentPath: string[];
    normalLen: number;
    currentLen: number;
    diverted: boolean;
  };
  completedRepairs: Array<{
    id: string;
    lokCode: string;
    masalah: string;
    photoBy: string;
    submittedAt: number;
    approvedBy: string;
    approvedAt: number;
    note?: string;
  }>;
  pendingVerification: Array<{
    id: string;
    lokCode: string;
    masalah: string;
    photoBy: string;
    submittedAt: number;
  }>;
}
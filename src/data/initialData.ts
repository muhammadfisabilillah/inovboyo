import type { AssetItem, SIERItem, IncidentItem, IncidentType } from '../types';
import { SCENARIOS, MAP_NODES, MAP_EDGES, EDGE_WEIGHTS, M_PER_PX } from '../constants';

function reportDetectionTime(item: SIERItem): number | null {
  if (item.kind === 'inc') return item.start;
  return item.masalah !== '-' ? -item.age0 : null;
}

function reportRepairTime(item: SIERItem): { t: number; label: 'Mulai' | 'Selesai' } | null {
  if (item.submitAt != null && (item.flow === 'Menunggu verifikasi' || item.flow === 'Selesai')) {
    return { t: item.submitAt, label: 'Selesai' };
  }
  if (item.repStart != null) return { t: item.repStart, label: 'Mulai' };
  return null;
}

export const SIER09_INITIAL: AssetItem[] = [
  { kind: 'aset', id: 'K-01', lok: 'K-01', jenis: 'Kavling', status: 'Normal', ins: false, age0: 8, pic: 'Bisnis', nama: 'PT Contoh A', kategori: 'Kavling', masalah: '-', flow: 'Normal', off: 0, sev: '-', conf: null, src: 'Data dummy SIER09', log: [], updAt: -8 },
  { kind: 'aset', id: 'K-02', lok: 'K-02', jenis: 'Pompa', status: 'Gangguan', ins: true, age0: 45, pic: 'Teknik', nama: '', kategori: 'Pompa', masalah: 'Pompa gangguan', flow: 'Terdeteksi', off: 1, sev: 'MEDIUM', conf: null, src: 'Data dummy SIER09', log: [[0, 'Tercatat di data dummy SIER09: Gangguan']], updAt: -45 },
  { kind: 'aset', id: 'K-03', lok: 'K-03', jenis: 'PJU', status: 'Padam', ins: true, age0: 95, pic: 'Teknik', nama: 'Jalan utama', kategori: 'PJU', masalah: 'PJU padam', flow: 'Terdeteksi', off: 2, sev: 'HIGH', conf: null, src: 'Data dummy SIER09', log: [[0, 'Tercatat di data dummy SIER09: Padam']], updAt: -95 },
  { kind: 'aset', id: 'K-04', lok: 'K-04', jenis: 'Kavling', status: 'Normal', ins: false, age0: 12, pic: 'Bisnis', nama: '', kategori: 'Kavling', masalah: '-', flow: 'Normal', off: 3, sev: '-', conf: null, src: 'Data dummy SIER09', log: [], updAt: -12 },
  { kind: 'aset', id: 'K-05', lok: 'K-05', jenis: 'IPAL', status: 'Waspada', ins: true, age0: 25, pic: 'Lingkungan', nama: '', kategori: 'IPAL', masalah: 'IPAL waspada', flow: 'Terdeteksi', off: 4, sev: 'LOW', conf: null, src: 'Data dummy SIER09', log: [[0, 'Tercatat di data dummy SIER09: Waspada']], updAt: -25 },
  { kind: 'aset', id: 'K-06', lok: 'K-06', jenis: 'CCTV', status: 'Normal', ins: false, age0: 15, pic: 'Keamanan', nama: 'Simpang Jl. 2', kategori: 'CCTV', masalah: '-', flow: 'Normal', off: 0, sev: '-', conf: null, src: 'Data dummy SIER09', log: [], updAt: -15 },
  { kind: 'aset', id: 'K-07', lok: 'K-07', jenis: 'Saluran', status: 'Waspada', ins: true, age0: 35, pic: 'Teknik', nama: '', kategori: 'Saluran', masalah: 'Saluran waspada', flow: 'Terdeteksi', off: 1, sev: 'LOW', conf: null, src: 'Data dummy SIER09', log: [[0, 'Tercatat di data dummy SIER09: Waspada']], updAt: -35 },
  { kind: 'aset', id: 'K-08', lok: 'K-08', jenis: 'Kavling', status: 'Normal', ins: false, age0: 17, pic: 'Bisnis', nama: 'PT Contoh D', kategori: 'Kavling', masalah: '-', flow: 'Normal', off: 2, sev: '-', conf: null, src: 'Data dummy SIER09', log: [], updAt: -17 },
  { kind: 'aset', id: 'K-09', lok: 'K-09', jenis: 'PJU', status: 'Padam', ins: true, age0: 60, pic: 'Teknik', nama: 'Jalan 3', kategori: 'PJU', masalah: 'PJU padam', flow: 'Terdeteksi', off: 3, sev: 'HIGH', conf: null, src: 'Data dummy SIER09', log: [[0, 'Tercatat di data dummy SIER09: Padam']], updAt: -60 },
  { kind: 'aset', id: 'K-10', lok: 'K-10', jenis: 'Pompa', status: 'Normal', ins: false, age0: 10, pic: 'Teknik', nama: '', kategori: 'Pompa', masalah: '-', flow: 'Normal', off: 4, sev: '-', conf: null, src: 'Data dummy SIER09', log: [], updAt: -10 },
  { kind: 'aset', id: 'K-11', lok: 'K-11', jenis: 'Kavling', status: 'Normal', ins: false, age0: 6, pic: 'Bisnis', nama: 'PT Contoh E', kategori: 'Kavling', masalah: '-', flow: 'Normal', off: 0, sev: '-', conf: null, src: 'Data dummy SIER09', log: [], updAt: -6 },
  { kind: 'aset', id: 'K-12', lok: 'K-12', jenis: 'CCTV', status: 'Gangguan', ins: true, age0: 75, pic: 'Keamanan', nama: 'Simpang Jl. 3', kategori: 'CCTV', masalah: 'CCTV gangguan', flow: 'Terdeteksi', off: 1, sev: 'MEDIUM', conf: null, src: 'Data dummy SIER09', log: [[0, 'Tercatat di data dummy SIER09: Gangguan']], updAt: -75 },
];

let incSeq = 1;

export function createIncident(type: IncidentType, currentTime: number): IncidentItem {
  const c = SCENARIOS[type];
  const item: IncidentItem = {
    kind: 'inc',
    id: `EV-S${String(incSeq++).padStart(2, '0')}`,
    type,
    lok: c.lok,
    lokCode: c.lokCode,
    jenis: c.kategori,
    kategori: c.kategori,
    masalah: `${c.judul} (simulasi)`,
    pic: c.pic,
    flow: 'Terdeteksi',
    start: currentTime,
    conf: c.conf,
    src: 'AI CCTV + sensor',
    samples: [],
    updAt: currentTime,
    log: [[currentTime, `Terdeteksi otomatis oleh YOLO (${c.ai}, keyakinan ${(c.conf * 100).toFixed(2)}%) di ${c.cam}${c.sensor.startsWith('Sensor') ? ' + ' + c.sensor : ''}`]],
  };
  return item;
}

export function calculateIncidentValue(item: IncidentItem, at: number): number {
  const c = SCENARIOS[item.type];
  const dt = at - item.start;
  const rec = item.doneAt != null && at >= item.doneAt ? item.doneAt - item.start : null;
  return c.val(dt, rec);
}

export function getIncidentModel(item: IncidentItem, at: number) {
  const c = SCENARIOS[item.type];
  const v = item.type === 'kemacetan' ? calculateIncidentValue(item, at) : (item.samples.length ? item.samples[item.samples.length - 1][1] : calculateIncidentValue(item, at));
  return { v, lv: c.level(v), size: c.size(v) };
}

export function getSeverity(item: SIERItem, at: number): string {
  if (item.kind === 'aset') return item.sev;
  return getIncidentModel(item, at).lv;
}

export function sampleSensors(items: SIERItem[], currentTime: number) {
  items.filter(x => x.kind === 'inc').forEach((it: IncidentItem) => {
    const n = Math.floor((currentTime - it.start) / 5);
    while (it.samples.length <= n) {
      const tt = it.start + it.samples.length * 5;
      it.samples.push([tt, calculateIncidentValue(it, tt)]);
    }
  });
}

export function getLastSample(item: IncidentItem): [number, number] {
  return item.samples.length ? item.samples[item.samples.length - 1] : [item.start, calculateIncidentValue(item, item.start)];
}

export function ageOf(item: SIERItem, currentTime: number): number {
  if (item.kind !== 'aset') {
    const last = getLastSample(item);
    return Math.floor(currentTime - last[0]);
  }
  return Math.floor(currentTime - item.updAt);
}

// Jam kawasan dimulai 07:00 seperti prototipe HTML.
export const CAMPUS_TIME_OFFSET = 7 * 60;

export function formatTime(minutes: number): string {
  const total = minutes + CAMPUS_TIME_OFFSET;
  const h = Math.floor(total / 60) % 24;
  const m = Math.floor(total % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatPct(n: number): string {
  return n.toFixed(2).replace('.', ',');
}

export function dijkstra(from: string, to: string, edgeStates?: Record<string, string>): { path: string[]; cost: number; len: number } | null {
  const dist: Record<string, number> = {};
  const prev: Record<string, string> = {};
  const Q = new Set(Object.keys(MAP_NODES));

  Object.keys(MAP_NODES).forEach(n => dist[n] = Infinity);
  dist[from] = 0;

  while (Q.size) {
    let u: string | null = null;
    Q.forEach(n => { if (u === null || dist[n] < dist[u]) u = n; });
    if (!u || dist[u] === Infinity) break;
    Q.delete(u);
    if (u === to) break;

    MAP_EDGES.forEach(e => {
      if (e.a !== u && e.b !== u) return;
      const v = e.a === u ? e.b : e.a;
      const state = edgeStates?.[e.k] || 'lancar';
      const w = e.len * EDGE_WEIGHTS[state];
      if (w === Infinity || !Q.has(v)) return;
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        prev[v] = u;
      }
    });
  }

  if (dist[to] === Infinity) return null;

  const path = [to];
  while (path[0] !== from) path.unshift(prev[path[0]]);

  let len = 0;
  for (let i = 1; i < path.length; i++) {
    const edge = MAP_EDGES.find(e => (e.a === path[i - 1] && e.b === path[i]) || (e.b === path[i - 1] && e.a === path[i]));
    if (edge) len += edge.len;
  }

  return { path, cost: dist[to], len };
}

export function getEdgeStates(items: SIERItem[], time = 0): Record<string, string> {
  const st: Record<string, string> = {};
  MAP_EDGES.forEach(e => st[e.k] = 'lancar');

  const rank = { lancar: 0, padat: 1, waspada: 2, macet: 3, tutup: 4 };

  items.filter((x): x is IncidentItem => x.kind === 'inc' && x.flow !== 'Selesai').forEach(it => {
    const c = SCENARIOS[it.type];
    const m = getIncidentModel(it, time);
    const lv = it.flow === 'Menunggu verifikasi' && it.lvSubmit ? it.lvSubmit : m.lv;
    if (!c.auto && it.flow === 'Terdeteksi') return;
    Object.entries(c.edges[lv] || {}).forEach(([k, s]) => {
      if (rank[s as keyof typeof rank] > rank[st[k] as keyof typeof rank]) st[k] = s;
    });
  });

  return st;
}

export function formatPercent(n: number): string {
  return n.toFixed(2).replace('.', ',');
}

export function activeIncidentFor(items: SIERItem[], type: IncidentType): IncidentItem | undefined {
  return items.find((x): x is IncidentItem => x.kind === 'inc' && x.type === type && x.flow !== 'Selesai');
}

export function buildReport(items: any[], time: number, routeFrom: string, routeTo: string, edgeStates: Record<string, string>, generatedBy: string) {
  const as = items.filter(x => x.kind === 'aset');
  const ages = as.map(a => Math.floor(time - a.updAt));
  const cnt = (s: string) => as.filter(x => x.status === s).length;
  
  const lines: string[] = [];
  lines.push('LAPORAN KONDISI KAWASAN INDUSTRI SIER');
  lines.push(`Disusun otomatis oleh DASHCAM · ${formatTime(time)} · ${generatedBy}`);
  lines.push('DATA DUMMY/ILUSTRASI · bukan kondisi sebenarnya');
  lines.push('');
  
  lines.push('1. RINGKASAN ASET (12 lokasi)');
  lines.push(`   Normal ${cnt('Normal')} · Waspada ${cnt('Waspada')} · Gangguan ${cnt('Gangguan')} · Padam ${cnt('Padam')}`);
  lines.push(`   Aset dengan kendala belum selesai: ${as.filter(x => x.flow !== 'Normal' && x.flow !== 'Selesai').length}`);
  lines.push(`   Data diperbarui ≤ 15 menit: ${ages.filter(a => a <= 15).length}/12 · rata-rata ${formatPercent(ages.reduce((a, b) => a + b, 0) / 12)} menit · terlama ${Math.max(...ages)} menit (${as[ages.indexOf(Math.max(...ages))].lok})`);
  lines.push('');
  
  lines.push('2. KRONOLOGI KENDALA (waktu terdeteksi / penugasan / perbaikan)');
  items.filter(x => x.flow !== 'Normal').forEach((it, i) => {
    lines.push(`   ${i + 1}) ${it.id}${it.wo ? ' / ' + it.wo : ''} · ${it.masalah} · ${it.lokCode || it.lok} · keparahan ${getSeverity(it, time)} · status ${it.flow} · PIC ${it.pic}`);
    const detectedAt = reportDetectionTime(it);
    const repairedAt = reportRepairTime(it);
    lines.push(`      Waktu terdeteksi ${detectedAt != null ? formatTime(detectedAt) : '-'} · penugasan ${it.assignedAt != null ? formatTime(it.assignedAt) : '-'} · perbaikan ${repairedAt ? formatTime(repairedAt.t) + ' (' + repairedAt.label + ')' : '-'}`);
    it.log.forEach(([t, s]: [number, string]) => lines.push(`      ${formatTime(t)}  ${s}`));
  });
  lines.push('');
  
  lines.push('3. STATUS RUAS JALAN');
  const bad = Object.entries(edgeStates).filter(([, s]) => s !== 'lancar');
  lines.push(bad.length ? bad.map(([k, s]) => `   ${k}: ${s}`).join('\n') : '   Semua ruas lancar.');
  const normalRoute = dijkstra(routeFrom, routeTo, {});
  const currentRoute = dijkstra(routeFrom, routeTo, edgeStates);
  lines.push(`   Rute ${MAP_NODES[routeFrom]?.label} → ${MAP_NODES[routeTo]?.label}: ` + (!currentRoute ? 'tidak ada rute' : currentRoute.path.join() !== normalRoute?.path.join() ? `dialihkan, ${Math.round(currentRoute.len * M_PER_PX)} m (normal ${Math.round(normalRoute!.len * M_PER_PX)} m)` : `normal, ${Math.round(currentRoute.len * M_PER_PX)} m`));
  
  const done = items.filter(x => x.flow === 'Selesai');
  lines.push('');
  lines.push('4. PERBAIKAN DISETUJUI COMMAND CENTER (FOTO BUKTI)');
  lines.push(done.length ? done.map(it => `   ${it.wo || it.id} · ${it.lokCode || it.lok} · foto oleh ${it.by} ${formatTime(it.submitAt || 0)} · disetujui ${it.approvedBy} ${formatTime(it.closedAt || 0)}${it.note ? ' · ' + it.note : ''}`).join('\n') : '   Belum ada.');
  
  const wq = items.filter(x => x.flow === 'Menunggu verifikasi');
  lines.push('');
  lines.push('5. MENUNGGU VERIFIKASI COMMAND CENTER');
  lines.push(wq.length ? wq.map(it => `   ${it.wo} · ${it.lokCode || it.lok} · foto oleh ${it.by} ${formatTime(it.submitAt || 0)}`).join('\n') : '   Tidak ada.');
  
  return lines.join('\n');
}
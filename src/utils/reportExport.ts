import type { SIERItem } from '../types';
import { formatTime } from '../data/initialData';
import { ALL_MAP_POINTS, IPAL_POINTS, effectiveStatus, freshnessRecords, isOverLimit, utilityAgeMin, type UtilityTask } from '../data/utilities';

export interface ReportSnapshot {
  items: SIERItem[];
  time: number;
  routeFrom: string;
  routeTo: string;
  edgeStates: Record<string, string>;
  generatedBy: string;
  utilityTasks: UtilityTask[];
}

const fmt = (value: number | null | undefined) => value == null ? '-' : formatTime(value);
const fileStamp = (time: number) => formatTime(time).replace(':', '');

// Baris laporan = task Fase 4 (sumber sama dengan peta & tab Tugas).
function reportRows(snapshot: ReportSnapshot) {
  const { time, utilityTasks } = snapshot;
  const pointById = new Map(ALL_MAP_POINTS.map(p => [p.id, p]));
  return [...utilityTasks].sort((a, b) => a.createdAt - b.createdAt).map((t, i) => {
    const pt = pointById.get(t.sourceKind === 'industry' ? (t.industryId || t.sourceId) : t.sourceId);
    return {
      no: i + 1,
      id: t.sourceId,
      wo: t.id,
      jenis: t.type,
      kendala: t.description,
      lokasi: t.sourceLabel,
      severity: t.severity,
      flow: t.status === 'Baru' ? 'Terdeteksi' : t.status,
      pic: t.pic,
      detected: fmt(t.createdAt),
      assigned: fmt(t.assignedAt),
      repair: fmt(t.startedAt),
      done: fmt(t.doneAt),
      updated: pt ? fmt(time - utilityAgeMin(pt)) : fmt(time),
      note: t.status === 'Selesai'
        ? (t.photo ? 'Foto terlampir di aplikasi' : 'Foto bukti: placeholder dummy')
        : t.status === 'Menunggu verifikasi'
          ? 'Foto terkirim — menunggu verifikasi'
          : '',
    };
  });
}

function ipalSummaryRows(snapshot: ReportSnapshot): [string, string][] {
  const { utilityTasks } = snapshot;
  return IPAL_POINTS.flatMap(p => {
    if (!p.sampel) return [];
    const recovered = utilityTasks.some(t => t.sourceKind === 'point' && t.sourceId === p.id && t.status === 'Selesai');
    const status = recovered ? 'Pulih' : isOverLimit(p) ? 'Melebihi ambang' : 'Normal';
    return [[`${p.id} BOD/COD`, `BOD ${p.sampel.bod}/${p.sampel.bodLimit} · COD ${p.sampel.cod}/${p.sampel.codLimit} mg/L — ${status}`] as [string, string]];
  });
}

function reportSummary(snapshot: ReportSnapshot) {
  const eff = ALL_MAP_POINTS.map(p => effectiveStatus(p, snapshot.utilityTasks));
  const cnt = (s: string) => eff.filter(x => x === s).length;
  const open = snapshot.utilityTasks.filter(t => t.status !== 'Selesai');
  const fresh = freshnessRecords();
  const stale = fresh.filter(r => r.ageMin > 15);
  const oldest = fresh.reduce((m, r) => (r.ageMin > m.ageMin ? r : m), fresh[0]);
  const closedRoads = Object.values(snapshot.edgeStates).filter(status => status === 'tutup').length;
  const industriCount = ALL_MAP_POINTS.filter(p => p.layer === 'Bangunan').length;
  return [
    ['Disusun pada', formatTime(snapshot.time)],
    ['Disusun oleh', snapshot.generatedBy || '-'],
    ['Total titik peta', `${ALL_MAP_POINTS.length} (${industriCount} industri + ${ALL_MAP_POINTS.length - industriCount} utilitas)`],
    ['Normal', cnt('Normal')],
    ['Waspada', cnt('Waspada')],
    ['Gangguan', cnt('Gangguan')],
    ['Padam', cnt('Padam')],
    ['Offline', cnt('Offline')],
    ['Tugas aktif', open.length],
    ['Tugas selesai', snapshot.utilityTasks.length - open.length],
    ['Tugas aktif per PIC', `Teknik ${open.filter(t => t.pic === 'Teknik').length} · Keamanan ${open.filter(t => t.pic === 'Keamanan').length}`],
    ['Data lebih dari 15 menit', `${stale.length}, terlama ${oldest.id} ${oldest.ageMin} menit`],
    ...ipalSummaryRows(snapshot),
    ['Ruas ditutup', closedRoads],
    ['Rute asal', snapshot.routeFrom],
    ['Rute tujuan', snapshot.routeTo],
    ['Keterangan', 'DATA DUMMY/ILUSTRASI, bukan kondisi operasional sebenarnya'],
  ];
}

export async function downloadReportExcel(snapshot: ReportSnapshot) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  const summary = XLSX.utils.aoa_to_sheet([['LAPORAN KONDISI KAWASAN INDUSTRI SIER'], [], ['Informasi', 'Nilai'], ...reportSummary(snapshot)]);
  summary['!cols'] = [{ wch: 36 }, { wch: 54 }];
  XLSX.utils.book_append_sheet(wb, summary, 'Ringkasan');

  const rows = reportRows(snapshot);
  const incidents = XLSX.utils.json_to_sheet(rows.map(row => ({
    'No': row.no,
    'ID Kendala': row.id,
    'No. Tugas': row.wo,
    'Jenis': row.jenis,
    'Kendala': row.kendala,
    'Lokasi': row.lokasi,
    'Keparahan': row.severity,
    'Status': row.flow,
    'PIC': row.pic,
    'Waktu terdeteksi': row.detected,
    'Waktu penugasan': row.assigned,
    'Waktu dikerjakan': row.repair,
    'Waktu selesai': row.done,
    'Pembaruan terakhir': row.updated,
    'Catatan perbaikan': row.note,
  })));
  incidents['!cols'] = [7, 16, 14, 18, 30, 18, 14, 24, 16, 18, 18, 18, 18, 18, 40].map(wch => ({ wch }));
  XLSX.utils.book_append_sheet(wb, incidents, 'Daftar Kendala');

  const roads = Object.entries(snapshot.edgeStates).map(([road, status]) => ({ 'Ruas jalan': road, 'Status': status }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(roads), 'Status Jalan');
  XLSX.writeFile(wb, `Laporan_Kawasan_SIER_${fileStamp(snapshot.time)}.xlsx`);
}

export async function downloadReportPdf(snapshot: ReportSnapshot) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('LAPORAN KONDISI KAWASAN INDUSTRI SIER', 14, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Waktu laporan: ${formatTime(snapshot.time)} | Disusun oleh: ${snapshot.generatedBy || '-'}`, 14, 23);
  doc.setTextColor(180, 60, 30);
  doc.text('DATA SIMULASI/DUMMY, BUKAN KONDISI OPERASIONAL SEBENARNYA', 14, 29);
  doc.setTextColor(30, 40, 50);

  autoTable(doc, {
    startY: 34,
    head: [['Ringkasan', 'Nilai', 'Ringkasan', 'Nilai', 'Ringkasan', 'Nilai', 'Ringkasan', 'Nilai']],
    body: [
      ['Total titik peta', String(ALL_MAP_POINTS.length), 'Tugas aktif', String(snapshot.utilityTasks.filter(t => t.status !== 'Selesai').length), 'Tugas selesai', String(snapshot.utilityTasks.filter(t => t.status === 'Selesai').length), 'Ruas ditutup', String(Object.values(snapshot.edgeStates).filter(status => status === 'tutup').length)],
      ['Normal', String(ALL_MAP_POINTS.filter(p => effectiveStatus(p, snapshot.utilityTasks) === 'Normal').length), 'Gangguan', String(ALL_MAP_POINTS.filter(p => effectiveStatus(p, snapshot.utilityTasks) === 'Gangguan').length), 'Padam', String(ALL_MAP_POINTS.filter(p => effectiveStatus(p, snapshot.utilityTasks) === 'Padam').length), 'Offline', String(ALL_MAP_POINTS.filter(p => effectiveStatus(p, snapshot.utilityTasks) === 'Offline').length)],
    ],
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [11, 110, 120] },
  });

  const rows = reportRows(snapshot);
  const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
  autoTable(doc, {
    startY: lastY ? lastY + 6 : 55,
    head: [['No', 'ID / Tugas', 'Kendala', 'Lokasi', 'Keparahan', 'Status', 'PIC', 'Terdeteksi', 'Ditugaskan', 'Dikerjakan', 'Selesai']],
    body: rows.length ? rows.map(row => [String(row.no), `${row.id}\n${row.wo}`, row.kendala, row.lokasi, row.severity, row.flow, row.pic, row.detected, row.assigned, row.repair, row.done]) : [['-', '-', 'Tidak ada kendala tercatat', '-', '-', '-', '-', '-', '-', '-', '-']],
    theme: 'grid',
    styles: { fontSize: 7, cellPadding: 1.8, overflow: 'linebreak' },
    headStyles: { fillColor: [11, 110, 120] },
    columnStyles: { 0: { cellWidth: 9 }, 1: { cellWidth: 22 }, 2: { cellWidth: 45 }, 3: { cellWidth: 23 }, 4: { cellWidth: 18 }, 5: { cellWidth: 27 }, 6: { cellWidth: 20 }, 7: { cellWidth: 17 }, 8: { cellWidth: 17 }, 9: { cellWidth: 17 }, 10: { cellWidth: 17 } },
    didDrawPage: () => {
      doc.setFontSize(8);
      doc.setTextColor(110);
      doc.text(`DASHCAM SIER · Data simulasi · Halaman ${doc.getNumberOfPages()}`, 14, doc.internal.pageSize.getHeight() - 7);
    },
  });
  doc.save(`Laporan_Kawasan_SIER_${fileStamp(snapshot.time)}.pdf`);
}

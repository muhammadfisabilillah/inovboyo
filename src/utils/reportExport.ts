import type { SIERItem } from '../types';
import { getSeverity, formatTime } from '../data/initialData';

export interface ReportSnapshot {
  items: SIERItem[];
  time: number;
  routeFrom: string;
  routeTo: string;
  edgeStates: Record<string, string>;
  generatedBy: string;
}

const fmt = (value: number | null | undefined) => value == null ? '-' : formatTime(value);
const detectionTime = (item: SIERItem) => item.kind === 'inc' ? item.start : (item.masalah !== '-' ? -item.age0 : null);
const repairTime = (item: SIERItem) => item.submitAt ?? item.repStart ?? null;
const fileStamp = (time: number) => formatTime(time).replace(':', '');

function reportRows(snapshot: ReportSnapshot) {
  const { items, time } = snapshot;
  return items.filter(it => it.flow !== 'Normal' || it.masalah !== '-').map((it, i) => ({
    no: i + 1,
    id: it.id,
    wo: it.wo || '-',
    jenis: it.jenis,
    kendala: it.masalah,
    lokasi: it.lokCode || it.lok,
    severity: it.masalah === '-' ? '-' : getSeverity(it, time),
    flow: it.flow,
    pic: it.pic,
    detected: fmt(detectionTime(it)),
    assigned: fmt(it.assignedAt),
    repair: fmt(repairTime(it)),
    approved: fmt(it.closedAt),
    updated: fmt(it.updAt),
    note: it.note || '',
  }));
}

function reportSummary(snapshot: ReportSnapshot) {
  const assets = snapshot.items.filter((item): item is Extract<SIERItem, { kind: 'aset' }> => item.kind === 'aset');
  const active = snapshot.items.filter(item => item.flow !== 'Normal' && item.flow !== 'Selesai');
  const closedRoads = Object.values(snapshot.edgeStates).filter(status => status === 'tutup').length;
  return [
    ['Disusun pada', formatTime(snapshot.time)],
    ['Disusun oleh', snapshot.generatedBy || '-'],
    ['Total aset', assets.length],
    ['Aset Normal', assets.filter(item => item.status === 'Normal').length],
    ['Aset Waspada', assets.filter(item => item.status === 'Waspada').length],
    ['Aset Gangguan', assets.filter(item => item.status === 'Gangguan').length],
    ['Aset Padam', assets.filter(item => item.status === 'Padam').length],
    ['Kendala aktif', active.length],
    ['Menunggu verifikasi', snapshot.items.filter(item => item.flow === 'Menunggu verifikasi').length],
    ['Perbaikan selesai', snapshot.items.filter(item => item.flow === 'Selesai').length],
    ['Ruas ditutup', closedRoads],
    ['Rute asal', snapshot.routeFrom],
    ['Rute tujuan', snapshot.routeTo],
    ['Keterangan', 'Data simulasi/dummy, bukan kondisi operasional sebenarnya'],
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
    'Waktu perbaikan': row.repair,
    'Waktu disetujui': row.approved,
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
      ['Total aset', String(snapshot.items.filter(item => item.kind === 'aset').length), 'Kendala aktif', String(snapshot.items.filter(item => item.flow !== 'Normal' && item.flow !== 'Selesai').length), 'Menunggu verifikasi', String(snapshot.items.filter(item => item.flow === 'Menunggu verifikasi').length), 'Ruas ditutup', String(Object.values(snapshot.edgeStates).filter(status => status === 'tutup').length)],
      ['Aset normal', String(snapshot.items.filter(item => item.kind === 'aset' && item.status === 'Normal').length), 'Waspada', String(snapshot.items.filter(item => item.kind === 'aset' && item.status === 'Waspada').length), 'Gangguan', String(snapshot.items.filter(item => item.kind === 'aset' && item.status === 'Gangguan').length), 'Padam', String(snapshot.items.filter(item => item.kind === 'aset' && item.status === 'Padam').length)],
    ],
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [11, 110, 120] },
  });

  const rows = reportRows(snapshot);
  const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
  autoTable(doc, {
    startY: lastY ? lastY + 6 : 55,
    head: [['No', 'ID / WO', 'Kendala', 'Lokasi', 'Keparahan', 'Status', 'PIC', 'Terdeteksi', 'Ditugaskan', 'Perbaikan', 'Disetujui']],
    body: rows.length ? rows.map(row => [String(row.no), `${row.id}\n${row.wo}`, row.kendala, row.lokasi, row.severity, row.flow, row.pic, row.detected, row.assigned, row.repair, row.approved]) : [['-', '-', 'Tidak ada kendala tercatat', '-', '-', '-', '-', '-', '-', '-', '-']],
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

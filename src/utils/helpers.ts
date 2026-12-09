import type { SIERItem } from '../types';
import { STATUS_COLORS, SEVERITY_COLORS, FLOW_BADGES, SCENARIOS } from '../constants';
import { ageOf, getSeverity, formatTime, formatPct } from '../data/initialData';

export function getStatusColor(status: string): string {
  return STATUS_COLORS[status] || '#6C757D';
}

export function getSeverityColor(severity: string): string {
  return SEVERITY_COLORS[severity] || '#6C757D';
}

export function getFlowBadgeClass(flow: string): string {
  return FLOW_BADGES[flow] || 'b-Normal';
}

export function getItemAge(item: SIERItem, currentTime: number): number {
  return ageOf(item, currentTime);
}

export function getItemSeverity(item: SIERItem, currentTime: number): string {
  return getSeverity(item, currentTime);
}

export function formatTimeDisplay(minutes: number): string {
  return formatTime(minutes);
}

export function formatPercent(n: number): string {
  return formatPct(n);
}

export function getScenarioConfig(type: string) {
  return SCENARIOS[type as keyof typeof SCENARIOS];
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function truncate(str: string, max: number): string {
  if (str.length <= max) return str;
  return str.slice(0, max - 3) + '...';
}

export function formatNumber(n: number): string {
  return n.toLocaleString('id-ID');
}

export function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

export function timeAgo(minutes: number): string {
  if (minutes < 1) return 'baru saja';
  if (minutes < 60) return `${minutes} mnt lalu`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours} jam ${mins} mnt lalu` : `${hours} jam lalu`;
}

// Tampilkan jam "HH:MM" atau "-" bila waktu belum tercatat.
export function formatOptionalTime(t: number | null | undefined): string {
  if (t == null) return '-';
  return formatTimeDisplay(t);
}

// Waktu terdeteksi: kejadian memakai `start`, aset bermasalah memakai usia awal data (`age0`).
export function detectionAt(item: SIERItem): number | null {
  if (item.kind === 'inc') return item.start;
  return item.masalah !== '-' ? -item.age0 : null;
}

// Waktu perbaikan: selesai bila foto bukti sudah dikirim/disetujui, selain itu waktu mulai penanganan.
export function repairAt(item: SIERItem): { t: number; label: 'Mulai' | 'Selesai' } | null {
  if (item.submitAt != null && (item.flow === 'Menunggu verifikasi' || item.flow === 'Selesai')) {
    return { t: item.submitAt, label: 'Selesai' };
  }
  if (item.repStart != null) return { t: item.repStart, label: 'Mulai' };
  return null;
}
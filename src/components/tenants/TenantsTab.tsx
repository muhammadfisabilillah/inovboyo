import { useMemo, useState } from 'react';
import {
  Building2, Users, FileSpreadsheet, Search, Calendar, TriangleAlert,
  MapPin, Phone, Ruler, Briefcase, ChevronDown, Info, Plus, Pencil, Trash2, RotateCcw,
} from 'lucide-react';
import { type Tenant } from '../../data/tenants';
import { useAppStore } from '../../store/appStore';
import { SCENARIOS } from '../../constants';
import { cn } from '../../utils/helpers';
import type { SIERItem } from '../../types';
import { Button } from '../ui';
import { Modal } from '../ui/Modal';
import { TenantFormModal } from './TenantFormModal';

// === Utilitas kontrak ===
const DAY_MS = 86400000;
const today = () => new Date();

function contractDaysLeft(t: Tenant, ref = today()): number {
  return Math.ceil((new Date(t.kontrakAkhir).getTime() - ref.getTime()) / DAY_MS);
}

function contractProgress(t: Tenant, ref = today()): number {
  const start = new Date(t.kontrakMulai).getTime();
  const end = new Date(t.kontrakAkhir).getTime();
  return Math.max(0, Math.min(1, (ref.getTime() - start) / (end - start)));
}

// Industri dianggap aktif selama kontrak belum lewat (termasuk "Segera berakhir").
const isActive = (t: Tenant) => t.status !== 'Berakhir';

function daysLeftLabel(days: number): { text: string; tone: 'red' | 'amber' | 'green' | 'gray' } {
  if (days < 0) return { text: `Berakhir ${Math.abs(days)} hari lalu`, tone: 'gray' };
  if (days <= 90) return { text: `${days} hari lagi`, tone: 'red' };
  if (days <= 365) return { text: `${days} hari lagi`, tone: 'amber' };
  return { text: `${days} hari lagi`, tone: 'green' };
}

const TONE_CLASS: Record<string, string> = {
  red: 'bg-red-50 text-red-700 border-red-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  gray: 'bg-slate-100 text-slate-600 border-slate-200',
};

const PROGRESS_COLOR: Record<string, string> = {
  red: '#C92A2A',
  amber: '#F59F00',
  green: '#2F9E44',
  gray: '#ADB5BD',
};

// Radar kontrak: industri yang jatuh tempo ≤ 90 hari (masih aktif).
function useExpiringTenants(tenants: Tenant[]) {
  return useMemo(
    () => tenants
      .filter(t => isActive(t) && contractDaysLeft(t) <= 90)
      .sort((a, b) => contractDaysLeft(a) - contractDaysLeft(b)),
    [tenants],
  );
}

// === Kartu ringkasan ===
function SummaryTiles({ expiring, tenants }: { expiring: Tenant[]; tenants: Tenant[] }) {
  const active = tenants.filter(isActive);
  const totalKaryawan = active.reduce((n, t) => n + t.karyawan, 0);
  const totalLuas = active.reduce((n, t) => n + t.luasLahan, 0);
  const pma = active.filter(t => t.asal === 'PMA').length;

  const tiles = [
    { icon: Building2, label: 'Industri aktif', value: String(active.length), sub: `${tenants.length} total terdaftar`, color: 'text-teal-700 bg-teal-50' },
    { icon: Users, label: 'Tenaga kerja', value: totalKaryawan.toLocaleString('id-ID'), sub: 'orang (kawasan)', color: 'text-blue-700 bg-blue-50' },
    { icon: Ruler, label: 'Lahan disewakan', value: `${(totalLuas / 10000).toFixed(1)} ha`, sub: `${totalLuas.toLocaleString('id-ID')} m²`, color: 'text-emerald-700 bg-emerald-50' },
    { icon: Briefcase, label: 'PMA / PMDN', value: `${pma} / ${active.length - pma}`, sub: 'komposisi asal modal', color: 'text-violet-700 bg-violet-50' },
    { icon: TriangleAlert, label: 'Kontrak ≤ 90 hari', value: String(expiring.length), sub: 'perlu perpanjangan', color: expiring.length ? 'text-red-700 bg-red-50' : 'text-slate-600 bg-slate-50' },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
      {tiles.map(tile => {
        const Icon = tile.icon;
        return (
          <div key={tile.label} className="rounded-xl border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(16,42,50,0.04)] transition-shadow hover:shadow-[0_10px_24px_-12px_rgba(11,47,54,0.25)]">
            <span className={cn('inline-flex h-8 w-8 items-center justify-center rounded-lg', tile.color)}><Icon className="h-4 w-4" /></span>
            <p className="mt-2 text-xl font-bold tabular-nums text-slate-900">{tile.value}</p>
            <p className="text-[11px] font-medium text-slate-600">{tile.label}</p>
            <p className="text-[10px] text-slate-400">{tile.sub}</p>
          </div>
        );
      })}
    </div>
  );
}

// === Radar kontrak ===
function ContractRadar({ expiring, onSelect }: { expiring: Tenant[]; onSelect: (t: Tenant) => void }) {
  if (!expiring.length) {
    return (
      <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
        <h2 className="text-sm font-semibold text-slate-900">Radar kontrak</h2>
        <p className="mt-1 text-xs text-slate-500">Tidak ada kontrak yang jatuh tempo dalam 90 hari ke depan.</p>
      </article>
    );
  }
  return (
    <article className="overflow-hidden rounded-xl border border-amber-300 bg-amber-50/40 shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
      <div className="flex items-center gap-2 border-b border-amber-200 px-4 py-3">
        <TriangleAlert className="h-4 w-4 text-amber-600" />
        <h2 className="text-sm font-semibold text-slate-900">Radar kontrak</h2>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{expiring.length} industri</span>
        <span className="ml-auto text-[10px] text-slate-500">jatuh tempo ≤ 90 hari</span>
      </div>
      <ul className="divide-y divide-amber-100">
        {expiring.map(t => {
          const left = contractDaysLeft(t);
          const label = daysLeftLabel(left);
          return (
            <li key={t.id}>
              <button type="button" onClick={() => onSelect(t)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-amber-50/70">
                <span className={cn('min-w-[64px] rounded-md border px-1.5 py-1 text-center text-[10px] font-bold tabular-nums', TONE_CLASS[label.tone])}>
                  {left < 0 ? 'HABIS' : `${left} hari`}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-slate-900">{t.nama}</span>
                  <span className="block text-[10px] text-slate-500">{t.kavling} · s/d {formatDateID(t.kontrakAkhir)}</span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-slate-400" />
              </button>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

// === Baris tabel industri ===
function TenantRow({ t, onSelect, selected, incidentCounts }: {
  t: Tenant;
  onSelect: (t: Tenant) => void;
  selected: boolean;
  incidentCounts: Map<string, number>;
}) {
  const left = contractDaysLeft(t);
  const label = daysLeftLabel(left);
  const prog = contractProgress(t);
  const inc = incidentCounts.get(t.kavling) || 0;

  return (
    <tr
      onClick={() => onSelect(t)}
      className={cn('cursor-pointer transition-colors', selected ? 'bg-teal-50' : 'hover:bg-slate-50')}
    >
      <td className="whitespace-nowrap">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-[10px] font-bold text-teal-700">{t.id.replace('T-', 'T')}</span>
          <div>
            <p className="text-xs font-semibold text-slate-900">{t.nama}</p>
            <p className="text-[10px] text-slate-500">{t.bidang}</p>
          </div>
        </div>
      </td>
      <td>
        <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">{t.kavling}</span>
      </td>
      <td className="text-[11px] tabular-nums text-slate-600">
        {(t.luasLahan / 10000).toFixed(2)} ha
        <span className="block text-[10px] text-slate-400">{t.luasGedung.toLocaleString('id-ID')} m² bgn</span>
      </td>
      <td className="text-[11px] text-slate-600">
        {t.pic}
        <span className="block text-[10px] text-slate-400">{t.telp}</span>
      </td>
      <td className="whitespace-nowrap text-[11px] tabular-nums text-slate-600">
        {formatDateID(t.kontrakMulai)}
        <span className="block text-[10px] text-slate-400">s/d {formatDateID(t.kontrakAkhir)}</span>
      </td>
      <td className="min-w-[130px]">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full" style={{ width: `${Math.round(prog * 100)}%`, background: PROGRESS_COLOR[label.tone] }} />
          </div>
          <span className={cn('whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-bold', TONE_CLASS[label.tone])}>{label.text}</span>
        </div>
      </td>
      <td className="text-center">
        {inc > 0
          ? <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-100 px-1 text-[10px] font-bold text-red-700">{inc}</span>
          : <span className="text-[11px] text-slate-300">0</span>}
      </td>
    </tr>
  );
}

// === Detail industri (panel kanan) ===
function TenantDetail({ t, onClose, incidentCounts, onEdit, onDelete, canEdit }: {
  t: Tenant;
  onClose: () => void;
  incidentCounts: Map<string, number>;
  onEdit: (t: Tenant) => void;
  onDelete: (t: Tenant) => void;
  canEdit: boolean;
}) {
  const { items, selectItem, setActiveTab } = useAppStore();
  const left = contractDaysLeft(t);
  const label = daysLeftLabel(left);
  const prog = contractProgress(t);

  // Riwayat kejadian di kavling industri (dari data insiden aktif/riwayat).
  const relatedIncidents = items.filter(
    (x): x is Extract<SIERItem, { kind: 'inc' }> => {
      if (x.kind !== 'inc') return false;
      const cfg = SCENARIOS[x.type];
      return cfg?.lokCode === t.kavling || cfg?.tenant === t.kavling;
    },
  );
  // Aset di kavling industri.
  const relatedAssets = items.filter(
    (x): x is Extract<SIERItem, { kind: 'aset' }> => x.kind === 'aset' && x.id === t.kavling,
  );

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-teal-50/50 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-700">Profil industri</p>
          <h3 className="mt-0.5 truncate text-sm font-semibold text-slate-900">{t.nama}</h3>
          <p className="text-[11px] text-slate-500">{t.bidang} · {t.asal} · {t.id}</p>
        </div>
        <div className="flex items-center gap-1">
          {canEdit && (
            <>
              <button onClick={() => onEdit(t)} className="rounded-md px-2 py-1 text-[11px] font-semibold text-teal-700 transition hover:bg-white" aria-label={`Edit ${t.nama}`}><Pencil className="mr-1 inline h-3 w-3" />Edit</button>
              <button onClick={() => onDelete(t)} className="rounded-md px-2 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-white" aria-label={`Hapus ${t.nama}`}><Trash2 className="mr-1 inline h-3 w-3" />Hapus</button>
            </>
          )}
          <button onClick={onClose} className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-white hover:text-slate-800">Tutup</button>
        </div>
      </div>

      {/* Produk / komoditas */}
      <div className="border-b border-slate-100 px-4 py-2.5">
        <p className="text-[10px] font-medium text-slate-400">Produk yang dijual</p>
        <p className="mt-0.5 text-xs text-slate-700">{t.produk}</p>
      </div>

      {/* Garis waktu kontrak */}
      <div className="border-b border-slate-100 px-4 py-3">
        <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
          <span>{formatDateID(t.kontrakMulai)}</span>
          <span className={cn('rounded border px-1.5 py-0.5', TONE_CLASS[label.tone])}>
            {t.status === 'Berakhir'
              ? 'KONTRAK BERAKHIR'
              : t.status === 'Segera berakhir'
                ? `SEGERA BERAKHIR · ${label.text.toUpperCase()}`
                : label.text.toUpperCase()}
          </span>
          <span>{formatDateID(t.kontrakAkhir)}</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full transition-all" style={{ width: `${Math.round(prog * 100)}%`, background: PROGRESS_COLOR[label.tone] }} />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 px-4 py-3 text-xs">
        <Detail icon={MapPin} label="Kavling" value={t.kavling} />
        <Detail icon={Ruler} label="Luas lahan / gedung" value={`${t.luasLahan.toLocaleString('id-ID')} / ${t.luasGedung.toLocaleString('id-ID')} m²`} />
        <Detail icon={Users} label="Karyawan" value={t.karyawan.toLocaleString('id-ID') + ' orang'} />
        <Detail icon={Phone} label="PIC & kontak" value={`${t.pic} · ${t.telp}`} />
      </dl>

      {/* Aset terkait */}
      {relatedAssets.length > 0 && (
        <div className="border-t border-slate-100 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Aset kawasan</p>
          <ul className="mt-1.5 space-y-1">
            {relatedAssets.map(a => (
              <li key={a.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-2.5 py-1.5">
                <span className="text-xs text-slate-700">{a.id} · {a.jenis}{a.nama ? ' (' + a.nama + ')' : ''}</span>
                <span className={cn('rounded border px-1.5 py-0.5 text-[10px] font-bold',
                  a.status === 'Normal' ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : a.status === 'Waspada' ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : 'border-red-200 bg-red-50 text-red-700')}>{a.status}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Riwayat kejadian */}
      <div className="border-t border-slate-100 px-4 py-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
          Kejadian terkait ({incidentCounts.get(t.kavling) || 0})
        </p>
        {relatedIncidents.length === 0 ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400"><Info className="h-3.5 w-3.5" /> Belum ada kejadian tercatat di lokasi ini.</p>
        ) : (
          <ul className="mt-1.5 space-y-1">
            {relatedIncidents.slice(0, 4).map(inc => {
              const cfg = SCENARIOS[inc.type];
              return (
                <li key={inc.id}>
                  <button
                    type="button"
                    onClick={() => { selectItem(inc.id); setActiveTab('t-peta'); }}
                    className="flex w-full items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-2.5 py-1.5 text-left transition hover:border-teal-300 hover:bg-teal-50/60"
                  >
                    <span aria-hidden="true">{cfg.ic}</span>
                    <span className="min-w-0 flex-1 truncate text-xs text-slate-700">{cfg.judul} · {inc.flow}</span>
                    <span className="text-[10px] text-slate-400">lihat</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </article>
  );
}

function Detail({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1 text-[10px] font-medium text-slate-400"><Icon className="h-3 w-3" /> {label}</dt>
      <dd className="mt-0.5 font-semibold text-slate-800">{value}</dd>
    </div>
  );
}

// === Format tanggal Indonesia ===
function formatDateID(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

// === Export Excel ===
async function exportTenantsExcel(refTimeLabel: string, tenants: Tenant[]) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const rows = tenants.map((t, i) => {
    const left = contractDaysLeft(t);
    return {
      'No': i + 1,
      'ID Industri': t.id,
      'Nama Perusahaan': t.nama,
      'Sektor': t.bidang,
      'Produk yang Dijual': t.produk,
      'Asal Modal': t.asal,
      'Kavling': t.kavling,
      'Luas Lahan (m²)': t.luasLahan,
      'Luas Gedung (m²)': t.luasGedung,
      'Karyawan': t.karyawan,
      'PIC': t.pic,
      'Kontak': t.telp,
      'Kontrak Mulai': formatDateID(t.kontrakMulai),
      'Kontrak Berakhir': formatDateID(t.kontrakAkhir),
      'Sisa Hari': t.status === 'Berakhir' ? 'Berakhir' : left,
      'Status Kontrak': t.status,
    };
  });
  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet['!cols'] = [5, 9, 30, 22, 34, 11, 9, 13, 14, 10, 20, 16, 15, 16, 10, 15].map(wch => ({ wch }));
  XLSX.utils.book_append_sheet(wb, sheet, 'Daftar Industri');

  const summary = XLSX.utils.aoa_to_sheet([
    ['REKAP INDUSTRI KAWASAN SIER'],
    ['Disusun', refTimeLabel],
    ['Keterangan', 'Data dummy/ilustrasi, bukan data kontrak sebenarnya'],
    [],
    ['Metrik', 'Nilai'],
    ['Total industri terdaftar', tenants.length],
    ['Industri aktif', tenants.filter(isActive).length],
    ['Industri segera berakhir (≤ 365 hari)', tenants.filter(t => t.status === 'Segera berakhir').length],
    ['Industri PMA', tenants.filter(t => t.asal === 'PMA' && isActive(t)).length],
    ['Industri PMDN', tenants.filter(t => t.asal === 'PMDN' && isActive(t)).length],
    ['Total tenaga kerja', tenants.filter(isActive).reduce((n, t) => n + t.karyawan, 0)],
    ['Total luas lahan (m²)', tenants.filter(isActive).reduce((n, t) => n + t.luasLahan, 0)],
    ['Kontrak jatuh tempo ≤ 90 hari', tenants.filter(t => isActive(t) && contractDaysLeft(t) <= 90 && contractDaysLeft(t) >= 0).length],
  ]);
  summary['!cols'] = [{ wch: 32 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, summary, 'Rekap');

  XLSX.writeFile(wb, `Daftar_Industri_SIER_${refTimeLabel.replace(/[:\s]/g, '')}.xlsx`);
}

// === Tab utama ===
export function TenantsTab() {
  const tenants = useAppStore(s => s.tenants);
  const { addTenant, updateTenant, deleteTenant, resetTenants } = useAppStore();
  const { user, items } = useAppStore();

  // Operator & Manajemen boleh mengubah data industri.
  const canEdit = user?.role === 'op' || user?.role === 'mgmt';

  const expiring = useExpiringTenants(tenants);
  const [query, setQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'semua' | 'aktif' | 'berakhir' | 'expiring'>('semua');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useMemo(() => tenants.find(t => t.id === selectedId) ?? null, [tenants, selectedId]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Tenant | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Tenant | null>(null);
  const { pushToast } = useAppStore();

  // Hitung kejadian per kavling (insiden aktif, dari store).
  const incidentCounts = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach(x => {
      if (x.kind !== 'inc') return;
      const cfg = SCENARIOS[x.type];
      if (!cfg) return;
      if (cfg.lokCode) m.set(cfg.lokCode, (m.get(cfg.lokCode) || 0) + 1);
      if (cfg.tenant) m.set(cfg.tenant, (m.get(cfg.tenant) || 0) + 1);
    });
    return m;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tenants.filter(t => {
      if (filterStatus === 'aktif' && t.status === 'Berakhir') return false;
      if (filterStatus === 'berakhir' && t.status !== 'Berakhir') return false;
      if (filterStatus === 'expiring' && !(isActive(t) && contractDaysLeft(t) <= 90)) return false;
      if (!q) return true;
      return [t.nama, t.bidang, t.produk, t.kavling, t.pic, t.id].some(f => f.toLowerCase().includes(q));
    });
  }, [tenants, query, filterStatus]);

  const [timeLabel] = useState(() => new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }));

  const openAdd = () => { setEditTarget(null); setModalOpen(true); };
  const openEdit = (t: Tenant) => { setEditTarget(t); setModalOpen(true); };

  const handleDelete = (t: Tenant) => {
    deleteTenant(t.id);
    setConfirmDelete(null);
    if (selectedId === t.id) setSelectedId(null);
    pushToast('Industri dihapus: ' + t.nama, 'info');
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 pb-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0D2B34] via-[#102C35] to-[#115E6B] px-6 py-5 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -right-14 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-teal-100/10 text-teal-200"><Building2 className="h-5 w-5" /></span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-100">Manajemen industri</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.7rem]">Direktori industri &amp; kontrak</h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">Data industri kawasan, masa kontrak, dan keterkaitan dengan aset serta kejadian. Klik baris untuk detail.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:self-end">
            <Button
              type="button"
              onClick={openAdd}
              disabled={!canEdit}
              title={canEdit ? 'Tambah industri baru' : 'Hanya Operator/Manajemen yang dapat menambah'}
              className="inline-flex items-center gap-2 self-start rounded-lg bg-teal-300 px-3.5 py-2 text-xs font-bold text-[#102C35] transition hover:bg-teal-200 sm:self-end"
            >
              <Plus className="h-4 w-4" /> Tambah industri
            </Button>
            <Button
              type="button"
              onClick={() => exportTenantsExcel(timeLabel, tenants)}
              className="inline-flex items-center gap-2 self-start rounded-lg border border-teal-300/40 bg-white/10 px-3.5 py-2 text-xs font-bold text-teal-100 transition hover:bg-white/20 sm:self-end"
            >
              <FileSpreadsheet className="h-4 w-4" /> Export Excel
            </Button>
          </div>
        </div>
      </section>

      <SummaryTiles expiring={expiring} tenants={tenants} />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-3">
          {/* Radar kontrak */}
          <ContractRadar expiring={expiring} onSelect={t => setSelectedId(t.id)} />

          {/* Filter + tabel */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-3 py-2.5">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Cari nama, bidang, kavling, PIC…"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:bg-white"
                />
              </div>
              {([['semua', 'Semua'], ['aktif', 'Aktif'], ['expiring', 'Segera habis'], ['berakhir', 'Berakhir']] as const).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setFilterStatus(v)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition',
                    filterStatus === v ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100',
                  )}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>Industri</th>
                    <th>Kavling</th>
                    <th>Luas</th>
                    <th>PIC</th>
                    <th>Masa kontrak</th>
                    <th>Sisa kontrak</th>
                    <th className="text-center">Kejadian</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(t => (
                    <TenantRow key={t.id} t={t} onSelect={x => setSelectedId(x.id)} selected={selected?.id === t.id} incidentCounts={incidentCounts} />
                  ))}
                  {!filtered.length && (
                    <tr><td colSpan={7} className="py-8 text-center text-xs text-slate-400">Tidak ada industri yang cocok dengan filter.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-2 border-t border-slate-100 px-3 py-2 text-[10px] text-slate-400">
              <Info className="h-3.5 w-3.5" />
              Data dummy — nama, sektor, produk & tanggal kontrak dari spreadsheet dosen; kavling, PIC & luas dummy. Sisa kontrak dihitung dari tanggal hari ini.
              {canEdit && (
                <button
                  type="button"
                  onClick={resetTenants}
                  className="ml-auto inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <RotateCcw className="h-3 w-3" /> Reset ke data awal
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-3">
          {selected ? (
            <TenantDetail
              t={selected}
              onClose={() => setSelectedId(null)}
              incidentCounts={incidentCounts}
              onEdit={openEdit}
              onDelete={t => setConfirmDelete(t)}
              canEdit={canEdit}
            />
          ) : (
            <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
              <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3"><Calendar className="h-4 w-4 text-slate-400" /><h2 className="text-sm font-semibold text-slate-900">Detail industri</h2></div>
              <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                <Building2 className="h-5 w-5 text-slate-300" />
                <p className="text-xs leading-relaxed text-slate-500">Pilih industri pada tabel atau radar kontrak untuk melihat profil, masa kontrak, dan riwayat kejadiannya.</p>
              </div>
            </article>
          )}
        </div>
      </div>

      {/* Modal tambah/edit industri */}
      <TenantFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initial={editTarget}
        canSubmit={canEdit}
        onSubmit={data => {
          if (editTarget) {
            updateTenant(editTarget.id, data);
            pushToast('Data industri diperbarui: ' + data.nama, 'success');
          } else {
            addTenant(data);
          }
        }}
      />

      {/* Konfirmasi hapus */}
      {confirmDelete && (
        <Modal isOpen onClose={() => setConfirmDelete(null)} title="Hapus industri?" size="sm">
          <p className="text-sm text-slate-700">
            Yakin menghapus <strong>{confirmDelete.nama}</strong> ({confirmDelete.kavling})? Tindakan ini tidak bisa dibatalkan.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmDelete(null)}>Batal</Button>
            <Button variant="danger" onClick={() => handleDelete(confirmDelete)}>Hapus</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

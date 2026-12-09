import { useMemo, useState } from 'react';
import { ArrowUpRight, Filter, ListFilter, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { Badge, Button, Select } from '../ui';
import { getFlowBadgeClass, getSeverityColor, formatPercent, getStatusColor, formatOptionalTime, detectionAt, repairAt } from '../../utils/helpers';
import { JENIS_FILTER, FLOW_OPTIONS, PIC_OPTIONS } from '../../constants';
import { ageOf, getSeverity } from '../../data/initialData';
import { ActionButtons } from './ActionButtons';

export function IncidentsTab() {
  const { items, time, activeTab, selectItem, setActiveTab } = useAppStore();
  const [filters, setFilters] = useState({ jenis: '', status: '', pic: '', usang: false });

  const filteredItems = useMemo(() => items.filter(item => {
    if (filters.jenis && item.kategori !== filters.jenis) return false;
    if (filters.status && item.flow !== filters.status) return false;
    if (filters.pic && item.pic !== filters.pic) return false;
    if (filters.usang && ageOf(item, time) <= 15) return false;
    return true;
  }), [items, time, filters]);

  const activeCount = items.filter(item => item.flow !== 'Selesai').length;
  const staleCount = items.filter(item => ageOf(item, time) > 15).length;
  const filterActive = Boolean(filters.jenis || filters.status || filters.pic || filters.usang);
  const resetFilters = () => setFilters({ jenis: '', status: '', pic: '', usang: false });

  if (activeTab !== 't-kendala') return null;

  return (
    <div className="mx-auto max-w-[1480px] space-y-5 pb-8">
      <section className="relative overflow-hidden rounded-2xl bg-[#102C35] px-6 py-6 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -right-14 -top-20 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/20 bg-teal-100/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-teal-100">
              <ShieldAlert className="h-3.5 w-3.5" /> Daftar kendala
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Kendala &amp; status utilitas</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">Kejadian simulasi dan kondisi aset dalam satu daftar. Pantau status alur, PIC, serta kesegaran data setiap baris.</p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Summary value={items.length} label="Total" />
            <Summary value={activeCount} label="Aktif" />
            <Summary value={staleCount} label="Usang" />
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-semibold text-slate-900">Filter daftar</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{filteredItems.length} baris tampil</span>
            <Button size="sm" variant="ghost" disabled={!filterActive} onClick={resetFilters}><RefreshCw className="mr-1.5 inline h-3.5 w-3.5" />Reset</Button>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 px-4 pb-4 pt-3 sm:grid-cols-2 lg:grid-cols-4 sm:px-5">
          <Field label="Jenis">
            <Select value={filters.jenis} onChange={event => setFilters(current => ({ ...current, jenis: event.target.value }))}>
              <option value="">Semua</option>
              {JENIS_FILTER.map(jenis => <option key={jenis} value={jenis}>{jenis}</option>)}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={filters.status} onChange={event => setFilters(current => ({ ...current, status: event.target.value }))}>
              <option value="">Semua</option>
              {FLOW_OPTIONS.map(status => <option key={status} value={status}>{status}</option>)}
            </Select>
          </Field>
          <Field label="Unit PIC">
            <Select value={filters.pic} onChange={event => setFilters(current => ({ ...current, pic: event.target.value }))}>
              <option value="">Semua</option>
              {PIC_OPTIONS.map(pic => <option key={pic} value={pic}>{pic}</option>)}
            </Select>
          </Field>
          <label className="flex items-end">
            <span className="inline-flex w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5">
              <input type="checkbox" checked={filters.usang} onChange={event => setFilters(current => ({ ...current, usang: event.target.checked }))} className="h-4 w-4 rounded border-slate-300 text-teal-700" />
              <span className="text-xs font-medium text-slate-700">Hanya data usang (&gt; 15 menit)</span>
            </span>
          </label>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <ListFilter className="h-4 w-4 text-teal-700" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Daftar kendala &amp; status utilitas real-time</h2>
            <p className="text-[11px] text-slate-500">Klik Detail untuk melihat lokasi pada peta.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Lokasi</th>
                <th>Jenis / kondisi</th>
                <th>Kendala</th>
                <th>Keparahan</th>
                <th>Keyakinan</th>
                <th>Status alur</th>
                <th>PIC</th>
                <th>Terdeteksi</th>
                <th>Ditugaskan</th>
                <th>Perbaikan</th>
                <th>Data diperbarui</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr><td colSpan={12} className="py-10 text-center text-sm text-slate-500">Tidak ada data untuk filter ini.</td></tr>
              ) : (
                filteredItems.map(item => {
                  const age = ageOf(item, time);
                  const kondisi = item.kind === 'aset'
                    ? <span style={{ color: getStatusColor(item.status), fontWeight: 600 }}>{item.status}</span>
                    : 'Simulasi';
                  const detection = detectionAt(item);
                  const assigned = item.assignedAt != null ? formatOptionalTime(item.assignedAt) : '-';
                  const repair = repairAt(item);

                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.lokCode || item.lok}</strong>
                        {item.kind === 'aset' && item.nama && <><br /><span className="text-xs text-slate-500">{item.nama}</span></>}
                        {item.kind === 'inc' && <><br /><span className="text-xs text-slate-500">{item.lok}</span></>}
                      </td>
                      <td>{item.jenis}<br />{kondisi}</td>
                      <td>{item.masalah}</td>
                      <td>
                        {item.masalah === '-' ? '-' : (
                          <span className="rounded-full px-2 py-1 text-xs font-semibold" style={{ background: `${getSeverityColor(getSeverity(item, time))}20`, color: getSeverityColor(getSeverity(item, time)) }}>
                            {getSeverity(item, time)}
                          </span>
                        )}
                      </td>
                      <td>{item.conf ? formatPercent(item.conf) : <span className="text-slate-400">data</span>}</td>
                      <td><Badge variant={getFlowBadgeClass(item.flow) as any}>{item.flow}</Badge></td>
                      <td>{item.pic}</td>
                      <td className="whitespace-nowrap tabular-nums">{detection != null ? formatOptionalTime(detection) : '-'}</td>
                      <td className="whitespace-nowrap tabular-nums">{assigned}</td>
                      <td className="whitespace-nowrap tabular-nums">
                        {repair ? <>{formatOptionalTime(repair.t)}<span className="block text-[10px] text-slate-500">{repair.label}</span></> : '-'}
                      </td>
                      <td className="whitespace-nowrap" style={{ color: age <= 15 ? '#2F9E44' : '#C92A2A', fontWeight: 600 }}>
                        {age} mnt lalu{age > 15 ? ' · usang' : ''}
                      </td>
                      <td>
                        <div className="flex flex-wrap items-center gap-1">
                          <ActionButtons item={item} />
                          <Button size="sm" variant="ghost" onClick={() => { selectItem(item.id); setActiveTab('t-peta'); }}>
                            <ArrowUpRight className="mr-1 inline h-3.5 w-3.5" />Detail
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <p className="border-t border-slate-100 px-4 py-3 text-xs leading-relaxed text-slate-500 sm:px-5">
          Alur: <b>Terdeteksi</b> → <b>Terverifikasi</b> (operator) → <b>Ditugaskan</b> (PIC) → <b>Dalam penanganan</b> → <b>Menunggu verifikasi</b> (PIC mengunggah foto bukti) → <b>Selesai</b> (Command Center menyetujui foto) atau kembali ke penanganan bila ditolak. Setiap perubahan tercatat dengan waktu.
        </p>
      </section>
    </div>
  );
}

function Summary({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-[72px] rounded-xl border border-white/10 bg-white/5 px-3 py-2">
      <p className="text-lg font-semibold tabular-nums text-white">{value}</p>
      <p className="text-[10px] text-slate-400">{label}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-semibold text-slate-600">{label}</label>
      {children}
    </div>
  );
}

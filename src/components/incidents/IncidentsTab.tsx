import { useMemo, useState } from 'react';
import { ArrowUpRight, Filter, ListFilter, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { Badge, Button, Select } from '../ui';
import { getFlowBadgeClass, formatPercent, getStatusColor, formatOptionalTime, detectionAt, repairAt } from '../../utils/helpers';
import { JENIS_FILTER, FLOW_OPTIONS } from '../../constants';
import { ageOf, getSeverity } from '../../data/initialData';
import { INDUSTRY_UTILITIES, IPAL_POINTS, SLA_MINUTES, UTILITY_STATUS_COLOR, isOverLimit, keyMetric, slaLabel, type UtilityStatus, type UtilityTask } from '../../data/utilities';
import { formatMeterNilai, meterReading } from '../../data/meterReadings';
import type { SIERItem } from '../../types';
import { ActionButtons } from './ActionButtons';
import { EmergencyContacts } from './EmergencyContacts';

// Jenis tampil untuk filter: aset pompa SIER09 kini dibaca sebagai Air.
const itemJenis = (item: SIERItem) => (item.kategori === 'Pompa' ? 'Air' : item.kategori);

// Baris utilitas dummy (Fase 3) — digabung ke tabel yang sama, bukan daftar baru.
interface UtilRow {
  rowKind: 'util';
  id: string;
  lokTitle: string;
  lokSub: string;
  jenis: string;
  status: UtilityStatus;
  kendala: string;
  sevLabel: string | null;
  pic: string;
}

const sevFromStatus = (s: UtilityStatus): string | null =>
  s === 'Normal' ? null : s === 'Waspada' ? 'LOW' : 'HIGH';

// Baris utilitas dengan status efektif Fase 4: tugas Selesai -> Normal (pulih).
function buildUtilityRows(tasks: UtilityTask[]): UtilRow[] {
  const pointDone = (pid: string) =>
    tasks.some(t => t.sourceKind === 'point' && t.sourceId === pid && t.status === 'Selesai');
  const industryDone = (iid: string, jenis: string) =>
    tasks.some(t => t.sourceKind === 'industry' && t.industryId === iid && t.type === jenis && t.status === 'Selesai');

  const industryRows = INDUSTRY_UTILITIES.flatMap(c => {
    const kav = c.industry.metrics[0]?.[1] ?? '';
    const mk = (jenis: 'Air' | 'Listrik', pt: (typeof c)['water'], distM: number): UtilRow => {
      // Industri bermeter CSV: nilai bar/V + ID meter dari meterReadings.
      const meter = meterReading(kav, jenis);
      if (meter) {
        const recovered = industryDone(c.industry.id, jenis);
        const status = recovered ? 'Normal' : meter.status;
        const label = jenis === 'Air' ? 'Tekanan' : 'Tegangan';
        return {
          rowKind: 'util',
          id: `${c.industry.id}-${jenis === 'Air' ? 'AIR' : 'LST'}`,
          lokTitle: c.industry.label,
          lokSub: `Industri · ${meter.industriCsvId}`,
          jenis,
          status,
          kendala: `${meter.id} · ${label} ${formatMeterNilai(meter)} · ${meter.menitSejakPembaruan} mnt lalu${recovered && meter.status !== 'Normal' ? ' · pulih' : ''}`,
          sevLabel: sevFromStatus(status),
          pic: 'Teknik',
        };
      }
      const recovered = industryDone(c.industry.id, jenis) || pointDone(pt.id);
      const status = recovered ? 'Normal' : pt.status;
      const base = `${pt.label} · ${keyMetric(pt)} · ${distM} m`;
      return {
        rowKind: 'util',
        id: `${c.industry.id}-${jenis === 'Air' ? 'AIR' : 'LST'}`,
        lokTitle: c.industry.label,
        lokSub: 'Industri',
        jenis,
        status,
        kendala: recovered && pt.status !== 'Normal' ? `${base} · pulih` : base,
        sevLabel: sevFromStatus(status),
        pic: 'Teknik',
      };
    };
    return [mk('Air', c.water, c.waterDistM), mk('Listrik', c.power, c.powerDistM)];
  });

  const ipalRows = IPAL_POINTS.map(p => {
    const recovered = pointDone(p.id);
    const status = recovered ? 'Normal' : p.status;
    const base = p.sampel
      ? `BOD ${p.sampel.bod} mg/L · COD ${p.sampel.cod} mg/L — ambang ${p.sampel.bodLimit}/${p.sampel.codLimit} mg/L`
      : keyMetric(p);
    return {
      rowKind: 'util' as const,
      id: p.id,
      lokTitle: p.label,
      lokSub: 'IPAL K-05',
      jenis: 'IPAL',
      status,
      kendala: recovered && p.status !== 'Normal' ? `${base} · pulih` : base,
      sevLabel: sevFromStatus(status),
      pic: p.pic,
    };
  });

  return [...industryRows, ...ipalRows];
}

type IssueRow = { rowKind: 'item'; item: SIERItem } | UtilRow;

export function IncidentsTab() {
  const { items, time, activeTab, selectItem, setActiveTab } = useAppStore();
  const utilityTasks = useAppStore(s => s.utilityTasks);
  const utilRowsAll = useMemo(() => buildUtilityRows(utilityTasks), [utilityTasks]);
  const [filters, setFilters] = useState({ jenis: '', status: '', pic: '', usang: false });

  const filteredRows = useMemo<IssueRow[]>(() => {
    const itemRows: IssueRow[] = items
      .filter(item => {
        if (filters.jenis && itemJenis(item) !== filters.jenis) return false;
        if (filters.status && item.flow !== filters.status) return false;
        if (filters.pic && item.pic !== filters.pic) return false;
        if (filters.usang && ageOf(item, time) <= 15) return false;
        return true;
      })
      .map(item => ({ rowKind: 'item' as const, item }));
    const utilRows: IssueRow[] = utilRowsAll.filter(r => {
      if (filters.jenis && r.jenis !== filters.jenis) return false;
      if (filters.pic && r.pic !== filters.pic) return false;
      if (filters.status || filters.usang) return false; // baris utilitas tak punya alur/umur sensor
      return true;
    });
    return [...itemRows, ...utilRows];
  }, [items, time, filters, utilRowsAll]);

  const showIpalPanel = (!filters.pic || filters.pic === 'Keamanan') && (!filters.jenis || filters.jenis === 'IPAL');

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
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">Insiden simulasi lama, kondisi aset, air &amp; listrik per industri, dan kualitas IPAL (BOD/COD) dalam satu daftar. Pantau status alur, PIC, serta kesegaran data setiap baris.</p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Summary value={items.length} label="Total" />
            <Summary value={activeCount} label="Aktif" />
            <Summary value={staleCount} label="Usang" />
          </div>
        </div>
      </section>

      {showIpalPanel && <IpalPanel />}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-semibold text-slate-900">Filter daftar</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{filteredRows.length} baris tampil</span>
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
              {['Teknik', 'Keamanan'].map(pic => <option key={pic} value={pic}>{pic}</option>)}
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
                <th>Sisa SLA</th>
                <th className="hidden 2xl:table-cell">Terdeteksi</th>
                <th className="hidden 2xl:table-cell">Ditugaskan</th>
                <th className="hidden 2xl:table-cell">Perbaikan</th>
                <th>Data diperbarui</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr><td colSpan={13} className="py-10 text-center text-sm text-slate-500">Tidak ada data untuk filter ini.</td></tr>
              ) : (
                filteredRows.map(row => {
                  if (row.rowKind === 'util') {
                    const slaTask = row.jenis === 'IPAL'
                      ? utilityTasks.find(t => t.sourceKind === 'point' && t.sourceId === row.id)
                      : utilityTasks.find(t => t.sourceKind === 'industry' && t.type === row.jenis && t.industryId === row.id.replace(/-(AIR|LST)$/, ''));
                    const slaRem = slaTask?.assignedAt != null ? SLA_MINUTES - (time - slaTask.assignedAt) : null;
                    return (
                      <tr key={row.id}>
                        <td>
                          <strong>{row.lokTitle}</strong>
                          <br /><span className="text-xs text-slate-500">{row.lokSub}</span>
                        </td>
                        <td>{row.jenis}<br /><span style={{ color: UTILITY_STATUS_COLOR[row.status], fontWeight: 600 }}>{row.status}</span></td>
                        <td>{row.kendala}</td>
                        <td>
                          {row.sevLabel ? (
                            <span className={`rounded-full px-2 py-1 text-xs font-semibold ${row.sevLabel === 'HIGH' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'}`}>{row.sevLabel}</span>
                          ) : '-'}
                        </td>
                        <td><span className="text-slate-400">data</span></td>
                        <td>
                          <span className="inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: UTILITY_STATUS_COLOR[row.status] }}>{row.status}</span>
                        </td>
                        <td>{row.pic}</td>
                        <td className="whitespace-nowrap tabular-nums" style={{ color: slaRem != null && slaRem <= 0 ? '#C92A2A' : slaRem != null && slaRem <= 30 ? '#B45309' : undefined, fontWeight: 600 }}>{slaTask ? slaLabel(slaTask.status, slaTask.assignedAt, time) : '—'}</td>
                        <td className="hidden 2xl:table-cell">-</td>
                        <td className="hidden 2xl:table-cell">-</td>
                        <td className="hidden 2xl:table-cell">-</td>
                        <td className="whitespace-nowrap text-slate-400">data dummy</td>
                        <td>
                          <Button size="sm" variant="ghost" onClick={() => setActiveTab('t-peta')}>
                            <ArrowUpRight className="mr-1 inline h-3.5 w-3.5" />Peta
                          </Button>
                        </td>
                      </tr>
                    );
                  }
                  const item = row.item;
                  const age = ageOf(item, time);
                  const kondisi = item.kind === 'aset'
                    ? <span style={{ color: getStatusColor(item.status), fontWeight: 600 }}>{item.status}</span>
                    : 'Simulasi';
                  const detection = detectionAt(item);
                  const sev = item.masalah === '-' ? '-' : getSeverity(item, time);
                  const assigned = item.assignedAt != null ? formatOptionalTime(item.assignedAt) : '-';
                  const repair = repairAt(item);
                  const slaRem = item.assignedAt != null ? SLA_MINUTES - (time - item.assignedAt) : null;

                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.lokCode || item.lok}</strong>
                        {item.kind === 'aset' && item.nama && <><br /><span className="text-xs text-slate-500">{item.nama}</span></>}
                        {item.kind === 'inc' && <><br /><span className="text-xs text-slate-500">{item.lok}</span></>}
                      </td>
                      <td>{itemJenis(item)}<br />{kondisi}</td>
                      <td>{item.masalah}{item.kind === 'inc' && <EmergencyContacts type={item.type} />}</td>
                      <td>
                        {item.masalah === '-' ? '-' : (
                          <span className={`rounded-full px-2 py-1 text-xs font-semibold ${sev === 'HIGH' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'}`}>
                            {sev}
                          </span>
                        )}
                      </td>
                      <td>{item.conf ? formatPercent(item.conf) : <span className="text-slate-400">data</span>}</td>
                      <td><Badge variant={getFlowBadgeClass(item.flow) as any}>{item.flow}</Badge></td>
                      <td>{item.pic}</td>
                      <td className="whitespace-nowrap tabular-nums" style={{ color: slaRem != null && slaRem <= 0 ? '#C92A2A' : slaRem != null && slaRem <= 30 ? '#B45309' : undefined, fontWeight: 600 }}>{slaLabel(item.flow, item.assignedAt, time)}</td>
                      <td className="hidden whitespace-nowrap tabular-nums 2xl:table-cell">{detection != null ? formatOptionalTime(detection) : '-'}</td>
                      <td className="hidden whitespace-nowrap tabular-nums 2xl:table-cell">{assigned}</td>
                      <td className="hidden whitespace-nowrap tabular-nums 2xl:table-cell">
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

// Panel kualitas IPAL (Fase 3): BOD/COD per titik vs ambang, PIC Keamanan.
function IpalPanel() {
  const utilityTasks = useAppStore(s => s.utilityTasks);
  const done = (pid: string) => utilityTasks.some(t => t.sourceKind === 'point' && t.sourceId === pid && t.status === 'Selesai');
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
      <div className="border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <h2 className="text-sm font-semibold text-slate-900">Kualitas IPAL — BOD &amp; COD</h2>
        <p className="text-[11px] text-slate-500">PIC Keamanan · ambang BOD 30 mg/L · COD 100 mg/L (data dummy)</p>
      </div>
      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:px-5">
        {IPAL_POINTS.map(p => {
          if (!p.sampel) return null;
          const over = isOverLimit(p) && !done(p.id);
          return (
            <article key={p.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-900">{p.label}</p>
                  <p className="text-[10px] text-slate-500">PIC {p.pic}</p>
                </div>
                <span
                  className="inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                  style={{ background: over ? UTILITY_STATUS_COLOR.Gangguan : UTILITY_STATUS_COLOR.Normal }}
                >
                  {over ? 'Melebihi ambang' : done(p.id) ? 'Pulih' : 'Normal'}
                </span>
              </div>
              <IpalBar label="BOD" value={p.sampel.bod} limit={p.sampel.bodLimit} />
              <IpalBar label="COD" value={p.sampel.cod} limit={p.sampel.codLimit} />
            </article>
          );
        })}
      </div>
    </section>
  );
}

function IpalBar({ label, value, limit }: { label: string; value: number; limit: number }) {
  const over = value > limit;
  const pct = Math.min(100, Math.round((value / limit) * 100));
  return (
    <div className="mt-2.5">
      <div className="flex items-baseline justify-between text-[11px]">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className="tabular-nums" style={{ color: over ? '#C92A2A' : '#495057', fontWeight: over ? 700 : 400 }}>
          {value} mg/L <span className="text-slate-400">(ambang {limit})</span>
        </span>
      </div>
      <div className="relative mt-1 h-2 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: over ? '#C92A2A' : '#2F9E44' }} />
      </div>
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

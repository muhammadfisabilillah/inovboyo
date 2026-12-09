import { useAppStore } from '../../store/appStore';
import { Card, CardHeader, Select, Badge, Button } from '../ui';
import { getFlowBadgeClass, getSeverityColor, formatPercent, getStatusColor, formatOptionalTime, detectionAt, repairAt } from '../../utils/helpers';
import { JENIS_FILTER, FLOW_OPTIONS, PIC_OPTIONS } from '../../constants';
import { ageOf, getSeverity } from '../../data/initialData';
import { ActionButtons } from './ActionButtons';
import { useMemo, useState } from 'react';

export function IncidentsTab() {
  const { items, time, activeTab, selectItem, setActiveTab } = useAppStore();
  const [filters, setFilters] = useState({ jenis: '', status: '', pic: '', usang: false });

  const filteredItems = useMemo(() => {
    let result = items.filter(it => {
      if (filters.jenis && it.kategori !== filters.jenis) return false;
      if (filters.status && it.flow !== filters.status) return false;
      if (filters.pic && it.pic !== filters.pic) return false;
      if (filters.usang && ageOf(it, time) <= 15) return false;
      return true;
    });
    return result;
  }, [items, time, filters]);

  if (activeTab !== 't-kendala') return null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Daftar kendala &amp; status utilitas real-time" />
        
        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <div>
            <label className="block text-xs font-semibold text-sier-dark mb-1">Jenis</label>
            <Select
              value={filters.jenis}
              onChange={e => setFilters(f => ({ ...f, jenis: e.target.value }))}
            >
              <option value="">Semua</option>
              {JENIS_FILTER.map(j => <option key={j} value={j}>{j}</option>)}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-sier-dark mb-1">Status</label>
            <Select
              value={filters.status}
              onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
            >
              <option value="">Semua</option>
              {FLOW_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-sier-dark mb-1">Unit PIC</label>
            <Select
              value={filters.pic}
              onChange={e => setFilters(f => ({ ...f, pic: e.target.value }))}
            >
              <option value="">Semua</option>
              {PIC_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </Select>
          </div>
          <div className="flex items-end">
            <label className="inline-flex items-center gap-2 cursor-pointer w-full">
              <input
                type="checkbox"
                checked={filters.usang}
                onChange={e => setFilters(f => ({ ...f, usang: e.target.checked }))}
                className="w-4 h-4 text-sier-teal border-sier-border rounded"
              />
              <span className="text-sm font-medium text-sier-dark">Hanya data usang (&gt; 15 menit)</span>
            </label>
          </div>
        </div>

        {/* Table */}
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
                <tr><td colSpan={12} className="text-center py-8 text-sier-gray">Tidak ada data untuk filter ini.</td></tr>
              ) : (
                filteredItems.map(it => {
                  const age = ageOf(it, time);
                  const kond = it.kind === 'aset' 
                    ? <span style={{ color: getStatusColor(it.status), fontWeight: 600 }}>{it.status}</span>
                    : 'Simulasi';
                  const det = detectionAt(it);
                  const asg = it.assignedAt != null ? formatOptionalTime(it.assignedAt) : '-';
                  const rep = repairAt(it);
                  
                  return (
                    <tr key={it.id}>
                      <td>
                        <strong>{it.lokCode || it.lok}</strong>
                        {it.kind === 'aset' && it.nama && <> <br /><span className="text-sier-gray text-xs">{it.nama}</span> </>}
                        {it.kind === 'inc' && <> <br /><span className="text-sier-gray text-xs">{it.lok}</span> </>}
                      </td>
                      <td>{it.jenis}<br />{kond}</td>
                      <td>{it.masalah}</td>
                      <td>
                        {it.masalah === '-' ? '-' : (
                          <span className="px-2 py-1 rounded-full text-xs font-semibold" style={{ background: `${getSeverityColor(getSeverity(it, time))}20`, color: getSeverityColor(getSeverity(it, time)) }}>
                            {getSeverity(it, time)}
                          </span>
                        )}
                      </td>
                      <td>{it.conf ? formatPercent(it.conf) : <span className="text-sier-gray">data</span>}</td>
                      <td><Badge variant={getFlowBadgeClass(it.flow) as any}>{it.flow}</Badge></td>
                      <td>{it.pic}</td>
                      <td className="whitespace-nowrap tabular-nums">{det != null ? formatOptionalTime(det) : '-'}</td>
                      <td className="whitespace-nowrap tabular-nums">{asg}</td>
                      <td className="whitespace-nowrap tabular-nums">
                        {rep ? (
                          <>
                            {formatOptionalTime(rep.t)}
                            <span className="block text-[10px] text-sier-gray">{rep.label}</span>
                          </>
                        ) : '-'}
                      </td>
                      <td style={{ color: age <= 15 ? '#2F9E44' : '#C92A2A', fontWeight: 600 }}>
                        {age} mnt lalu{age > 15 ? ' · usang' : ''}
                      </td>
                      <td>
                        <div className="flex items-center gap-1 flex-wrap">
                          <ActionButtons item={it} />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              selectItem(it.id);
                              setActiveTab('t-peta');
                            }}
                          >
                            Detail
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

        <p className="mt-3 text-xs text-sier-gray">
          Alur: <b>Terdeteksi</b> → <b>Terverifikasi</b> (operator) → <b>Ditugaskan</b> (PIC) → <b>Dalam penanganan</b> → <b>Menunggu verifikasi</b> (PIC mengunggah foto bukti) → <b>Selesai</b> (Command Center menyetujui foto) atau kembali ke penanganan bila ditolak. Setiap perubahan tercatat dengan waktu.
        </p>
      </Card>
    </div>
  );
}
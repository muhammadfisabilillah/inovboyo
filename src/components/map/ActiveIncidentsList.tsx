import { useState } from 'react';
import { Clock3, MapPin, ShieldAlert, TriangleAlert } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { SeverityBadge } from '../ui';
import { cn, formatTimeDisplay, formatPercent } from '../../utils/helpers';
import { SCENARIOS } from '../../constants';
import { ageOf, getSeverity } from '../../data/initialData';
import type { AssetItem, IncidentItem, SIERItem } from '../../types';

// Satu baris daftar. Dikelompokkan per jenis supaya kejadian, aset bermasalah,
// dan data usang tidak tercampur dalam satu daftar panjang.
interface Row {
  item: SIERItem;
  group: 'incident' | 'asset' | 'stale';
  icon: [string, string];
  title: string;
  meta: string;
  severity?: string;
}

const ASSET_ICONS: Record<string, [string, string]> = {
  Pompa: ['💧', '#E7F5FF'],
  PJU: ['💡', '#FFF9DB'],
  IPAL: ['🧪', '#E6FCF5'],
  Saluran: ['〰️', '#E7F5FF'],
  CCTV: ['📷', '#F1F3F5'],
  Kavling: ['🏭', '#F1F3F5'],
};

function buildRows(items: SIERItem[], time: number): Row[] {
  const incidents = items.filter((item): item is IncidentItem => item.kind === 'inc' && item.flow !== 'Selesai');
  const assets = items.filter((item): item is AssetItem => item.kind === 'aset' && item.flow !== 'Normal' && item.flow !== 'Selesai');
  const stale = items.filter((item): item is AssetItem => item.kind === 'aset' && (item.flow === 'Normal' || item.flow === 'Selesai') && ageOf(item, time) > 15);

  return [
    ...incidents.map((item): Row => {
      const cfg = SCENARIOS[item.type];
      return {
        item,
        group: 'incident',
        icon: [cfg?.ic || '⚠', cfg?.icBg || '#FFF5F5'],
        title: `${cfg?.judul || item.type} · ${cfg?.lokCode || item.lok}`,
        meta: `${item.flow} · keyakinan ${formatPercent(item.conf || 0)} · ${formatTimeDisplay(item.start || 0)}`,
        severity: getSeverity(item, time),
      };
    }),
    ...assets.map((item): Row => ({
      item,
      group: 'asset',
      icon: ASSET_ICONS[item.jenis] || ['⚠', '#FFF5F5'],
      title: `${item.masalah} · ${item.lokCode || item.lok}`,
      meta: `${item.status} · PIC ${item.pic} · ${ageOf(item, time)} mnt lalu`,
      severity: getSeverity(item, time),
    })),
    ...stale.map((item): Row => ({
      item,
      group: 'stale',
      icon: ['⏱', '#F1F3F5'],
      title: `${item.lok} · ${item.jenis}`,
      meta: `Belum diperbarui ${ageOf(item, time)} menit (> 15)`,
    })),
  ];
}

export function ActiveIncidentsList({ onSelectIncident }: { onSelectIncident?: (id: string) => void }) {
  const { items, selectedId, selectItem, time, setRouteTo } = useAppStore();
  // Data usang default dilipat: bukan kendala aktif, hanya pengingat.
  const [showStale, setShowStale] = useState(false);

  // Memilih kejadian langsung mengarahkan rute ke lokasinya dan memberi tahu pemanggil.
  const selectIncident = (id: string) => {
    selectItem(id);
    const incident = items.find(item => item.id === id);
    const dest = incident && incident.kind === 'inc' ? SCENARIOS[incident.type]?.dest : undefined;
    if (dest) setRouteTo(dest);
    onSelectIncident?.(id);
  };

  const rows = buildRows(items, time);
  const active = rows.filter(row => row.group !== 'stale');
  const stale = rows.filter(row => row.group === 'stale');
  const groups: { key: Row['group']; label: string; rows: Row[] }[] = [
    { key: 'incident', label: 'Kejadian', rows: active.filter(row => row.group === 'incident') },
    { key: 'asset', label: 'Aset bermasalah', rows: active.filter(row => row.group === 'asset') },
  ];

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-rose-600" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Insiden &amp; aset SIER09 lama</h2>
            <p className="text-[11px] text-slate-500">Data arsip simulasi lama — Reset demo mengembalikan seed ini</p>
          </div>
        </div>
        <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold tabular-nums text-rose-700">{active.length}</span>
      </div>

      {active.length === 0 ? (
        <p className="px-4 py-8 text-center text-xs text-slate-500">Tidak ada kendala aktif.</p>
      ) : (
        <div className="max-h-[340px] space-y-3 overflow-y-auto p-3">
          {groups.map(group => group.rows.length > 0 && (
            <div key={group.key}>
              <div className="mb-1.5 flex items-center gap-2 px-1">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">{group.label}</span>
                <span className="h-px flex-1 bg-slate-100" />
                <span className="text-[10px] tabular-nums text-slate-400">{group.rows.length}</span>
              </div>
              <div className="space-y-1.5">
                {group.rows.map(row => (
                  <ItemRow key={row.item.id} row={row} selected={selectedId === row.item.id} onSelect={row.group === 'incident' ? selectIncident : selectItem} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {stale.length > 0 && (
        <div className="border-t border-slate-100 px-3 py-2.5">
          <button
            type="button"
            onClick={() => setShowStale(!showStale)}
            className="flex w-full items-center justify-between rounded-lg px-1 text-[11px] font-medium text-slate-500 transition hover:text-slate-800"
            aria-expanded={showStale}
          >
            <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3 w-3" /> Data usang (&gt; 15 menit) · {stale.length}</span>
            <span>{showStale ? 'Sembunyikan' : 'Tampilkan'}</span>
          </button>
          {showStale && (
            <div className="mt-1.5 space-y-1.5">
              {stale.map(row => <ItemRow key={row.item.id} row={row} selected={selectedId === row.item.id} onSelect={selectItem} />)}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function ItemRow({ row, selected, onSelect }: { row: Row; selected: boolean; onSelect: (id: string) => void }) {
  return (
    <button
      onClick={() => onSelect(row.item.id)}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition',
        selected ? 'border-teal-300 bg-teal-50/70' : 'border-transparent hover:border-slate-200 hover:bg-slate-50',
      )}
      aria-current={selected || undefined}
    >
      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-sm" style={{ background: row.icon[1] }} aria-hidden="true">
        {row.icon[0]}
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block truncate text-xs font-semibold text-slate-800">{row.title}</strong>
        <span className="block truncate text-[11px] text-slate-500">{row.meta}</span>
      </span>
      {row.severity ? <SeverityBadge level={row.severity} size="sm" /> : row.group === 'stale' ? <TriangleAlert className="h-3.5 w-3.5 flex-shrink-0 text-slate-300" /> : <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-slate-300" />}
    </button>
  );
}

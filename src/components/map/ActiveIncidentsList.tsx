import { useState } from 'react';
import { useAppStore } from '../../store/appStore';
import { Card, CardHeader, SeverityBadge } from '../ui';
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
  const incidents = items.filter((x): x is IncidentItem => x.kind === 'inc' && x.flow !== 'Selesai');
  const assets = items.filter((x): x is AssetItem => x.kind === 'aset' && x.flow !== 'Normal' && x.flow !== 'Selesai');
  const stale = items.filter((x): x is AssetItem => x.kind === 'aset' && (x.flow === 'Normal' || x.flow === 'Selesai') && ageOf(x, time) > 15);

  return [
    ...incidents.map((it): Row => {
      const cfg = SCENARIOS[it.type];
      return {
        item: it,
        group: 'incident',
        icon: [cfg?.ic || '⚠', cfg?.icBg || '#FFF5F5'],
        title: `${cfg?.judul || it.type} · ${cfg?.lokCode || it.lok}`,
        meta: `${it.flow} · keyakinan ${formatPercent(it.conf || 0)} · ${formatTimeDisplay(it.start || 0)}`,
        severity: getSeverity(it, time),
      };
    }),
    ...assets.map((it): Row => ({
      item: it,
      group: 'asset',
      icon: ASSET_ICONS[it.jenis] || ['⚠', '#FFF5F5'],
      title: `${it.masalah} · ${it.lokCode || it.lok}`,
      meta: `${it.status} · PIC ${it.pic} · ${ageOf(it, time)} mnt lalu`,
      severity: getSeverity(it, time),
    })),
    ...stale.map((it): Row => ({
      item: it,
      group: 'stale',
      icon: ['⏱', '#F1F3F5'],
      title: `${it.lok} · ${it.jenis}`,
      meta: `Belum diperbarui ${ageOf(it, time)} menit (> 15)`,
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
    const inc = items.find(x => x.id === id);
    const dest = inc && inc.kind === 'inc' ? SCENARIOS[inc.type]?.dest : undefined;
    if (dest) setRouteTo(dest);
    onSelectIncident?.(id);
  };

  const rows = buildRows(items, time);
  const active = rows.filter(r => r.group !== 'stale');
  const stale = rows.filter(r => r.group === 'stale');
  const groups: { key: Row['group']; label: string; rows: Row[] }[] = [
    { key: 'incident', label: 'Kejadian', rows: active.filter(r => r.group === 'incident') },
    { key: 'asset', label: 'Aset bermasalah', rows: active.filter(r => r.group === 'asset') },
  ];

  if (active.length === 0 && stale.length === 0) {
    return (
      <Card>
        <CardHeader title="Kendala aktif" subtitle="0" />
        <div className="py-6 text-center text-sier-gray">Tidak ada kendala aktif.</div>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader title="Kendala aktif" subtitle={String(active.length)} />

      {active.length === 0 ? (
        <p className="py-4 text-center text-sier-gray">Tidak ada kejadian atau aset bermasalah.</p>
      ) : (
        <div className="max-h-[340px] space-y-3 overflow-y-auto pr-1">
          {groups.map(g => g.rows.length > 0 && (
            <div key={g.key}>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-sier-gray">{g.label}</span>
                <span className="h-px flex-1 bg-sier-border" />
                <span className="text-[10px] tabular-nums text-sier-gray">{g.rows.length}</span>
              </div>
              <div className="space-y-1.5">
                {g.rows.map(row => (
                  <ItemRow
                    key={row.item.id}
                    row={row}
                    selected={selectedId === row.item.id}
                    onSelect={row.group === 'incident' ? selectIncident : selectItem}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {stale.length > 0 && (
        <div className="mt-3 border-t border-sier-border pt-2">
          <button
            type="button"
            onClick={() => setShowStale(!showStale)}
            className="flex w-full items-center justify-between text-[11px] font-medium text-sier-gray hover:text-sier-dark"
            aria-expanded={showStale}
          >
            <span>Data usang (&gt; 15 menit) · {stale.length}</span>
            <span>{showStale ? 'Sembunyikan' : 'Tampilkan'}</span>
          </button>
          {showStale && (
            <div className="mt-1.5 space-y-1.5">
              {stale.map(row => (
                <ItemRow key={row.item.id} row={row} selected={selectedId === row.item.id} onSelect={selectItem} />
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function ItemRow({ row, selected, onSelect }: { row: Row; selected: boolean; onSelect: (id: string) => void }) {
  return (
    <button
      onClick={() => onSelect(row.item.id)}
      className={cn('k-item w-full', selected && 'selected')}
      aria-current={selected || undefined}
    >
      <div className="k-item-icon" style={{ background: row.icon[1] }}>{row.icon[0]}</div>
      <div className="k-item-text">
        <strong>{row.title}</strong>
        <span className="block text-[11px] text-sier-gray">{row.meta}</span>
      </div>
      {row.severity ? <SeverityBadge level={row.severity} size="sm" /> : <span className="w-1" />}
    </button>
  );
}

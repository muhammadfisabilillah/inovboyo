import { useAppStore } from '../../store/appStore';
import { Card, CardHeader, Badge, Button } from '../ui';
import { cn, formatTimeDisplay, getFlowBadgeClass, getSeverityColor, formatPercent } from '../../utils/helpers';
import { SCENARIOS } from '../../constants';
import { ageOf, getSeverity, getIncidentModel } from '../../data/initialData';
import type { AssetItem, IncidentItem, SIERItem } from '../../types';

interface DisplayItem {
  id: string;
  lok: string;
  lokCode?: string;
  jenis: string;
  kategori: string;
  pic: string;
  flow: string;
  masalah: string;
  log: [number, string][];
  updAt: number;
  kind: 'aset' | 'inc';
  displayType: 'incident' | 'asset' | 'stale';
  type?: string;
  start?: number;
  conf?: number;
  status?: string;
  nama?: string;
  src?: string;
  samples?: [number, number][];
  ins?: boolean;
  age0?: number;
  sev?: string;
  off?: number;
}

export function ActiveIncidentsList() {
  const { items, selectedId, selectItem, time } = useAppStore();
  
  const incidents = items.filter((x): x is IncidentItem => x.kind === 'inc' && x.flow !== 'Selesai');
  const assets = items.filter((x): x is AssetItem => x.kind === 'aset' && x.flow !== 'Normal' && x.flow !== 'Selesai');
  const staleAssets = items.filter((x): x is AssetItem => x.kind === 'aset' && (x.flow === 'Normal' || x.flow === 'Selesai') && ageOf(x, time) > 15);

  const allItems: DisplayItem[] = [
    ...incidents.map(it => ({ ...it, displayType: 'incident' as const })),
    ...assets.map(it => ({ ...it, displayType: 'asset' as const })),
    ...staleAssets.map(it => ({ ...it, displayType: 'stale' as const })),
  ];

  if (allItems.length === 0) {
    return (
      <Card>
        <CardHeader title="Kendala aktif" subtitle="(0)" />
        <div className="text-center py-8 text-sier-gray">Tidak ada kendala aktif.</div>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader title="Kendala aktif" subtitle={`(${allItems.length})`} />
      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {allItems.map(item => {
          const isSelected = selectedId === item.id;
          
          if (item.displayType === 'stale') {
            return (
              <button
                key={item.id}
                onClick={() => selectItem(item.id)}
                className={cn('k-item w-full', isSelected && 'selected')}
              >
                <div className="k-item-icon" style={{ background: '#FFF5F5' }}>⏱</div>
                <div className="k-item-text">
                  <strong>Data usang · {item.lok} {item.jenis}</strong>
                  <span>Belum diperbarui {ageOf(item as AssetItem, time)} menit (&gt; 15)</span>
                </div>
              </button>
            );
          }

          const config = item.displayType === 'incident' ? SCENARIOS[item.type as keyof typeof SCENARIOS] : null;
          const icon = config ? [config.ic, config.icBg] : (item.jenis && { Pompa: ['💧', '#E7F5FF'], PJU: ['💡', '#FFF9DB'], IPAL: ['🧪', '#E6FCF5'], Saluran: ['〰️', '#E7F5FF'], CCTV: ['📷', '#F1F3F5'], Kavling: ['🏭', '#F1F3F5'] }[item.jenis] || ['⚠', '#FFF5F5']);
          let severity: string;
          if (item.displayType === 'incident') {
            severity = getSeverity(item as IncidentItem, time);
          } else {
            severity = getSeverity(item as AssetItem, time);
          }
          
          return (
            <button
              key={item.id}
              onClick={() => selectItem(item.id)}
              className={cn('k-item w-full', isSelected && 'selected')}
            >
              <div className="k-item-icon" style={{ background: icon[1] }}>{icon[0]}</div>
              <div className="k-item-text">
                <strong>{item.masalah} · {item.lokCode || item.lok}</strong>
                <span>
                  {item.flow} · {item.displayType === 'incident' ? `keparahan ${severity} · keyakinan ${formatPercent(item.conf || 0)}` : `SIER09 · PIC ${item.pic}`} · {formatTimeDisplay(item.displayType === 'incident' ? (item as IncidentItem).start || 0 : 0)}
                </span>
              </div>
              <Badge variant={severity.toLowerCase() as any} size="sm">{severity}</Badge>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
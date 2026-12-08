import { useState } from 'react';
import { Layers, Eye, EyeOff, Route, MapPin } from 'lucide-react';
import { Card, CardHeader, Button, Badge, SeverityBadge } from '../ui';
import { useAppStore } from '../../store/appStore';
import { SCENARIOS, LAYERS } from '../../constants';
import { getEdgeStates, ageOf, getIncidentModel } from '../../data/initialData';
import { SvgMap } from './SvgMap';
import { RoutePanel } from './RoutePanel';
import { ActiveIncidentsList } from './ActiveIncidentsList';
import { AssetDetailPanel } from './AssetDetailPanel';
import { VerificationQueueCard } from '../incidents/VerificationQueueCard';
import { cn, getFlowBadgeClass } from '../../utils/helpers';
import type { SIERItem } from '../../types';

type LayerState = Record<string, boolean>;

export function MapTab() {
  const { activeTab, items, time, selectedId, selectItem, routeFrom, routeTo, addIncident, autoSensor, toggleAutoSensor } = useAppStore();
  const [layers, setLayers] = useState<LayerState>(() =>
    Object.fromEntries(LAYERS.map(l => [l.id, l.defaultOn]))
  );
  // Peta default bersih: status aset (kartu) & rute disembunyikan, ditampilkan saat dipilih
  // dari toolbar atau saat aset/kejadian diklik. Membuat peta tidak penuh teks.
  const [showAssetCards, setShowAssetCards] = useState(false);
  const [showRoute, setShowRoute] = useState(false);
  // Saat sebuah kejadian dipilih, panel detail khusus kejadian tampil di atas status aset.
  const [focusInc, setFocusInc] = useState<string | null>(null);

  if (activeTab !== 't-peta') return null;

  const effectiveLayers: LayerState = {
    ...layers,
    'Kartu status SIER09': layers['Kartu status SIER09'] !== false && showAssetCards,
    'lyr-route': layers['lyr-route'] !== false && (showRoute || !!selectedId),
  };

  const onMapClick = (id: string | null) => {
    selectItem(id);
    const hit = id ? items.find(x => x.id === id) : undefined;
    setFocusInc(hit && hit.kind === 'inc' ? hit.id : null);
    if (id) {
      setShowAssetCards(true);
      setShowRoute(true);
    }
  };

  const focusItem = focusInc ? items.find(x => x.id === focusInc) : undefined;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-4 items-start">
      {/* ===== Peta ===== */}
      <div className="space-y-3 min-w-0">
        <MapToolbar
          layers={layers}
          setLayers={setLayers}
          showAssetCards={showAssetCards}
          setShowAssetCards={setShowAssetCards}
          showRoute={showRoute}
          setShowRoute={setShowRoute}
        />
        <div className="map-wrap rounded-xl border border-sier-border overflow-hidden shadow-[0_10px_30px_-22px_rgba(11,47,54,0.5)]">
          <SvgMap
            items={items}
            time={time}
            selectedId={selectedId}
            selectItem={onMapClick}
            layers={effectiveLayers}
            routeFrom={routeFrom}
            routeTo={routeTo}
          />
        </div>
        <MapLegend />
      </div>

      {/* ===== Sidebar ===== */}
      <div className="map-side-panel space-y-3 min-w-0">
        {focusItem ? (
          <SelectedIncidentCard
            item={focusItem}
            time={time}
            onClose={() => { setFocusInc(null); selectItem(null); }}
          />
        ) : (
          <SummaryCard items={items} time={time} />
        )}
        <ScenarioTriggerPanel addIncident={addIncident} autoSensor={autoSensor} toggleAutoSensor={toggleAutoSensor} />
        <VerificationQueueCard />
        <ActiveIncidentsList onSelectIncident={id => { setFocusInc(id); }} />
        <AssetDetailPanel />
        <RoutePanel />
      </div>
    </div>
  );
}

// ===== Kejadian terpilih (panel ringkas di atas) =====
function SelectedIncidentCard({ item, time, onClose }: { item: SIERItem; time: number; onClose: () => void }) {
  const cfg = item.kind === 'inc' ? SCENARIOS[item.type] : null;
  const model = item.kind === 'inc' ? getIncidentModel(item, time) : null;
  if (!cfg || !model) return null;

  return (
    <Card className="border-sier-teal/40 ring-1 ring-sier-teal/15">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-sier-gray">Kejadian terpilih</p>
          <h3 className="truncate text-sm font-bold text-sier-dark">{cfg.ic} {cfg.judul}</h3>
          <p className="text-[11px] text-sier-gray">{cfg.lok}</p>
        </div>
        <button onClick={onClose} className="text-[11px] font-medium text-sier-gray hover:text-sier-dark" aria-label="Tutup kejadian terpilih">
          Tutup
        </button>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-sier-card px-2 py-2">
          <dt className="text-[10px] text-sier-gray">Keparahan</dt>
          <dd className="mt-0.5"><SeverityBadge level={model.lv} size="sm" /></dd>
        </div>
        <div className="rounded-lg bg-sier-card px-2 py-2">
          <dt className="text-[10px] text-sier-gray">Keyakinan</dt>
          <dd className="mt-0.5 text-sm font-bold text-sier-dark">{Math.round((item.kind === 'inc' ? (item.conf || 0) : 0) * 100)}%</dd>
        </div>
        <div className="rounded-lg bg-sier-card px-2 py-2">
          <dt className="text-[10px] text-sier-gray">Data</dt>
          <dd className="mt-0.5 text-sm font-bold text-sier-dark">{ageOf(item, time)} mnt</dd>
        </div>
      </dl>
      <div className="mt-2 flex items-center justify-between gap-2">
        <Badge variant={getFlowBadgeClass(item.flow) as never} size="sm">{item.flow}</Badge>
        <span className="inline-flex items-center gap-1 text-[11px] text-sier-gray">
          <MapPin className="w-3 h-3" /> rute diarahkan ke {cfg.dest}
        </span>
      </div>
    </Card>
  );
}

// ===== Ringkasan =====
function SummaryCard({ items, time }: { items: ReturnType<typeof useAppStore.getState>['items']; time: number }) {
  const assets = items.filter(x => x.kind === 'aset');
  const incidents = items.filter(x => x.kind === 'inc' && x.flow !== 'Selesai');
  const edgeStates = getEdgeStates(items, time);

  const badAssets = assets.filter(x => x.flow !== 'Normal' && x.flow !== 'Selesai').length;
  const statusCounts = {
    Waspada: assets.filter(x => x.status === 'Waspada').length,
    Gangguan: assets.filter(x => x.status === 'Gangguan').length,
    Padam: assets.filter(x => x.status === 'Padam').length,
  };
  const staleCount = assets.filter(a => ageOf(a, time) > 15).length;
  const closedRoads = Object.values(edgeStates).filter(s => s === 'tutup').length;

  const rows = [
    { label: 'Aset dengan insiden aktif', value: `${badAssets} / ${assets.length}` },
    { label: 'Waspada / Gangguan / Padam', value: `${statusCounts.Waspada} / ${statusCounts.Gangguan} / ${statusCounts.Padam}` },
    { label: 'Data usang (> 15 menit)', value: `${staleCount} / ${assets.length}` },
    { label: 'Kejadian simulasi aktif', value: String(incidents.length) },
    { label: 'Ruas ditutup', value: String(closedRoads) },
  ];

  return (
    <Card>
      <CardHeader title="Ringkasan kawasan" />
      <dl className="space-y-1.5">
        {rows.map(r => (
          <div key={r.label} className="flex items-baseline justify-between gap-3">
            <dt className="text-xs text-sier-gray">{r.label}</dt>
            <dd className="text-sm font-bold text-sier-dark tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

// ===== Toolbar peta + lapisan =====
function MapToolbar({
  layers, setLayers, showAssetCards, setShowAssetCards, showRoute, setShowRoute,
}: {
  layers: LayerState;
  setLayers: (v: LayerState) => void;
  showAssetCards: boolean;
  setShowAssetCards: (v: boolean) => void;
  showRoute: boolean;
  setShowRoute: (v: boolean) => void;
}) {
  const [open, setOpen] = useState(false);

  // Tombol status aset & rute memakai state sendiri; sisanya dari LAYERS.
  const toggleDefs = [
    { id: 'Bangunan', label: 'Gudang' },
    { id: 'Pompa', label: 'Pompa' },
    { id: 'IPAL K-05', label: 'IPAL' },
    { id: 'PJU', label: 'PJU' },
    { id: 'CCTV', label: 'CCTV' },
    { id: 'lyr-traffic', label: 'Status jalan' },
    { id: 'lyr-inc', label: 'Kejadian' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-sier-border bg-white p-2">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
          open
            ? 'border-sier-teal bg-sier-teal text-white'
            : 'border-sier-border bg-[#E9ECEF] text-sier-dark hover:bg-[#DEE2E6]'
        )}
        aria-expanded={open}
      >
        <Layers className="w-3.5 h-3.5" /> Lapisan peta
      </button>

      <span className="mx-1 h-5 w-px bg-sier-border" aria-hidden />

      <ToggleChip
        active={showAssetCards}
        onClick={() => setShowAssetCards(!showAssetCards)}
        icon={showAssetCards ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
        label="Status aset"
      />
      <ToggleChip
        active={showRoute}
        onClick={() => setShowRoute(!showRoute)}
        icon={<Route className="w-3.5 h-3.5" />}
        label="Rute"
      />

      <span className="ml-auto hidden text-[11px] text-sier-gray sm:block">
        Klik ikon kejadian atau aset untuk detail
      </span>

      {open && (
        <div className="mt-1 flex w-full flex-wrap gap-1.5 border-t border-sier-border pt-2">
          {toggleDefs.map(l => (
            <label
              key={l.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-sier-border px-2 py-0.5 text-[11px] text-sier-dark cursor-pointer hover:bg-[#F1F3F5] transition-colors"
            >
              <input
                type="checkbox"
                checked={layers[l.id] !== false}
                onChange={e => setLayers({ ...layers, [l.id]: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-sier-gray text-sier-teal"
              />
              {l.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function ToggleChip({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
        active
          ? 'border-sier-teal/40 bg-[#E6FCF5] text-sier-teal'
          : 'border-sier-border bg-white text-[#495057] hover:border-sier-gray/60 hover:bg-[#F1F3F5] hover:text-sier-dark'
      )}
    >
      {icon}
      {label}
    </button>
  );
}

// ===== Legenda peta (HTML, pengganti legenda di dalam SVG) =====
const LEGEND = [
  { label: 'Lancar', swatch: <span className="h-[5px] w-5 rounded-full" style={{ background: '#2F9E44' }} /> },
  { label: 'Padat / waspada', swatch: <span className="h-[5px] w-5 rounded-full" style={{ background: '#FAB005' }} /> },
  { label: 'Macet', swatch: <span className="h-[5px] w-5 rounded-full" style={{ background: '#E8590C' }} /> },
  { label: 'Ditutup', swatch: <span className="h-[5px] w-5 rounded-full" style={{ background: '#E03131' }} /> },
  { label: 'Rute', swatch: <span className="h-[5px] w-5 rounded-full" style={{ background: '#20C997' }} /> },
  { label: 'Aset', swatch: <span className="h-3 w-3 rounded-[3px] border-2 border-sier-green bg-white" /> },
  { label: 'Kejadian', swatch: <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-sier-orange bg-white text-[7px]">!</span> },
  { label: 'PJU padam', swatch: <span className="h-3 w-3 rounded-full border border-[#C92A2A] bg-[#C92A2A]" /> },
  { label: 'PJU menyala', swatch: <span className="h-3 w-3 rounded-full border border-[#B89100] bg-[#FFE066]" /> },
];

function MapLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-sier-border bg-white px-3 py-2">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-sier-gray">Legenda</span>
      {LEGEND.map(l => (
        <span key={l.label} className="inline-flex items-center gap-1.5 text-[11px] text-sier-dark">
          {l.swatch}
          {l.label}
        </span>
      ))}
    </div>
  );
}

// ===== Picu kejadian =====
function ScenarioTriggerPanel({ addIncident, autoSensor, toggleAutoSensor }: {
  addIncident: (type: keyof typeof SCENARIOS) => void;
  autoSensor: boolean;
  toggleAutoSensor: (enabled: boolean) => void;
}) {
  const scenarios = [
    { id: 'banjir', ic: '🌊', label: 'Banjir Jl. 1', where: 'K-11', color: 'bg-blue-50 text-blue-800 border-blue-200' },
    { id: 'kecelakaan', ic: '🚧', label: 'Kecelakaan', where: 'simpang K-06', color: 'bg-red-50 text-red-800 border-red-200' },
    { id: 'kemacetan', ic: '🚗', label: 'Kemacetan', where: 'Jl. utama', color: 'bg-amber-50 text-amber-800 border-amber-200' },
    { id: 'kebakaran', ic: '🔥', label: 'Kebakaran', where: 'K-08', color: 'bg-orange-50 text-orange-800 border-orange-200' },
  ];

  return (
    <Card>
      <CardHeader title="Picu kejadian simulasi" />
      <div className="grid grid-cols-2 gap-2">
        {scenarios.map(s => (
          <Button
            key={s.id}
            variant="secondary"
            className={cn('h-auto flex-col items-start gap-0.5 px-2.5 py-2 text-left', s.color)}
            onClick={() => addIncident(s.id as keyof typeof SCENARIOS)}
          >
            <span className="text-[13px] font-semibold leading-tight">{s.ic} {s.label}</span>
            <span className="text-[10px] font-normal opacity-75">{s.where}</span>
          </Button>
        ))}
      </div>
      <label className="mt-3 flex items-start gap-2 cursor-pointer border-t border-sier-border pt-3">
        <input
          type="checkbox"
          checked={autoSensor}
          onChange={e => toggleAutoSensor(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-sier-border text-sier-teal"
        />
        <span>
          <span className="block text-xs font-medium text-sier-dark">Pembaruan otomatis sensor</span>
          <span className="block text-[11px] text-sier-gray leading-snug">
            {autoSensor ? 'Aktif — data diperbarui tiap 5 menit.' : 'Mati — data usang terus bertambah.'}
          </span>
        </span>
      </label>
    </Card>
  );
}

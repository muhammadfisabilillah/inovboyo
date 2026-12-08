import { useState } from 'react';
import { Card, CardHeader, KPICard, Button } from '../ui';
import { useAppStore } from '../../store/appStore';
import { SCENARIOS, LAYERS } from '../../constants';
import { getEdgeStates, ageOf } from '../../data/initialData';
import { SvgMap } from './SvgMap';
import { RoutePanel } from './RoutePanel';
import { ActiveIncidentsList } from './ActiveIncidentsList';
import { AssetDetailPanel } from './AssetDetailPanel';
import { VerificationQueueCard } from '../incidents/VerificationQueueCard';

export function MapTab() {
  const { activeTab, items, time, selectedId, selectItem, routeFrom, routeTo, addIncident, autoSensor, toggleAutoSensor } = useAppStore();
  const [layers, setLayers] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(LAYERS.map(l => [l.id, l.defaultOn]))
  );

  if (activeTab !== 't-peta') return null;

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <KPISection items={items} time={time} />

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_430px] gap-4">
        {/* Peta */}
        <div>
          <MapLayersControl layers={layers} setLayers={setLayers} />
          <div className="w-full rounded-lg overflow-hidden bg-white">
            <SvgMap
              items={items}
              time={time}
              selectedId={selectedId}
              selectItem={selectItem}
              layers={layers}
              routeFrom={routeFrom}
              routeTo={routeTo}
            />
          </div>
          <MapLegend />
        </div>

        {/* Side Panel */}
        <div className="space-y-4">
          <ScenarioTriggerPanel addIncident={addIncident} autoSensor={autoSensor} toggleAutoSensor={toggleAutoSensor} />
          <VerificationQueueCard />
          <ActiveIncidentsList />
          <div className="lg:sticky lg:top-4">
            <AssetDetailPanel />
          </div>
          <RoutePanel />
        </div>
      </div>
    </div>
  );
}

// KPI Section
function KPISection({ items, time }: { items: ReturnType<typeof useAppStore.getState>['items']; time: number }) {
  const assets = items.filter(x => x.kind === 'aset');
  const incidents = items.filter(x => x.kind === 'inc' && x.flow !== 'Selesai');
  const edgeStates = getEdgeStates(items, time);

  const badAssets = assets.filter(x => x.flow !== 'Normal' && x.flow !== 'Selesai').length;
  const statusCounts = {
    Waspada: assets.filter(x => x.status === 'Waspada').length,
    Gangguan: assets.filter(x => x.status === 'Gangguan').length,
    Padam: assets.filter(x => x.status === 'Padam').length,
  };
  const ages = assets.map(a => ageOf(a, time));
  const staleCount = ages.filter(a => a > 15).length;
  const avgAge = (ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1).replace('.', ',');
  const closedRoads = Object.values(edgeStates).filter(s => s === 'tutup').length;

  return (
    <div className="kpi-grid">
      <KPICard label="aset dengan insiden aktif" value={`${badAssets}/12`} />
      <KPICard label="Waspada / Gangguan / Padam" value={`${statusCounts.Waspada} / ${statusCounts.Gangguan} / ${statusCounts.Padam}`} />
      <KPICard label="data usang (> 15 menit)" value={`${staleCount}/12`} />
      <KPICard label="rata-rata sejak pembaruan" value={`${avgAge} mnt`} />
      <KPICard label="kejadian simulasi aktif" value={incidents.length} />
      <KPICard label="ruas ditutup" value={closedRoads} />
    </div>
  );
}

// Map Layers Control
function MapLayersControl({ layers, setLayers }: { layers: Record<string, boolean>; setLayers: (v: Record<string, boolean>) => void }) {
  return (
    <div className="layers flex flex-wrap gap-1.5 p-2 bg-white border border-[#DEE2E6] rounded-lg mb-2">
      {LAYERS.map(layer => (
        <label key={layer.id} className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] cursor-pointer bg-white border border-[#DEE2E6] rounded-full hover:bg-[#F8F9FA] transition-colors">
          <input
            type="checkbox"
            checked={!!layers[layer.id]}
            onChange={e => setLayers({ ...layers, [layer.id]: e.target.checked })}
            className="w-3.5 h-3.5 text-sier-teal border-[#ADB5BD] rounded"
          />
          {layer.label}
        </label>
      ))}
    </div>
  );
}

// Map Legend
function MapLegend() {
  return (
    <div className="flex flex-wrap gap-4 p-2 text-xs text-sier-dark">
      <span className="legend-item"><span className="legend-color" style={{ background: '#2F9E44' }}></span>Lancar</span>
      <span className="legend-item"><span className="legend-color" style={{ background: '#FAB005' }}></span>Padat / waspada</span>
      <span className="legend-item"><span className="legend-color" style={{ background: '#E8590C' }}></span>Macet</span>
      <span className="legend-item"><span className="legend-color" style={{ background: '#E03131' }}></span>Ditutup</span>
      <span className="legend-item"><span className="legend-color" style={{ background: '#12B886', height: '6px' }}></span>Rute alternatif</span>
      <span className="legend-item"><span className="legend-color" style={{ background: '#868E96', height: '3px' }}></span>Rute normal</span>
      <span className="legend-item"><span className="legend-color" style={{ background: '#2F9E44', height: '8px' }}></span>Kartu aset</span>
      <span className="legend-item"><span className="legend-color" style={{ background: '#FFFFFF', border: '1.5px solid #E8590C', height: '8px' }}></span>Kejadian</span>
    </div>
  );
}

// Scenario Trigger Panel
function ScenarioTriggerPanel({ addIncident, autoSensor, toggleAutoSensor }: {
  addIncident: (type: keyof typeof SCENARIOS) => void;
  autoSensor: boolean;
  toggleAutoSensor: (enabled: boolean) => void;
}) {
  const scenarios = [
    { id: 'banjir', label: '🌊 Banjir Jl. 1 (K-11)', color: 'bg-blue-100 text-blue-800' },
    { id: 'kecelakaan', label: '🚧 Kecelakaan simpang K-06', color: 'bg-red-100 text-red-800' },
    { id: 'kemacetan', label: '🚗 Kemacetan Jl. utama', color: 'bg-amber-100 text-amber-800' },
    { id: 'kebakaran', label: '🔥 Kebakaran K-08', color: 'bg-orange-100 text-orange-800' },
  ];

  return (
    <Card>
      <CardHeader title="Picu kejadian simulasi" />
      <div className="grid grid-cols-2 gap-2">
        {scenarios.map(s => (
          <Button
            key={s.id}
            variant="secondary"
            className={s.color}
            onClick={() => addIncident(s.id as keyof typeof SCENARIOS)}
          >
            {s.label}
          </Button>
        ))}
      </div>
      <AutoSensorToggle autoSensor={autoSensor} toggleAutoSensor={toggleAutoSensor} />
    </Card>
  );
}

// Auto Sensor Toggle
function AutoSensorToggle({ autoSensor, toggleAutoSensor }: { autoSensor: boolean; toggleAutoSensor: (enabled: boolean) => void }) {
  return (
    <div className="mt-4 pt-4 border-t border-sier-border">
      <label className="inline-flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={autoSensor}
          onChange={e => toggleAutoSensor(e.target.checked)}
          className="w-4 h-4 text-sier-teal border-sier-border rounded"
        />
        <span className="text-sm font-medium text-sier-dark">Pembaruan otomatis sensor (interval 5 menit)</span>
      </label>
      <p className="mt-1 text-xs text-sier-gray">
        {autoSensor
          ? 'Aktif: setiap aset mengirim data tiap 5 menit, data usang otomatis hilang.'
          : 'Mati: kondisi awal data dummy, menit sejak pembaruan terus bertambah.'}
      </p>
    </div>
  );
}
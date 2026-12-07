import { useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, LayerGroup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { cn, formatTimeDisplay, getStatusColor, getSeverityColor, getFlowBadgeClass, getInitials, formatPercent } from '../../utils/helpers';
import { Card, CardHeader, KPICard, Badge, SeverityBadge, Button } from '../ui';
import { useAppStore } from '../../store/appStore';
import { MAP_NODES, MAP_EDGES, EDGE_COLORS, EDGE_WEIGHTS, SCENARIOS, LAYERS, ASSET_ICONS, STATUS_COLORS, FLOW_BADGES, SEVERITY_COLORS } from '../../constants';
import { SIER09_INITIAL, getEdgeStates, dijkstra, ageOf, getSeverity, getIncidentModel, formatTime, sampleSensors } from '../../data/initialData';
import { RoutePanel } from './RoutePanel';
import { ActiveIncidentsList } from './ActiveIncidentsList';
import { AssetDetailPanel } from './AssetDetailPanel';

// Fix Leaflet default icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Map center and bounds for SIER
const MAP_CENTER: [number, number] = [-7.3, 112.7];
const MAP_BOUNDS: [[number, number], [number, number]] = [[-7.35, 112.65], [-7.25, 112.75]];

// Convert SVG coordinates to lat/lng (approximate)
function svgToLatLng(x: number, y: number): [number, number] {
  const lng = 112.65 + (x / 1240) * 0.1;
  const lat = -7.25 - (y / 960) * 0.1;
  return [lat, lng];
}

function MapView() {
  const { items, time, selectedId, routeFrom, routeTo, activeTab } = useAppStore();
  const mapRef = useRef<L.Map | null>(null);

  // Compute edge states
  const edgeStates = useMemo(() => getEdgeStates(items), [items, time]);
  
  // Compute routes
  const normalRoute = useMemo(() => dijkstra(routeFrom, routeTo, {}), [routeFrom, routeTo]);
  const currentRoute = useMemo(() => dijkstra(routeFrom, routeTo, edgeStates), [routeFrom, routeTo, edgeStates]);
  
  // Active incidents
  const incidents = items.filter(x => x.kind === 'inc' && x.flow !== 'Selesai');
  const assets = items.filter(x => x.kind === 'aset');

  // Initialize map
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.invalidateSize();
    }
  }, [activeTab]);

  return (
    <div className="h-[calc(100vh-200px)] min-h-[600px] rounded-xl overflow-hidden border border-sier-border bg-white">
      <MapContainer
        ref={mapRef}
        center={MAP_CENTER}
        zoom={15}
        maxZoom={18}
        minZoom={13}
        maxBounds={MAP_BOUNDS}
        className="h-full w-full"
        attributionControl={false}
        zoomControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          subdomains={['a', 'b', 'c', 'd']}
        />
        
        {/* Traffic Layer */}
        <TrafficLayer edges={MAP_EDGES} edgeStates={edgeStates} />
        
        {/* Route Layer */}
        <RouteLayer 
          normalRoute={normalRoute} 
          currentRoute={currentRoute} 
          nodes={MAP_NODES}
          routeFrom={routeFrom}
          routeTo={routeTo}
        />
        
        {/* Assets Layer */}
        <AssetsLayer assets={assets} time={time} selectedId={selectedId} />
        
        {/* Incidents Layer */}
        <IncidentsLayer incidents={incidents} time={time} selectedId={selectedId} />
      </MapContainer>
    </div>
  );
}

// Traffic Layer Component
function TrafficLayer({ edges, edgeStates }: { edges: typeof MAP_EDGES; edgeStates: Record<string, string> }) {
  const map = useMap();
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!map) return;
    
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
    }
    
    const group = L.layerGroup();
    
    edges.forEach(edge => {
      const state = edgeStates[edge.k] || 'lancar';
      const color = EDGE_COLORS[state] || EDGE_COLORS.lancar;
      const weight = state === 'lancar' ? 3 : state === 'tutup' ? 6 : 4;
      const opacity = state === 'lancar' ? 0.6 : 0.9;
      const dashArray = state === 'lancar' ? '8, 6' : state === 'tutup' ? '4, 4' : undefined;
      
      const from = MAP_NODES[edge.a];
      const to = MAP_NODES[edge.b];
      
      if (!from || !to) return;
      
      const polyline = L.polyline(
        [svgToLatLng(from.x, from.y), svgToLatLng(to.x, to.y)],
        { color, weight, opacity, dashArray, lineCap: 'round', lineJoin: 'round' }
      );
      
      if (state === 'tutup') {
        polyline.bindTooltip('RUAS DITUTUP', { permanent: true, direction: 'center', className: 'bg-sier-red text-white px-2 py-1 rounded text-xs font-bold' });
      }
      
      group.addLayer(polyline);
    });
    
    group.addTo(map);
    layerRef.current = group;
    
    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
      }
    };
  }, [map, edges, edgeStates]);

  return null;
}

// Route Layer Component
function RouteLayer({ normalRoute, currentRoute, nodes, routeFrom, routeTo }: { 
  normalRoute: ReturnType<typeof dijkstra>; 
  currentRoute: ReturnType<typeof dijkstra>; 
  nodes: typeof MAP_NODES;
  routeFrom: string;
  routeTo: string;
}) {
  const map = useMap();
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!map) return;
    
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
    }
    
    const group = L.layerGroup();
    
    // Normal route (dashed)
    if (normalRoute) {
      const points = normalRoute.path.map(n => nodes[n]).filter(Boolean).map(n => svgToLatLng(n!.x, n!.y));
      if (points.length > 1) {
        L.polyline(points, { color: '#495057', weight: 3, dashArray: '10, 8', opacity: 0.5, lineCap: 'round' }).addTo(group);
      }
    }
    
    // Current route (solid green)
    if (currentRoute) {
      const points = currentRoute.path.map(n => nodes[n]).filter(Boolean).map(n => svgToLatLng(n!.x, n!.y));
      if (points.length > 1) {
        L.polyline(points, { color: '#12B886', weight: 5, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(group);
        L.polyline(points, { color: 'white', weight: 1.5, dashArray: '6, 10', opacity: 0.7 }).addTo(group);
      }
    }
    
    // From/To markers
    const fromNode = nodes[routeFrom];
    const toNode = nodes[routeTo];
    
    if (fromNode) {
      L.circleMarker(svgToLatLng(fromNode.x, fromNode.y), { 
        radius: 8, color: '#0B6E78', fillColor: '#0B6E78', fillOpacity: 1, weight: 2 
      }).bindTooltip('A (Asal)', { permanent: true, direction: 'top' }).addTo(group);
    }
    
    if (toNode) {
      L.circleMarker(svgToLatLng(toNode.x, toNode.y), { 
        radius: 8, color: '#12B886', fillColor: '#12B886', fillOpacity: 1, weight: 2 
      }).bindTooltip('B (Tujuan)', { permanent: true, direction: 'top' }).addTo(group);
    }
    
    group.addTo(map);
    layerRef.current = group;
    
    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
      }
    };
  }, [map, normalRoute, currentRoute, nodes, routeFrom, routeTo]);

  return null;
}

// Assets Layer Component
function AssetsLayer({ assets, time, selectedId }: { assets: any[]; time: number; selectedId: string | null }) {
  const map = useMap();
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!map) return;
    
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
    }
    
    const group = L.layerGroup();
    
    assets.forEach(asset => {
      const node = MAP_NODES[asset.lokCode || asset.lok];
      if (!node) return;
      
      const age = ageOf(asset, time);
      const isStale = age > 15;
      const statusColor = getStatusColor(asset.status);
      
      // Create custom marker
      const marker = L.marker(svgToLatLng(node.x, node.y), {
        icon: L.divIcon({
          className: 'asset-marker',
          html: `
            <div class="asset-marker-inner" style="--status-color: ${statusColor};" data-stale="${isStale}">
              <div class="marker-dot" style="background: var(--status-color);"></div>
              <div class="marker-label">${asset.lokCode || asset.lok}</div>
            </div>
          `,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        }),
      });
      
      marker.on('click', () => {
        // Handle selection via store
      });
      
      marker.bindPopup(`
        <div class="p-2 min-w-[200px]">
          <h4 class="font-bold text-sier-dark">${asset.jenis}${asset.nama ? ' · ' + asset.nama : ''}</h4>
          <p class="text-xs text-sier-gray">Sumber: data dummy SIER09 · PIC ${asset.pic}</p>
          <div class="mt-2 flex items-center gap-2">
            <span class="px-2 py-1 rounded-full text-xs font-semibold" style="background: ${statusColor}20; color: ${statusColor};">
              ${asset.status}
            </span>
            <span class="text-xs text-${isStale ? 'red' : 'green'}-600 font-medium">${age} mnt</span>
          </div>
        </div>
      `);
      
      group.addLayer(marker);
    });
    
    group.addTo(map);
    layerRef.current = group;
    
    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
      }
    };
  }, [map, assets, time, selectedId]);

  return null;
}

// Incidents Layer Component
function IncidentsLayer({ incidents, time, selectedId }: { incidents: any[]; time: number; selectedId: string | null }) {
  const map = useMap();
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!map) return;
    
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
    }
    
    const group = L.layerGroup();
    
    incidents.forEach(incident => {
      const config = SCENARIOS[incident.type];
      if (!config) return;
      
      const model = getIncidentModel(incident, time);
      const [x, y] = config.at;
      const isSelected = selectedId === incident.id;
      const isNew = incident.flow === 'Terdeteksi';
      const borderColor = isNew ? '#E03131' : '#E8590C';
      
      // Incident marker
      const marker = L.marker(svgToLatLng(x, y), {
        icon: L.divIcon({
          className: 'incident-marker',
          html: `
            <div class="incident-marker-inner ${isSelected ? 'selected' : ''}" style="--border-color: ${borderColor};">
              <div class="marker-ring"></div>
              <div class="marker-icon">${config.ic}</div>
              ${isNew ? '<div class="pulse-ring"></div>' : ''}
            </div>
          `,
          iconSize: isSelected ? [48, 48] : [40, 40],
          iconAnchor: [isSelected ? 24 : 20, isSelected ? 24 : 20],
        }),
      });
      
      marker.bindPopup(`
        <div class="p-2 min-w-[250px]">
          <div class="flex items-start justify-between gap-2 mb-2">
            <div>
              <h4 class="font-bold text-sier-dark">${config.ic} ${config.judul}</h4>
              <p class="text-xs text-sier-gray">${config.lok} · terdeteksi ${formatTime(incident.start)}</p>
            </div>
            <span class="px-2 py-1 rounded-full text-xs font-semibold" style="background: ${getFlowBadgeClass(incident.flow).replace('b-', '')}20; color: var(--badge-color);">
              ${incident.flow}
            </span>
          </div>
          <div class="grid grid-cols-3 gap-2 mb-2">
            <div><strong class="text-sier-dark">${model.lv}</strong><span class="text-xs text-sier-gray block">keparahan</span></div>
            <div><strong class="text-sier-dark">${formatPercent(incident.conf)}</strong><span class="text-xs text-sier-gray block">keyakinan</span></div>
            <div><strong class="text-${ageOf(incident, time) <= 15 ? 'green' : 'red'}-600">${ageOf(incident, time)} mnt</strong><span class="text-xs text-sier-gray block">data terakhir</span></div>
          </div>
        </div>
      `);
      
      group.addLayer(marker);
      
      // Add visual effects for flood/fire
      if (incident.type === 'banjir' && model.v > 0.5) {
        const opacity = Math.min(1, model.v / 10);
        L.circle(svgToLatLng(x, y), {
          radius: (30 + model.v * 2.4) * M_PER_PX,
          color: '#3D8BC9',
          fillColor: '#3D8BC9',
          fillOpacity: opacity * 0.3,
          weight: 0,
        }).addTo(group);
      }
      
      if (incident.type === 'kebakaran' && model.v > 40) {
        const k = Math.min(1.6, 0.5 + (model.v - 32) / 100);
        L.circle(svgToLatLng(x, y), {
          radius: 50 * k * M_PER_PX,
          color: '#868E96',
          fillColor: '#868E96',
          fillOpacity: 0.3,
          weight: 0,
        }).addTo(group);
      }
    });
    
    group.addTo(map);
    layerRef.current = group;
    
    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
      }
    };
  }, [map, incidents, time, selectedId]);

  return null;
}

const M_PER_PX = 1.5;

export function MapTab() {
  const { activeTab } = useAppStore();
  
  if (activeTab !== 't-peta') return null;

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <KPISection />
      
      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4">
        {/* Map */}
        <div className="lg:col-span-1">
          <MapLayersControl />
          <MapView />
          <MapLegend />
        </div>
        
        {/* Side Panel */}
        <div className="space-y-4">
          <ScenarioTriggerPanel />
          <ActiveIncidentsList />
          <AssetDetailPanel />
          <RoutePanel />
        </div>
      </div>
    </div>
  );
}

// KPI Section
function KPISection() {
  const { items, time } = useAppStore();
  
  const assets = items.filter(x => x.kind === 'aset');
  const incidents = items.filter(x => x.kind === 'inc' && x.flow !== 'Selesai');
  const edgeStates = getEdgeStates(items);
  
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
function MapLayersControl() {
  const { items } = useAppStore();
  // This would connect to layer visibility state
  return (
    <div className="flex flex-wrap gap-2 p-2 bg-white border border-sier-border rounded-lg mb-2">
      {LAYERS.map(layer => (
        <label key={layer.id} className="inline-flex items-center gap-2 px-3 py-1.5 text-sm cursor-pointer bg-sier-gray/50 rounded-full hover:bg-sier-gray/100 transition-colors">
          <input type="checkbox" defaultChecked={layer.defaultOn} className="w-4 h-4 text-sier-teal border-sier-border rounded" />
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
    </div>
  );
}

// Scenario Trigger Panel
function ScenarioTriggerPanel() {
  const { addIncident } = useAppStore();
  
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
      <AutoSensorToggle />
    </Card>
  );
}

// Auto Sensor Toggle
function AutoSensorToggle() {
  const { autoSensor, toggleAutoSensor, time, items } = useAppStore();
  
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
          : 'Mati: kondisi awal data dummy, menit sejak pembaruan terus bertambah.'
        }
      </p>
    </div>
  );
}
import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { MAP_NODES, MAP_EDGES, EDGE_COLORS, SCENARIOS, STATUS_COLORS } from '../../constants';
import { getEdgeStates, getIncidentModel } from '../../data/initialData';
import { MAP_NODE_COORDS, SCENARIO_COORDS, MAP_CENTER } from '../../utils/mapGeo';
import { geoRoute } from '../../utils/geoRoute';
import type { SIERItem } from '../../types';
import 'leaflet/dist/leaflet.css';

interface GeoMapProps {
  items: SIERItem[];
  time: number;
  selectedId: string | null;
  selectItem: (id: string | null) => void;
  layers: Record<string, boolean>;
  routeFrom: string;
  routeTo: string;
}

const on = (layers: Record<string, boolean>, id: string) => layers[id] !== false;

// Warna marker aset: pakai palet status yang sama dengan peta skematik.
const assetIcon = (color: string, selected: boolean) =>
  L.divIcon({
    className: '',
    html: `<span style="display:block;width:${selected ? 18 : 13}px;height:${
      selected ? 18 : 13
    }px;border-radius:4px;background:${color};border:2.5px solid white;box-shadow:0 1px 5px rgba(0,0,0,.5)"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });

const incidentIcon = (emoji: string, isNew: boolean, selected: boolean) =>
  L.divIcon({
    className: '',
    html: `<span style="display:flex;align-items:center;justify-content:center;width:${
      selected ? 34 : 28
    }px;height:${selected ? 34 : 28}px;border-radius:50%;background:white;border:${
      selected ? 3.5 : 2.5
    }px solid ${isNew ? '#E03131' : '#E8590C'};font-size:15px;box-shadow:0 2px 8px rgba(0,0,0,.45)">${emoji}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

export function GeoMap({ items, time, selectedId, selectItem, layers, routeFrom, routeTo }: GeoMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  // Inisialisasi peta satelit sekali.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [MAP_CENTER.lat, MAP_CENTER.lon],
      zoom: 16,
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri &mdash; Sumber: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, dan Komunitas GIS',
      maxZoom: 19,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  const edgeStates = useMemo(() => getEdgeStates(items, time), [items, time]);

  // Gambar ulang marker setiap data berubah.
  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    group.clearLayers();

    // Ruas jalan: polyline status (hijau/kuning/merah) di atas citra satelit.
    if (on(layers, 'lyr-traffic')) {
      MAP_EDGES.forEach(e => {
        const a = MAP_NODE_COORDS[e.a];
        const b = MAP_NODE_COORDS[e.b];
        if (!a || !b) return;
        const state = edgeStates[e.k] || 'lancar';
        L.polyline(
          [[a.lat, a.lon], [b.lat, b.lon]],
          {
            color: EDGE_COLORS[state] || '#868E96',
            weight: state === 'lancar' ? 4 : 7,
            opacity: state === 'lancar' ? 0.65 : 0.9,
            dashArray: state === 'tutup' ? '6 6' : undefined,
          },
        )
          .bindTooltip(`${e.k} · ${state}`, { sticky: true })
          .addTo(group);
      });
    }

    // Marker aset (kavling, pompa, PJU, IPAL, CCTV).
    if (on(layers, 'lyr-aset')) {
      items
        .filter(x => x.kind === 'aset')
        .forEach(a => {
          const c = MAP_NODE_COORDS[a.id];
          if (!c) return;
          const color = STATUS_COLORS[a.status] || '#868E96';
          const selected = selectedId === a.id;
          L.marker([c.lat, c.lon], { icon: assetIcon(color, selected) })
            .bindTooltip(`${a.id} · ${a.nama || a.jenis} · ${a.status}`, { direction: 'top' })
            .on('click', () => selectItem(a.id))
            .addTo(group);
        });
    }

    // Marker kejadian (banjir, kebakaran, kecelakaan, kemacetan).
    if (on(layers, 'lyr-inc')) {
      items
        .filter((x): x is Extract<SIERItem, { kind: 'inc' }> => x.kind === 'inc' && x.flow !== 'Selesai')
        .forEach(inc => {
          const cfg = SCENARIOS[inc.type];
          const c = SCENARIO_COORDS[inc.type];
          if (!cfg || !c) return;
          const isNew = inc.flow === 'Terdeteksi';
          const selected = selectedId === inc.id;
          const m = getIncidentModel(inc, time);
          L.marker([c.lat, c.lon], { icon: incidentIcon(cfg.ic, isNew, selected), zIndexOffset: 500 })
            .bindTooltip(
              `<b>${cfg.judul}</b><br>${cfg.lok}<br>${inc.flow} · ${m.lv}`,
              { direction: 'top' },
            )
            .on('click', () => selectItem(inc.id))
            .addTo(group);
        });
    }
  }, [items, time, layers, selectedId, selectItem, edgeStates, routeFrom, routeTo]);

  // Rute: mengikuti jalan asli OSM (bukan garis lurus). Titik asal = gerbang
  // utama, tujuan = node terdekat dari kode rute (T01, T11, dst).
  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    if (!on(layers, 'lyr-route')) return;

    const from = MAP_NODE_COORDS[routeFrom];
    const to = MAP_NODE_COORDS[routeTo];
    if (!from || !to) return;

    const route = geoRoute({ lat: from.lat, lon: from.lon }, { lat: to.lat, lon: to.lon });
    if (!route) return;

    // Rute normal (abu, putus-putus): tanpa memperhitungkan gangguan.
    L.polyline(route.pts, {
      color: '#495057', weight: 4, opacity: 0.55, dashArray: '10 8',
    }).addTo(group);

    // Rute terkini (hijau): sama geometri — di fase ini gangguan belum
    // mengubah jalur di peta riil (status ruas tetap tampil dari edgeStates).
    const halo = L.polyline(route.pts, { color: '#20C997', weight: 16, opacity: 0.2 }).addTo(group);
    const outline = L.polyline(route.pts, { color: '#083D33', weight: 10, opacity: 0.9 }).addTo(group);
    const main = L.polyline(route.pts, { color: '#20C997', weight: 7, opacity: 0.95 }).addTo(group);
    const dash = L.polyline(route.pts, { color: '#FFFFFF', weight: 2, opacity: 0.9, dashArray: '6 10', className: 'route-dash' }).addTo(group);

    // Titik asal (A) & tujuan (B).
    L.circleMarker([from.lat, from.lon], {
      radius: 8, color: '#fff', weight: 2.5, fillColor: '#0B6E78', fillOpacity: 1,
    }).bindTooltip(`A · ${MAP_NODES[routeFrom]?.label || routeFrom}`).addTo(group);
    L.circleMarker([to.lat, to.lon], {
      radius: 8, color: '#fff', weight: 2.5, fillColor: '#20C997', fillOpacity: 1,
    }).bindTooltip(`B · ${MAP_NODES[routeTo]?.label || routeTo} · ${(route.lenM / 1000).toFixed(2)} km`).addTo(group);

    return () => { halo.remove(); outline.remove(); main.remove(); dash.remove(); };
  }, [routeFrom, routeTo, layers]);

  return (
    <div className="relative">
      <div ref={containerRef} className="h-[560px] w-full" aria-label="Peta riil kawasan SIER" />
      {/* Legenda mini di atas peta */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-lg bg-white/92 px-3 py-2 shadow-md">
        <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-500">Legenda</p>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-700">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-[2px] bg-[#2F9E44]" /> Normal</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-[2px] bg-[#E67700]" /> Waspada</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-[2px] bg-[#D9480F]" /> Gangguan</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-[2px] bg-[#C92A2A]" /> Padam</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-4 rounded-full bg-[#20C997]" /> Rute</span>
        </div>
      </div>
      {/* Info usia data (sama semantik dengan peta skematik) */}
      <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-lg bg-white/92 px-3 py-2 text-right shadow-md">
        <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-500">Peta satelit</p>
        <p className="text-[10px] text-slate-600">{items.filter(x => x.kind === 'aset').length} aset · {items.filter(x => x.kind === 'inc' && x.flow !== 'Selesai').length} kejadian aktif</p>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { MAP_NODES, MAP_EDGES, EDGE_COLORS, SCENARIOS, STATUS_COLORS } from '../../constants';
import { getEdgeStates, getIncidentModel } from '../../data/initialData';
import { SEGMENT_GEOM } from '../../data/segmentGeometry';
import { MAP_NODE_COORDS, SCENARIO_COORDS, MAP_CENTER, MAP_BOUNDS } from '../../utils/mapGeo';
import { geoRoute } from '../../utils/geoRoute';
import { osrmRoute } from '../../utils/osrmRoute';
import { ALL_MAP_POINTS, LAYER_META, UTILITY_STATUS_COLOR, effectiveStatus, industriServedByPoint, isOverLimit, kavlingOf, meterEffectiveStatus, plainProblem, taskIdForPoint, taskStepIndex, TASK_STEP_LABELS, type TaskStatus, type UtilityLayer, type UtilityPoint, type UtilityTask } from '../../data/utilities';
import { formatMeterNilai, meterReading } from '../../data/meterReadings';
import { useAppStore } from '../../store/appStore';
import type { SIERItem } from '../../types';
import { useState } from 'react';
import 'leaflet/dist/leaflet.css';

// Lapisan utilitas yang digambar sebagai layer group Leaflet sungguhan.
const UTILITY_LAYERS: UtilityLayer[] = ['Bangunan', 'Air', 'Listrik', 'IPAL K-05', 'PJU', 'CCTV'];

// Ikon titik utilitas: lingkaran berwarna lapisan + ring status. Item bermasalah
// (Gangguan/Padam/Offline) digambar lebih besar dengan pulse ring (CSS .utility-faulty).
const utilityIcon = (p: UtilityPoint, tasks: UtilityTask[]) => {
  const meta = LAYER_META[p.layer];
  const status = effectiveStatus(p, tasks);
  const color = UTILITY_STATUS_COLOR[status];
  const faulty = status === 'Gangguan' || status === 'Padam' || status === 'Offline';
  const size = faulty ? 22 : 16;
  const inner = `<span style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;border-radius:50%;color:#fff">${meta.short}</span>`;
  const html = faulty
    ? `<span class="utility-faulty" style="width:${size}px;height:${size}px;background:${meta.color};border:2.5px solid ${color};color:${color};font:700 9px/1 system-ui,sans-serif;box-shadow:0 1px 5px rgba(0,0,0,.5)">${inner}</span>`
    : `<span style="display:block;width:${size}px;height:${size}px;border-radius:50%;background:${meta.color};border:2.5px solid ${color};font:700 8px/1 system-ui,sans-serif;box-shadow:0 1px 5px rgba(0,0,0,.5)">${inner}</span>`;
  return L.divIcon({
    className: '',
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
};

// Label pendek permanen untuk marker bermasalah (hilang bila tugas Selesai).
const faultLabel = (p: UtilityPoint, tasks: UtilityTask[]): string | null => {
  const status = effectiveStatus(p, tasks);
  if (status === 'Normal') return null;
  if (p.sampel && isOverLimit(p)) return `${p.id} · BOD ${p.sampel.bod}`;
  if (p.layer === 'Bangunan') {
    const kav = kavlingOf(p);
    const ma = meterReading(kav, 'Air');
    const ml = meterReading(kav, 'Listrik');
    if (ma && ml) {
      const ea = meterEffectiveStatus(p, 'Air', tasks);
      const el = meterEffectiveStatus(p, 'Listrik', tasks);
      const rank = (s: string) => (s === 'Padam' || s === 'Offline' ? 3 : s === 'Gangguan' ? 2 : s === 'Waspada' ? 1 : 0);
      if (ea !== 'Normal' && rank(ea) >= rank(el)) return `${kav} · Air ${formatMeterNilai(ma)}`;
      if (el !== 'Normal') return `${kav} · Listrik ${formatMeterNilai(ml)}`;
      return `${kav} · ${status}`;
    }
    const t = tasks.find(x => x.sourceKind === 'industry' && x.industryId === p.id && x.status !== 'Selesai');
    return `${kav} · ${t ? `${t.type} ${t.faultStatus}` : status}`;
  }
  return `${p.id} · ${status}`;
};

// Popup: judul, status efektif (pulih bila tugasnya Selesai), metrik, PIC, tombol tugas.
const utilityPopup = (p: UtilityPoint, tasks: UtilityTask[]) => {
  const meta = LAYER_META[p.layer];
  const status = effectiveStatus(p, tasks);
  const color = UTILITY_STATUS_COLOR[status];
  const taskId = taskIdForPoint(p, tasks);
  const taskStatusRaw: TaskStatus | undefined = tasks.find(t => t.id === taskId)?.status;
  const taskStatus = taskStatusRaw === 'Baru' ? 'Terdeteksi' : taskStatusRaw;
  const rows = p.metrics
    .map(([k, v]) => `<tr><td style="padding:1px 8px 1px 0;color:#64748b">${k}</td><td style="font-weight:600;color:#0f172a">${v}</td></tr>`)
    .join('');
  const taskBtn = taskId
    ? `<button type="button" data-task-id="${taskId}" style="margin-top:6px;padding:4px 10px;border:0;border-radius:6px;background:#0B6E78;color:#fff;font:600 11px system-ui,sans-serif;cursor:pointer">Lihat tugas</button>` +
      `<span style="margin-left:6px;font-size:10px;color:#475569">${taskId} · ${taskStatus}</span>`
    : '';
  // Industri bermeter CSV: tampilkan ID CSV + nilai meter per sisi.
  let meterHtml = '';
  if (p.layer === 'Bangunan') {
    const kav = kavlingOf(p);
    const ma = meterReading(kav, 'Air');
    const ml = meterReading(kav, 'Listrik');
    if (ma && ml) {
      meterHtml =
        `<div style="margin-top:5px;border-top:1px solid #e2e8f0;padding-top:4px;font-size:11px">` +
        `<div><b>${ma.industriCsvId}</b> · ${ma.id} Tekanan ${formatMeterNilai(ma)} · ${meterEffectiveStatus(p, 'Air', tasks)} · ${ma.menitSejakPembaruan} mnt lalu</div>` +
        `<div>${ml.id} Tegangan ${formatMeterNilai(ml)} · ${meterEffectiveStatus(p, 'Listrik', tasks)} · ${ml.menitSejakPembaruan} mnt lalu</div>` +
        `</div>`;
    }
  }
  // AIR-02: sebut hanya industri terdampak TANPA meter CSV (K-09, K-10, K-12).
  if (p.id === 'AIR-02') {
    const affected = industriServedByPoint(p.id);
    if (affected.length) {
      meterHtml += `<div style="margin-top:5px;border-top:1px solid #e2e8f0;padding-top:4px;font-size:11px">Industri terdampak: ${affected.map(x => x.label).join('; ')}</div>`;
    }
  }
  return (
    `<div style="min-width:190px;font:12px/1.4 system-ui,sans-serif">` +
    `<div style="font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${meta.color}">${meta.label}</div>` +
    `<div style="font-size:13px;font-weight:700;color:#0f172a;margin:1px 0 3px">${p.label}</div>` +
    `<div style="margin-bottom:4px"><span style="display:inline-block;padding:0 6px;border-radius:10px;font-size:10px;font-weight:700;color:#fff;background:${color}">${status}</span>` +
    `<span style="margin-left:6px;font-size:10px;color:#475569">PIC ${p.pic}</span></div>` +
    `<table style="font-size:11px">${rows}</table>` +
    meterHtml +
    taskBtn +
    `</div>`
  );
};

interface GeoMapProps {
  items: SIERItem[];
  time: number;
  selectedId: string | null;
  selectItem: (id: string | null) => void;
  layers: Record<string, boolean>;
  routeFrom: string;
  routeTo: string;
  debugMode?: boolean;
  labelMode?: boolean;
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

export function GeoMap({ items, time, selectedId, selectItem, layers, routeFrom, routeTo, debugMode = false, labelMode = false }: GeoMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const debugRef = useRef<L.LayerGroup | null>(null);
  const labelRef = useRef<L.LayerGroup | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const utilityRefs = useRef<Partial<Record<UtilityLayer, L.LayerGroup>>>({});
  const utilityMarkerRefs = useRef<Record<string, L.Marker>>({});
  const mainSigRef = useRef('');
  const utilSigRef = useRef('');
  const openPopupIdRef = useRef<string | null>(null);
  const utilityTasks = useAppStore(s => s.utilityTasks);
  const utilityFocus = useAppStore(s => s.utilityFocus);
  const openTasks = utilityTasks.filter(t => t.status !== 'Selesai');
  const [clicked, setClicked] = useState<{ lat: number; lon: number } | null>(null);

  // Inisialisasi peta satelit sekali, dibatasi ke area SIER.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [MAP_CENTER.lat, MAP_CENTER.lon],
      zoom: 16,
      minZoom: 15,
      maxZoom: 19,
      maxBounds: L.latLngBounds(
        [MAP_BOUNDS.minLat - 0.004, MAP_BOUNDS.minLon - 0.004],
        [MAP_BOUNDS.maxLat + 0.004, MAP_BOUNDS.maxLon + 0.004],
      ),
      maxBoundsViscosity: 0.8,
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri &mdash; Sumber: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, dan Komunitas GIS',
      maxZoom: 19,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    debugRef.current = L.layerGroup().addTo(map);
    labelRef.current = L.layerGroup().addTo(map);
    // Layer group tersendiri untuk tiap lapisan utilitas.
    UTILITY_LAYERS.forEach(id => {
      utilityRefs.current[id] = L.layerGroup().addTo(map);
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      debugRef.current = null;
      labelRef.current = null;
      utilityRefs.current = {};
    };
  }, []);

  const edgeStates = useMemo(() => getEdgeStates(items, time), [items, time]);

  // Gambar ulang marker hanya bila isi gambar benar-benar berubah —
  // tick jam simulasi saja tidak boleh me-rebuild (popup harus tetap).
  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    const sig = [
      JSON.stringify(edgeStates), selectedId, routeFrom, routeTo,
      on(layers, 'lyr-traffic'), on(layers, 'lyr-inc'), on(layers, 'lyr-aset'),
      items.filter(x => x.kind === 'aset').map(x => `${x.id}:${x.status}:${x.flow}`).join(','),
      items.filter((x): x is Extract<SIERItem, { kind: 'inc' }> => x.kind === 'inc')
        .map(x => `${x.id}:${x.flow}:${getIncidentModel(x, time).lv}`).join(','),
    ].join('|');
    if (sig === mainSigRef.current) return;
    mainSigRef.current = sig;
    group.clearLayers();

    // Ruas jalan: geometri jalan asli (pra-kompute via OSRM, statis) dengan
    // warna status. Ruas yang gagal di-route: garis putus "perkiraan".
    if (on(layers, 'lyr-traffic')) {
      MAP_EDGES.forEach(e => {
        const geom = SEGMENT_GEOM[e.k];
        const state = edgeStates[e.k] || 'lancar';
        const color = EDGE_COLORS[state] || '#868E96';
        if (geom) {
          L.polyline(geom.pts, {
            color,
            weight: state === 'lancar' ? 4 : 7,
            opacity: state === 'lancar' ? 0.65 : 0.9,
            dashArray: state === 'tutup' ? '6 6' : undefined,
          })
            .bindTooltip(`${e.k} · ${state}`, { sticky: true })
            .addTo(group);
        } else {
          // Fallback perkiraan: garis lurus putus + warna status tetap terlihat.
          const a = MAP_NODE_COORDS[e.a];
          const b = MAP_NODE_COORDS[e.b];
          if (!a || !b) return;
          L.polyline([[a.lat, a.lon], [b.lat, b.lon]], {
            color, weight: 4, opacity: 0.7, dashArray: '3 8',
          })
            .bindTooltip(`${e.k} · ${state} · perkiraan`, { sticky: true })
            .addTo(group);
        }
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

  // Lapisan utilitas: gambar ulang isi tiap layer group bila toggle atau
  // status tugas berubah (Selesai -> marker kembali Normal), lalu
  // tambah/lepas dari peta sesuai toggle.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    // Lewati rebuild bila himpunan lapisan & status task tidak berubah;
    // ingat popup yang terbuka agar bisa dibuka ulang setelah rebuild sah.
    const sig = UTILITY_LAYERS.map(id => (on(layers, id) ? '1' : '0')).join('')
      + '|' + utilityTasks.map(t => `${t.id}:${t.status}`).join(',');
    if (sig === utilSigRef.current) return;
    utilSigRef.current = sig;
    const reopenId = openPopupIdRef.current;
    UTILITY_LAYERS.forEach(id => {
      const group = utilityRefs.current[id];
      if (!group) return;
      const shouldShow = on(layers, id);
      const isOn = map.hasLayer(group);
      if (!shouldShow) {
        ALL_MAP_POINTS.filter(p => p.layer === id).forEach(p => {
          delete utilityMarkerRefs.current[p.id];
          if (openPopupIdRef.current === p.id) openPopupIdRef.current = null;
        });
        if (isOn) map.removeLayer(group);
        return;
      }
      group.clearLayers();
      ALL_MAP_POINTS.filter(p => p.layer === id).forEach(p => {
        const marker = L.marker([p.lat, p.lon], { icon: utilityIcon(p, utilityTasks) })
          .bindPopup(utilityPopup(p, utilityTasks), { closeButton: true });
        const fl = faultLabel(p, utilityTasks);
        if (fl) {
          marker.bindTooltip(fl, { permanent: true, direction: 'right', offset: [12, 0], className: 'utility-fault-label', interactive: false });
        } else {
          marker.bindTooltip(`${p.label} · ${effectiveStatus(p, utilityTasks)}`, { direction: 'top' });
        }
        marker
          .on('popupopen', () => {
            openPopupIdRef.current = p.id;
            const el = marker.getPopup()?.getElement();
            const btn = el?.querySelector<HTMLButtonElement>('[data-task-id]');
            if (btn && !btn.dataset.bound) {
              btn.dataset.bound = '1';
              btn.addEventListener('click', () => useAppStore.getState().showUtilityTask(btn.dataset.taskId || ''));
            }
          })
          .on('popupclose', () => {
            if (openPopupIdRef.current === p.id) openPopupIdRef.current = null;
          })
          .addTo(group);
        utilityMarkerRefs.current[p.id] = marker;
      });
      if (!isOn) group.addTo(map);
    });
    // Buka ulang popup yang sedang terbuka sebelum rebuild, bila markernya masih ada.
    if (reopenId) {
      const m = utilityMarkerRefs.current[reopenId];
      if (m) m.openPopup();
    }
  }, [layers, utilityTasks]);

  // Toggle "Label": ID semua marker pada lapisan yang sedang tampil
  // (gaya label debug dipinjam ulang), nonaktif secara default.
  useEffect(() => {
    const group = labelRef.current;
    if (!group) return;
    group.clearLayers();
    if (!labelMode) return;
    ALL_MAP_POINTS.filter(p => on(layers, p.layer)).forEach(p => {
      const text = p.layer === 'Bangunan' ? kavlingOf(p) : p.id;
      const el = document.createElement('div');
      el.style.cssText = 'display:flex;flex-direction:column;align-items:center;pointer-events:none';
      el.innerHTML =
        `<span style="font:700 10px/1 Inter,system-ui,sans-serif;color:#102C35;background:#FDE047;padding:1px 4px;border-radius:3px;border:1px solid #102C35;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.4)">${text}</span>` +
        `<span style="width:2px;height:8px;background:#102C35"></span>` +
        `<span style="width:6px;height:6px;border-radius:50%;background:#102C35;border:1.5px solid #fff"></span>`;
      L.marker([p.lat, p.lon], {
        icon: L.divIcon({ className: '', html: el, iconSize: [0, 0], iconAnchor: [0, 26] }),
        interactive: false,
        zIndexOffset: 800,
      }).addTo(group);
    });
  }, [labelMode, layers]);

  // Fokus dari tombol "Lihat di peta" (tab Tugas): geser peta & buka popup.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !utilityFocus) return;
    const f = utilityFocus;
    map.flyTo([f.lat, f.lon], 17, { duration: 0.6 });
    const marker = utilityMarkerRefs.current[f.id];
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (marker) {
      // Fokus dibersihkan SETELAH popup terbuka agar cleanup effect tidak membatalkan timer.
      timer = setTimeout(() => {
        marker.openPopup();
        useAppStore.getState().setUtilityFocus(null);
      }, 650);
    } else {
      useAppStore.getState().setUtilityFocus(null);
    }
    return () => { if (timer) clearTimeout(timer); };
  }, [utilityFocus]);

  // Debug: label tiap titik peta (MAP_NODE_COORDS) + klik untuk baca lat/lon.
  useEffect(() => {
    const map = mapRef.current;
    const group = debugRef.current;
    if (!map || !group) return;
    group.clearLayers();
    if (!debugMode) return;

    const ids = Object.keys(MAP_NODE_COORDS);
    ids.forEach(id => {
      const c = MAP_NODE_COORDS[id];
      const el = document.createElement('div');
      el.style.cssText =
        'display:flex;flex-direction:column;align-items:center;pointer-events:none';
      el.innerHTML =
        `<span style="font:700 10px/1 Inter,system-ui,sans-serif;color:#102C35;background:#FDE047;padding:1px 4px;border-radius:3px;border:1px solid #102C35;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.4)">${id}</span>` +
        `<span style="width:2px;height:10px;background:#102C35"></span>` +
        `<span style="width:7px;height:7px;border-radius:50%;background:#E03131;border:1.5px solid #fff;box-shadow:0 0 0 1px #102C35"></span>`;
      L.marker([c.lat, c.lon], {
        icon: L.divIcon({ className: '', html: el, iconSize: [0, 0], iconAnchor: [0, 28] }),
        interactive: false,
        zIndexOffset: 900,
      }).addTo(group);
    });

    const onMapClick = (e: L.LeafletMouseEvent) => {
      setClicked({ lat: e.latlng.lat, lon: e.latlng.lng });
      L.circleMarker(e.latlng, {
        radius: 5, color: '#102C35', weight: 2, fillColor: '#FDE047', fillOpacity: 1,
      }).addTo(group);
    };
    map.on('click', onMapClick);
    return () => { map.off('click', onMapClick); };
  }, [debugMode]);

  // Rute: mengikuti jalan asli via OSRM (gratis). Fallback: graf jalan OSM
  // lokal (geoRoute), dan garis putus "perkiraan" bila keduanya gagal.
  const [routeSrc, setRouteSrc] = useState<'osrm' | 'lokal' | 'perkiraan'>('osrm');

  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    if (!on(layers, 'lyr-route')) return;

    const from = MAP_NODE_COORDS[routeFrom];
    const to = MAP_NODE_COORDS[routeTo];
    if (!from || !to) return;

    let cancelled = false;
    const layersGroup: L.Layer[] = [];

    const addRoute = (pts: [number, number][], lenM: number, approx: boolean) => {
      // Rute abu putus-putus (rute normal).
      layersGroup.push(L.polyline(pts, {
        color: '#495057', weight: 4, opacity: 0.5, dashArray: '10 8',
      }).addTo(group));

      if (approx) {
        // Fallback tanpa routing: jangan menyamar sebagai jalan asli.
        layersGroup.push(L.polyline(pts, {
          color: '#F59F00', weight: 5, opacity: 0.85, dashArray: '3 8',
        }).addTo(group));
      } else {
        layersGroup.push(L.polyline(pts, { color: '#20C997', weight: 16, opacity: 0.2 }).addTo(group));
        layersGroup.push(L.polyline(pts, { color: '#083D33', weight: 10, opacity: 0.9 }).addTo(group));
        layersGroup.push(L.polyline(pts, { color: '#20C997', weight: 7, opacity: 0.95 }).addTo(group));
        layersGroup.push(L.polyline(pts, {
          color: '#FFFFFF', weight: 2, opacity: 0.9, dashArray: '6 10', className: 'route-dash',
        }).addTo(group));
      }

      // Titik asal (A) & tujuan (B).
      layersGroup.push(L.circleMarker([from.lat, from.lon], {
        radius: 8, color: '#fff', weight: 2.5, fillColor: '#0B6E78', fillOpacity: 1,
      }).bindTooltip(`A · ${MAP_NODES[routeFrom]?.label || routeFrom}`).addTo(group));
      layersGroup.push(L.circleMarker([to.lat, to.lon], {
        radius: 8, color: '#fff', weight: 2.5, fillColor: '#20C997', fillOpacity: 1,
      }).bindTooltip(`B · ${MAP_NODES[routeTo]?.label || routeTo} · ${(lenM / 1000).toFixed(2)} km`).addTo(group));
    };

    const fallbackLocal = () => {
      if (cancelled) return;
      const r = geoRoute({ lat: from.lat, lon: from.lon }, { lat: to.lat, lon: to.lon });
      if (r) {
        setRouteSrc('lokal');
        addRoute(r.pts, r.lenM, false);
      } else {
        // Graf lokal pun terputus: garis lurus, ditandai jelas sebagai perkiraan.
        setRouteSrc('perkiraan');
        addRoute([[from.lat, from.lon], [to.lat, to.lon]], 0, true);
      }
    };

    osrmRoute({ lat: from.lat, lon: from.lon }, { lat: to.lat, lon: to.lon })
      .then(r => {
        if (cancelled) return;
        if (r) {
          setRouteSrc('osrm');
          addRoute(r.pts, r.lenM, false);
        } else {
          fallbackLocal();
        }
      })
      .catch(fallbackLocal);

    return () => {
      cancelled = true;
      layersGroup.forEach(l => l.remove());
    };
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
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-[2px] bg-[#868E96]" /> Offline</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-4 rounded-full bg-[#20C997]" /> Rute</span>
        </div>
      </div>
      {/* Info usia data (sama semantik dengan peta skematik) */}
      <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-lg bg-white/92 px-3 py-2 text-right shadow-md">
        <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-500">Peta satelit</p>
        <p className="text-[10px] text-slate-600">{items.filter(x => x.kind === 'aset').length} aset · {openTasks.length} tugas aktif</p>
        {routeSrc === 'perkiraan' && (
          <p className="mt-1 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">Rute perkiraan — jalan tidak tersambung</p>
        )}
        {routeSrc === 'lokal' && (
          <p className="mt-1 text-[9px] text-slate-400">rute: graf OSM lokal (offline)</p>
        )}
      </div>
      {/* Panel kendala aktif: satu baris per tugas terbuka, klik = pusat & popup */}
      <div className={`absolute right-3 z-[400] w-[248px] rounded-lg bg-white/95 shadow-md ${debugMode ? 'bottom-16' : 'bottom-3'}`}>
        <button
          type="button"
          onClick={() => setPanelOpen(v => !v)}
          aria-expanded={panelOpen}
          className="flex w-full items-center justify-between px-3 py-2 text-left"
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">Kendala aktif ({openTasks.length})</span>
          <span className="text-xs text-slate-400" aria-hidden="true">{panelOpen ? '▾' : '▸'}</span>
        </button>
        {panelOpen && <p className="px-3 pb-1 text-[10px] text-slate-400">Setiap baris = satu masalah. Klik Tindak lanjut untuk memprosesnya.</p>}
        {panelOpen && (openTasks.length === 0 ? (
          <p className="px-3 pb-2 text-[11px] text-slate-500">Semua tugas selesai</p>
        ) : (
          <ul className="max-h-44 overflow-y-auto pb-1">
            {openTasks.map(t => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => useAppStore.getState().setUtilityFocus({ id: t.mapId, lat: t.lat, lon: t.lon, nonce: Date.now() })}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[11px] transition hover:bg-slate-50"
                >
                  <span className="min-w-0 flex-1 truncate font-semibold text-slate-800" title={plainProblem(t)}>{plainProblem(t)}</span>
                  <span className="flex shrink-0 items-center gap-[2px]" role="img" aria-label={`Langkah ${taskStepIndex(t) + 1} dari 5: ${TASK_STEP_LABELS[t.status]}`} title={TASK_STEP_LABELS[t.status]}>
                    {[0, 1, 2, 3, 4].map(i => (
                      <span key={i} className={`h-[6px] w-[6px] rounded-full ${i <= taskStepIndex(t) ? 'bg-slate-800' : 'border border-slate-300 bg-white'}`} />
                    ))}
                  </span>
                  <span className="shrink-0 font-mono text-[9px] text-slate-400">{t.id}</span>
                </button>
              </li>
            ))}
          </ul>
        ))}
      </div>
      {/* Debug mode: koordinat titik yang diklik */}
      {debugMode && (
        <div className="absolute bottom-3 right-3 z-[400] rounded-lg bg-[#102C35]/95 px-3 py-2 font-mono text-[11px] text-teal-100 shadow-lg">
          {clicked
            ? `lat ${clicked.lat.toFixed(6)} · lon ${clicked.lon.toFixed(6)}`
            : 'klik peta untuk membaca koordinat'}
          {clicked && (
            <button
              type="button"
              onClick={() => { if (clicked) void navigator.clipboard?.writeText(`${clicked.lat.toFixed(6)},${clicked.lon.toFixed(6)}`); }}
              className="ml-2 rounded bg-teal-700 px-1.5 py-0.5 text-[9px] font-bold text-white hover:bg-teal-600"
            >
              copy
            </button>
          )}
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Bug, Eye, EyeOff, Layers, MapPin, Route as RouteIcon, Satellite, DraftingCompass, Tag } from 'lucide-react';
import { Badge, Button, SeverityBadge } from '../ui';
import { useAppStore } from '../../store/appStore';
import { SCENARIOS, LAYERS } from '../../constants';
import { ageOf, getIncidentModel } from '../../data/initialData';
import { SvgMap } from './SvgMap';
import { GeoMap } from './GeoMap';
import { RoutePanel } from './RoutePanel';
import { ActiveIncidentsList } from './ActiveIncidentsList';
import { AssetDetailPanel } from './AssetDetailPanel';
import { VerificationQueueCard } from '../incidents/VerificationQueueCard';
import { ALL_MAP_POINTS, LAYER_META, UTILITY_STATUS_COLOR, effectiveStatus, freshnessRecords, giliranHint, isMyTurn, plainProblem, taskStepIndex, TASK_STEP_LABELS, type UtilityTask } from '../../data/utilities';
import { cn, getFlowBadgeClass } from '../../utils/helpers';
import type { SIERItem } from '../../types';

type LayerState = Record<string, boolean>;

export function MapTab() {
  const { activeTab, items, time, selectedId, selectItem, routeFrom, routeTo, addIncident, autoSensor, toggleAutoSensor } = useAppStore();
  const [layers, setLayers] = useState<LayerState>(() => Object.fromEntries(LAYERS.map(layer => [layer.id, layer.defaultOn])));
  // Peta default bersih: status aset (kartu) & rute disembunyikan, ditampilkan saat dipilih
  // dari toolbar atau saat aset/kejadian diklik. Membuat peta tidak penuh teks.
  const [showAssetCards, setShowAssetCards] = useState(false);
  const [showRoute, setShowRoute] = useState(false);
  // Peta riil (satelit Leaflet) vs skema SVG — POC, kode lama tidak diubah.
  const [geoMode, setGeoMode] = useState(false);
  // Fokus dari tab Tugas ("Lihat di peta"): paksa peta riil + nyalakan lapisan titiknya.
  // Adjustment saat render (bukan effect) agar lolos lint & bekerja saat MapTab baru mount.
  const utilityFocus = useAppStore(s => s.utilityFocus);
  const [seenFocusNonce, setSeenFocusNonce] = useState(0);
  if (utilityFocus && utilityFocus.nonce !== seenFocusNonce) {
    setSeenFocusNonce(utilityFocus.nonce);
    setGeoMode(true);
    const pt = ALL_MAP_POINTS.find(p => p.id === utilityFocus.id);
    if (pt) setLayers(prev => ({ ...prev, [pt.layer]: true }));
  }
  // Debug peta riil: label tiap titik + baca koordinat klik.
  const [debugMode, setDebugMode] = useState(false);
  const [labelMode, setLabelMode] = useState(false);
  // Saat sebuah kejadian dipilih, panel detail khusus kejadian tampil di atas status aset.
  const [focusInc, setFocusInc] = useState<string | null>(null);

  // Memoized: identitas objek stabil antar tick jam simulasi, agar GeoMap
  // tidak me-rebuild layer (dan menutup popup) setiap detik.
  const effectiveLayers: LayerState = useMemo(() => ({
    ...layers,
    'Kartu status SIER09': layers['Kartu status SIER09'] !== false && showAssetCards,
    'lyr-route': layers['lyr-route'] !== false && (showRoute || !!selectedId),
  }), [layers, showAssetCards, showRoute, selectedId]);

  if (activeTab !== 't-peta') return null;

  const onMapClick = (id: string | null) => {
    selectItem(id);
    const hit = id ? items.find(item => item.id === id) : undefined;
    setFocusInc(hit && hit.kind === 'inc' ? hit.id : null);
    if (id) {
      setShowAssetCards(true);
      setShowRoute(true);
    }
  };

  const focusItem = focusInc ? items.find(item => item.id === focusInc) : undefined;

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 pb-8">
      <section className="relative overflow-hidden rounded-2xl bg-[#102C35] px-6 py-5 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -right-14 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-teal-100/10 text-teal-200"><MapPin className="h-5 w-5" /></span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-100">Peta &amp; kejadian</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.7rem]">Kondisi kawasan &amp; respons ruas</h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">Klik ikon kejadian atau aset pada peta untuk melihat detail, dampak ruas, dan rute alternatif.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-3">
          <MapToolbar
            layers={layers}
            setLayers={setLayers}
            showAssetCards={showAssetCards}
            setShowAssetCards={setShowAssetCards}
            showRoute={showRoute}
            setShowRoute={setShowRoute}
            geoMode={geoMode}
            setGeoMode={setGeoMode}
            debugMode={debugMode}
            setDebugMode={setDebugMode}
            labelMode={labelMode}
            setLabelMode={setLabelMode}
          />
          <MapStage focusItem={focusItem} geoMode={geoMode}>
            {geoMode ? (
              <GeoMap items={items} time={time} selectedId={selectedId} selectItem={onMapClick} layers={effectiveLayers} routeFrom={routeFrom} routeTo={routeTo} debugMode={debugMode} labelMode={labelMode} />
            ) : (
              <SvgMap items={items} time={time} selectedId={selectedId} selectItem={onMapClick} layers={effectiveLayers} routeFrom={routeFrom} routeTo={routeTo} />
            )}
          </MapStage>
          {!geoMode && <MapLegend />}
        </div>

        <div className="min-w-0 space-y-3">
          {focusItem ? (
            <SelectedIncidentCard item={focusItem} time={time} onClose={() => { setFocusInc(null); selectItem(null); }} />
          ) : (
            <RailAccordion title="Ringkasan" defaultOpen>
              <SummaryCard />
            </RailAccordion>
          )}
          <RailAccordion title="Kendala aktif" defaultOpen>
            <RailTasksList />
          </RailAccordion>
          <RailAccordion title="Picu kejadian simulasi">
            <ScenarioTriggerPanel addIncident={addIncident} autoSensor={autoSensor} toggleAutoSensor={toggleAutoSensor} />
          </RailAccordion>
          <RailAccordion title="Insiden simulasi (arsip)">
            <ActiveIncidentsList onSelectIncident={id => { setFocusInc(id); }} />
            <VerificationQueueCard />
          </RailAccordion>
          <AssetDetailPanel />
          <RoutePanel />
        </div>
      </div>
    </div>
  );
}

// ===== Bingkai peta =====
function MapStage({ children, focusItem, geoMode }: { children: React.ReactNode; focusItem?: SIERItem; geoMode?: boolean }) {
  return (
    <div className="relative isolate overflow-hidden rounded-xl border border-slate-200 shadow-[0_16px_40px_-28px_rgba(11,47,54,0.55)]">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Peta kawasan SIER
        </span>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
          {focusItem?.kind === 'inc' ? `${SCENARIOS[focusItem.type]?.judul ?? 'Kejadian'} dipilih` : geoMode ? 'Citra satelit · Esri World Imagery' : 'Skema arsip prototipe · tidak berskala'}
        </span>
      </div>
      <div className={geoMode ? 'bg-[#0D2630]' : 'map-wrap bg-[#DFE9E4]'}>{children}</div>
    </div>
  );
}

// ===== Kejadian terpilih (panel ringkas di atas) =====
function SelectedIncidentCard({ item, time, onClose }: { item: SIERItem; time: number; onClose: () => void }) {
  const cfg = item.kind === 'inc' ? SCENARIOS[item.type] : null;
  const model = item.kind === 'inc' ? getIncidentModel(item, time) : null;
  if (!cfg || !model) return null;

  return (
    <article className="overflow-hidden rounded-xl border border-teal-300 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.06)] ring-1 ring-teal-200/60">
      <div className="flex items-start justify-between gap-3 border-b border-teal-100 bg-teal-50/60 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-700">Kejadian terpilih</p>
          <h3 className="mt-0.5 truncate text-sm font-semibold text-slate-900"><span aria-hidden="true">{cfg.ic}</span> {cfg.judul}</h3>
          <p className="text-[11px] text-slate-500">{cfg.lok}</p>
        </div>
        <button onClick={onClose} className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-white hover:text-slate-800" aria-label="Tutup kejadian terpilih">Tutup</button>
      </div>
      <dl className="grid grid-cols-3 gap-2 p-4">
        <div className="rounded-lg bg-slate-50 px-2 py-2 text-center">
          <dt className="text-[10px] text-slate-500">Keparahan</dt>
          <dd className="mt-1"><SeverityBadge level={model.lv} size="sm" /></dd>
        </div>
        <div className="rounded-lg bg-slate-50 px-2 py-2 text-center">
          <dt className="text-[10px] text-slate-500">Keyakinan</dt>
          <dd className="mt-1 text-sm font-bold tabular-nums text-slate-900">{Math.round((item.kind === 'inc' ? (item.conf || 0) : 0) * 100)}%</dd>
        </div>
        <div className="rounded-lg bg-slate-50 px-2 py-2 text-center">
          <dt className="text-[10px] text-slate-500">Data</dt>
          <dd className="mt-1 text-sm font-bold tabular-nums text-slate-900">{ageOf(item, time)} mnt</dd>
        </div>
      </dl>
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5">
        <Badge variant={getFlowBadgeClass(item.flow) as never} size="sm">{item.flow}</Badge>
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500"><RouteIcon className="h-3 w-3" /> rute diarahkan ke {cfg.dest}</span>
      </div>
    </article>
  );
}

// ===== Ringkasan & daftar tugas (satu sumber dengan badge/panel peta) =====
function RailAccordion({ title, defaultOpen = false, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <details open={defaultOpen} className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="text-slate-400 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="border-t border-slate-100">{children}</div>
    </details>
  );
}

// Tiga angka dengan sumber tunggal yang sama dengan peta & Laporan.
function SummaryCard() {
  const utilityTasks = useAppStore(s => s.utilityTasks);
  const tugasAktif = utilityTasks.filter(t => t.status !== 'Selesai').length;
  const asetBermasalah = ALL_MAP_POINTS.filter(p => effectiveStatus(p, utilityTasks) !== 'Normal').length;
  const stale = freshnessRecords().filter(r => r.ageMin > 15).length;

  return (
    <div className="grid grid-cols-3 gap-2 p-3">
      <div className="rounded-lg bg-teal-50/80 px-3 py-2 text-center ring-1 ring-teal-200/70">
        <p className="text-[10px] font-semibold text-teal-800">Tugas aktif</p>
        <p className="mt-0.5 text-2xl font-bold tabular-nums text-teal-900">{tugasAktif}</p>
      </div>
      <MiniMetric label="Titik bermasalah" value={`${asetBermasalah} dari ${ALL_MAP_POINTS.length} titik`} tone={asetBermasalah ? 'amber' : 'green'} />
      <MiniMetric label="Data >15 mnt" value={String(stale)} tone={stale ? 'amber' : 'green'} />
    </div>
  );
}

// Indikator 5 langkah: titik terisi vs kosong (terbaca tanpa warna), tooltip = langkah kini.
function StepDots({ task }: { task: UtilityTask }) {
  const idx = taskStepIndex(task);
  return (
    <span className="flex shrink-0 items-center gap-[3px]" role="img" aria-label={`Langkah ${idx + 1} dari 5: ${TASK_STEP_LABELS[task.status]}`} title={TASK_STEP_LABELS[task.status]}>
      {[0, 1, 2, 3, 4].map(i => (
        <span key={i} className={`h-2 w-2 rounded-full ${i <= idx ? 'bg-slate-800' : 'border border-slate-300 bg-white'}`} />
      ))}
    </span>
  );
}

// Daftar task terbuka yang sama dengan panel "Kendala aktif" di peta.
// Baris: satu kalimat masalah + giliran; aksi utama ke tab Tugas (highlight).
function RailTasksList() {
  const utilityTasks = useAppStore(s => s.utilityTasks);
  const setUtilityFocus = useAppStore(s => s.setUtilityFocus);
  const showUtilityTask = useAppStore(s => s.showUtilityTask);
  const role = useAppStore(s => s.user?.role);
  const open = utilityTasks.filter(t => t.status !== 'Selesai');
  if (!open.length) return <p className="px-4 py-4 text-xs text-slate-500">Semua tugas selesai.</p>;
  return (
    <>
    <p className="border-b border-slate-100 px-4 py-2 text-[11px] text-slate-500">Setiap baris = satu masalah. Klik Tindak lanjut untuk memprosesnya.</p>
    <ul className="divide-y divide-slate-100">
      {open.map(t => {
        const myTurn = isMyTurn(t, role);
        return (
          <li key={t.id} className="flex items-center gap-2 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-800" title={plainProblem(t)}>{plainProblem(t)}</p>
              <p className="truncate text-[10px] text-slate-400" title={`${t.id} · ${giliranHint(t)}`}>
                {giliranHint(t)} · <span className="font-mono">{t.id}</span>
              </p>
            </div>
            <StepDots task={t} />
            <Button
              size="sm"
              variant={myTurn ? 'primary' : 'secondary'}
              className="shrink-0"
              title={myTurn ? 'Buka tugas ini di tab Tugas PIC' : `Buka tugas ini (lihat saja) — ${giliranHint(t)}`}
              onClick={() => showUtilityTask(t.id)}
            >
              {myTurn ? 'Tindak lanjut' : 'Lihat'}
            </Button>
            <button
              type="button"
              aria-label={`Lihat di peta: ${plainProblem(t)}`}
              title="Lihat di peta"
              onClick={() => setUtilityFocus({ id: t.mapId, lat: t.lat, lon: t.lon, nonce: Date.now() })}
              className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700"
            >
              <MapPin className="h-3.5 w-3.5" />
            </button>
          </li>
        );
      })}
    </ul>
    </>
  );
}

// ===== Toolbar peta + lapisan =====
function MapToolbar({
  layers, setLayers, showAssetCards, setShowAssetCards, showRoute, setShowRoute, geoMode, setGeoMode, debugMode, setDebugMode, labelMode, setLabelMode,
}: {
  layers: LayerState;
  setLayers: (value: LayerState) => void;
  showAssetCards: boolean;
  setShowAssetCards: (value: boolean) => void;
  showRoute: boolean;
  setShowRoute: (value: boolean) => void;
  geoMode: boolean;
  setGeoMode: (value: boolean) => void;
  debugMode: boolean;
  setDebugMode: (value: boolean) => void;
  labelMode: boolean;
  setLabelMode: (value: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  // Tombol status aset & rute memakai state sendiri; sisanya dari LAYERS.
  const toggleDefs = [
    { id: 'Bangunan', label: 'Industri', color: LAYER_META.Bangunan.color },
    { id: 'Air', label: 'Air', color: LAYER_META.Air.color },
    { id: 'Listrik', label: 'Listrik', color: LAYER_META.Listrik.color },
    { id: 'IPAL K-05', label: 'IPAL', color: LAYER_META['IPAL K-05'].color },
    { id: 'PJU', label: 'PJU', color: LAYER_META.PJU.color },
    { id: 'CCTV', label: 'CCTV', color: LAYER_META.CCTV.color },
    { id: 'lyr-traffic', label: 'Status jalan', color: '#2F9E44' },
    { id: 'lyr-inc', label: 'Kejadian', color: '#E8590C' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
          open ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
        )}
        aria-expanded={open}
      >
        <Layers className="h-3.5 w-3.5" /> Lapisan peta
      </button>
      <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden="true" />
      {/* Toggle peta satelit riil ⇄ skema (POC) */}
      <div className="inline-flex overflow-hidden rounded-lg border border-slate-200" role="group" aria-label="Mode peta">
        <button
          type="button"
          onClick={() => setGeoMode(true)}
          aria-pressed={geoMode}
          className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold transition',
            geoMode ? 'bg-teal-700 text-white' : 'bg-white text-slate-600 hover:bg-slate-50',
          )}
        >
          <Satellite className="h-3.5 w-3.5" /> Peta riil
        </button>
        <button
          type="button"
          onClick={() => setGeoMode(false)}
          aria-pressed={!geoMode}
          className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold transition',
            !geoMode ? 'bg-teal-700 text-white' : 'bg-white text-slate-600 hover:bg-slate-50',
          )}
        >
          <DraftingCompass className="h-3.5 w-3.5" /> Skema
        </button>
      </div>
      <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden="true" />
      <ToggleChip active={showAssetCards} onClick={() => setShowAssetCards(!showAssetCards)} icon={showAssetCards ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />} label="Status aset" />
      <ToggleChip active={showRoute} onClick={() => setShowRoute(!showRoute)} icon={<RouteIcon className="h-3.5 w-3.5" />} label="Rute" />
      {/* Debug: label titik + baca koordinat klik (untuk kalibrasi marker) */}
      {geoMode && (
        <>
          <ToggleChip small active={debugMode} onClick={() => setDebugMode(!debugMode)} icon={<Bug className="h-3.5 w-3.5" />} label="Debug" />
          <ToggleChip small active={labelMode} onClick={() => setLabelMode(!labelMode)} icon={<Tag className="h-3.5 w-3.5" />} label="Label" />
        </>
      )}
      <span className="ml-auto hidden text-[11px] text-slate-400 sm:block">Klik ikon kejadian atau aset untuk detail</span>
      {open && (
        <div className="mt-1 flex w-full flex-wrap gap-1.5 border-t border-slate-100 pt-2">
          {toggleDefs.map(layer => (
            <label key={layer.id} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-2 py-0.5 text-[11px] text-slate-700 transition hover:bg-slate-50">
              <input type="checkbox" checked={layers[layer.id] !== false} onChange={event => setLayers({ ...layers, [layer.id]: event.target.checked })} className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700" />
              <span className="h-2 w-2 rounded-full" style={{ background: layer.color }} />
              {layer.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function ToggleChip({ active, onClick, icon, label, small = false }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; small?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border font-semibold transition',
        small ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs',
        active ? 'border-teal-300 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-800',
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
  { label: 'Industri', swatch: <span className="h-3 w-3 rounded-full border-2" style={{ background: LAYER_META.Bangunan.color, borderColor: UTILITY_STATUS_COLOR.Normal }} /> },
  { label: 'Air', swatch: <span className="h-3 w-3 rounded-full border-2" style={{ background: LAYER_META.Air.color, borderColor: UTILITY_STATUS_COLOR.Normal }} /> },
  { label: 'Listrik', swatch: <span className="h-3 w-3 rounded-full border-2" style={{ background: LAYER_META.Listrik.color, borderColor: UTILITY_STATUS_COLOR.Normal }} /> },
  { label: 'IPAL', swatch: <span className="h-3 w-3 rounded-full border-2" style={{ background: LAYER_META['IPAL K-05'].color, borderColor: UTILITY_STATUS_COLOR.Normal }} /> },
  { label: 'PJU', swatch: <span className="h-3 w-3 rounded-full border-2" style={{ background: LAYER_META.PJU.color, borderColor: UTILITY_STATUS_COLOR.Normal }} /> },
  { label: 'CCTV', swatch: <span className="h-3 w-3 rounded-full border-2" style={{ background: LAYER_META.CCTV.color, borderColor: UTILITY_STATUS_COLOR.Normal }} /> },
  { label: 'Gangguan/padam', swatch: <span className="h-3 w-3 rounded-full border-2 border-[#D9480F] bg-white" /> },
];

function MapLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2">
      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Legenda</span>
      {LEGEND.map(entry => (
        <span key={entry.label} className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
          {entry.swatch}
          {entry.label}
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
    { id: 'banjir', ic: '🌊', label: 'Banjir Jl. 1', where: 'K-11', color: 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100' },
    { id: 'kecelakaan', ic: '🚧', label: 'Kecelakaan', where: 'simpang K-06', color: 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100' },
    { id: 'kemacetan', ic: '🚗', label: 'Kemacetan', where: 'Jl. utama', color: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100' },
    { id: 'kebakaran', ic: '🔥', label: 'Kebakaran', where: 'K-08', color: 'border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100' },
  ];

  return (
    <div>
      <p className="px-4 pt-3 text-[11px] text-slate-500">Uji alur respons tanpa menunggu kejadian nyata</p>
      <div className="grid grid-cols-2 gap-2 p-3">
        {scenarios.map(scenario => (
          <Button key={scenario.id} variant="secondary" className={cn('h-auto flex-col items-start gap-0.5 px-2.5 py-2 text-left', scenario.color)} onClick={() => addIncident(scenario.id as keyof typeof SCENARIOS)}>
            <span className="text-[13px] font-semibold leading-tight">{scenario.ic} {scenario.label}</span>
            <span className="text-[10px] font-normal opacity-75">{scenario.where}</span>
          </Button>
        ))}
      </div>
      <label className="flex cursor-pointer items-start gap-2 border-t border-slate-100 px-4 py-3">
        <input type="checkbox" checked={autoSensor} onChange={event => toggleAutoSensor(event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700" />
        <span>
          <span className="block text-xs font-medium text-slate-800">Pembaruan otomatis sensor</span>
          <span className="block text-[11px] leading-snug text-slate-500">{autoSensor ? 'Aktif — data diperbarui tiap 5 menit.' : 'Mati — data usang terus bertambah.'}</span>
        </span>
      </label>
    </div>
  );
}

function MiniMetric({ label, value, tone }: { label: string; value: string; tone: 'red' | 'amber' | 'green' }) {
  const toneClass = tone === 'red' ? 'text-rose-700' : tone === 'amber' ? 'text-amber-700' : 'text-emerald-700';
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
      <p className={cn('text-base font-semibold tabular-nums', toneClass)}>{value}</p>
      <p className="text-[10px] leading-tight text-slate-500">{label}</p>
    </div>
  );
}

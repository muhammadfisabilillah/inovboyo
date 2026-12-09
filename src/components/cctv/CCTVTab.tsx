import { useAppStore } from '../../store/appStore';
import { cn } from '../../utils/helpers';
import { CAMERA_FEEDS } from '../../constants';
import { activeIncidentFor, getIncidentModel, formatTime } from '../../data/initialData';
import { drawFeed } from '../../utils/feedRenderer';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Cctv, CircleDot, Moon, Radio, Sun, Video, Activity, ScanLine } from 'lucide-react';

export function CCTVTab() {
  const { activeTab, cameraIRMode, globalIRMode, setGlobalIR, toggleCameraIR, kbSent, detectionsCount, eventsCount, detectionLogs, incrementStats, addDetectionLog } = useAppStore();
  const canvasRefs = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const feedTimeRef = useRef(0);
  const [filter, setFilter] = useState<'all' | 'cctv' | 'dash'>('all');

  // Animasi feed ±10 fps (sama dengan prototipe: 0.1 per 100 ms), bukan tiap frame layar.
  useEffect(() => {
    if (activeTab !== 't-cctv') return;
    const interval = setInterval(() => {
      feedTimeRef.current += 0.1;
      const { items, time, cameraIRMode: irMap, globalIRMode: globalIR } = useAppStore.getState();
      canvasRefs.current.forEach((canvas, id) => {
        const ctx = canvas.getContext('2d');
        const feed = CAMERA_FEEDS.find(f => f.id === id);
        if (ctx && feed) drawFeed(ctx, feed, feedTimeRef.current, irMap[id] || globalIR, { items, time });
      });
    }, 100);
    return () => clearInterval(interval);
  }, [activeTab]);

  // Simulasi inferensi edge → log kejadian MQTT dan statistik.
  useEffect(() => {
    if (activeTab !== 't-cctv') return;
    const interval = setInterval(() => {
      const state = useAppStore.getState();
      const feed = CAMERA_FEEDS[Math.floor(Math.random() * CAMERA_FEEDS.length)];
      if (feed.asset) {
        const asset = state.items.find(x => x.kind === 'aset' && x.lok === feed.asset);
        if (asset && asset.kind === 'aset' && asset.status !== 'Normal') return;
      }
      const inc = feed.inc ? activeIncidentFor(state.items, feed.inc) : undefined;
      const kelas = inc
        ? inc.type === 'banjir' ? 'genangan'
          : inc.type === 'kebakaran' ? 'fire'
            : inc.type === 'kemacetan' ? 'kemacetan'
              : 'accident'
        : ['car', 'truck', 'person', 'motorcycle'][Math.floor(Math.random() * 4)];
      addDetectionLog({
        cam: feed.id,
        kelas,
        severity: inc ? getIncidentModel(inc, state.time).lv : null,
        conf: +(0.8 + Math.random() * 0.15).toFixed(2),
        bbox: [Math.floor(Math.random() * 400), Math.floor(Math.random() * 200), 80, 50],
        mode: (state.cameraIRMode[feed.id] || state.globalIRMode) ? 'IR' : 'day',
        t: formatTime(state.time),
      });
      incrementStats('det', inc ? 1 : 2);
      incrementStats('kb', 0.9);
    }, 1600);
    return () => clearInterval(interval);
  }, [activeTab, addDetectionLog, incrementStats]);

  const feeds = useMemo(() => CAMERA_FEEDS.filter(feed => {
    if (filter === 'dash') return Boolean(feed.dash);
    if (filter === 'cctv') return !feed.dash;
    return true;
  }), [filter]);

  if (activeTab !== 't-cctv') return null;

  return (
    <div className="mx-auto max-w-[1480px] space-y-5 pb-8">
      <section className="relative overflow-hidden rounded-2xl bg-[#102C35] px-6 py-6 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/20 bg-teal-100/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-teal-100">
              <ScanLine className="h-3.5 w-3.5" /> CCTV & dashcam AI
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Pengawasan kawasan</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">Video diproses YOLO di perangkat edge di lokasi; yang dikirim ke DASHCAM hanya data kejadian (jenis, lokasi, waktu, keyakinan, keparahan) beserta satu cuplikan.</p>
          </div>
          <div className="grid flex-shrink-0 grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2"><p className="text-lg font-semibold">{CAMERA_FEEDS.length}</p><p className="text-[10px] text-slate-400">Kamera</p></div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2"><p className="text-lg font-semibold">{detectionsCount}</p><p className="text-[10px] text-slate-400">Deteksi</p></div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2"><p className="text-lg font-semibold">{eventsCount}</p><p className="text-[10px] text-slate-400">Kejadian</p></div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><Radio className="h-4 w-4 text-emerald-600" /><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Siaran langsung simulasi</div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-0.5">
            {([['all', 'Semua', Camera], ['cctv', 'CCTV', Cctv], ['dash', 'Dashcam', Video]] as const).map(([key, label, Icon]) => (
              <button key={key} onClick={() => setFilter(key)} className={cn('inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition', filter === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}><Icon className="h-3.5 w-3.5" />{label}</button>
            ))}
          </div>
          <div className="flex rounded-lg bg-slate-100 p-0.5">
            <button onClick={() => setGlobalIR(false)} className={cn('inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition', !globalIRMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}><Sun className="h-3.5 w-3.5" />Siang</button>
            <button onClick={() => setGlobalIR(true)} className={cn('inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition', globalIRMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}><Moon className="h-3.5 w-3.5" />IR</button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(360px,0.85fr)] xl:items-start">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {feeds.map(feed => (
            <div key={feed.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
              <div className="relative bg-slate-950">
                <canvas ref={el => { if (el) canvasRefs.current.set(feed.id, el); else canvasRefs.current.delete(feed.id); }} width={640} height={360} className="block h-auto w-full" role="img" aria-label={`Tayangan ${feed.name}`} />
                <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-md bg-black/55 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur"><span className="h-1.5 w-1.5 rounded-full bg-rose-400" />LIVE</span>
                <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-black/55 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur">{cameraIRMode[feed.id] ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}{cameraIRMode[feed.id] ? 'IR' : 'Siang'}</span>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-slate-100 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{feed.name}</p>
                  <p className="truncate text-xs text-slate-500">{feed.sub}</p>
                </div>
                <div className="flex flex-shrink-0 rounded-lg bg-slate-100 p-0.5">
                  <button type="button" onClick={() => toggleCameraIR(feed.id, false)} className={cn('px-2 py-1 text-[11px] font-semibold transition', !cameraIRMode[feed.id] ? 'rounded-md bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>Siang</button>
                  <button type="button" onClick={() => toggleCameraIR(feed.id, true)} className={cn('px-2 py-1 text-[11px] font-semibold transition', cameraIRMode[feed.id] ? 'rounded-md bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>IR</button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
            <div className="flex items-center gap-2"><Activity className="h-4 w-4 text-teal-700" /><h2 className="text-sm font-semibold text-slate-900">Ringkasan inferensi edge</h2></div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                ['10', 'fps analisis / kamera', 'neutral'],
                ['0', 'token LLM terpakai', 'good'],
                [kbSent.toFixed(1), 'KB data kejadian terkirim', 'neutral'],
                [String(detectionsCount), 'objek terdeteksi', 'blue'],
                [String(eventsCount), 'kejadian dilaporkan', 'amber'],
                [String(CAMERA_FEEDS.length), 'sumber video', 'neutral'],
              ].map(([value, label, tone]) => (
                <div key={String(label)} className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                  <b className={cn('block text-lg font-semibold tabular-nums', tone === 'good' ? 'text-emerald-700' : tone === 'blue' ? 'text-sky-700' : tone === 'amber' ? 'text-amber-700' : 'text-slate-900')}>{value}</b>
                  <span className="text-[10px] leading-tight text-slate-500">{label}</span>
                </div>
              ))}
            </div>
          </article>

          <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3"><div className="flex items-center gap-2"><ScanLine className="h-4 w-4 text-teal-700" /><h2 className="text-sm font-semibold text-slate-900">Aliran data kejadian</h2></div><span className="text-[10px] font-medium text-slate-400">MQTT → DASHCAM</span></div>
            <div className="max-h-[420px] overflow-auto">
              {detectionLogs.length === 0 ? <div className="flex flex-col items-center gap-1 px-4 py-10 text-center"><CircleDot className="h-5 w-5 text-slate-300" /><p className="text-xs text-slate-500">Menunggu data inferensi...</p></div> : detectionLogs.map((log, index) => (
                <div key={index} className={cn('border-b border-slate-50 px-4 py-2.5 last:border-0', log.severity ? 'bg-rose-50/60' : '')}>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex min-w-0 items-center gap-1.5 font-medium text-slate-700"><span className={cn('h-1.5 w-1.5 flex-shrink-0 rounded-full', log.severity ? 'bg-rose-500' : 'bg-emerald-500')} /><span className="truncate">{log.kelas}</span></span>
                    <span className="flex-shrink-0 font-mono text-[10px] text-slate-400">{log.t}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500"><span className="truncate">{log.cam}</span><span>·</span><span>{log.mode === 'IR' ? 'IR' : 'Siang'}</span><span>·</span><span>{Math.round(log.conf * 100)}%</span>{log.severity && <span className="ml-auto rounded-full bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-700">{log.severity}</span>}</div>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
import { useAppStore } from '../../store/appStore';
import { Card, CardHeader } from '../ui';
import { cn } from '../../utils/helpers';
import { CAMERA_FEEDS } from '../../constants';
import { activeIncidentFor, getIncidentModel, formatTime } from '../../data/initialData';
import { drawFeed } from '../../utils/feedRenderer';
import { useEffect, useRef } from 'react';

export function CCTVTab() {
  const { activeTab, cameraIRMode, globalIRMode, setGlobalIR, toggleCameraIR, kbSent, detectionsCount, eventsCount, detectionLogs, incrementStats, addDetectionLog } = useAppStore();
  const canvasRefs = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const feedTimeRef = useRef(0);

  // Animasi feed: gambar langsung ke canvas tanpa memicu render React tiap frame.
  useEffect(() => {
    if (activeTab !== 't-cctv') return;
    let rafId: number;
    const animate = () => {
      feedTimeRef.current += 0.1;
      const { items, time, cameraIRMode: irMap, globalIRMode: globalIR } = useAppStore.getState();
      canvasRefs.current.forEach((canvas, id) => {
        const ctx = canvas.getContext('2d');
        const feed = CAMERA_FEEDS.find(f => f.id === id);
        if (ctx && feed) drawFeed(ctx, feed, feedTimeRef.current, irMap[id] || globalIR, { items, time });
      });
      rafId = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(rafId);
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

  if (activeTab !== 't-cctv') return null;

  return (
    <div className="space-y-4">
      {/* Global IR Toggle */}
      <Card className="flex items-center gap-4 flex-wrap">
        <CardHeader title="Mode semua kamera:" />
        <div className="flex border border-sier-border rounded-lg overflow-hidden">
          <button
            onClick={() => setGlobalIR(false)}
            className={cn('px-3 py-1.5 text-xs font-semibold transition-colors', !globalIRMode ? 'bg-sier-teal text-white' : 'bg-white text-sier-dark hover:bg-sier-card')}
          >
            Siang
          </button>
          <button
            onClick={() => setGlobalIR(true)}
            className={cn('px-3 py-1.5 text-xs font-semibold transition-colors', globalIRMode ? 'bg-sier-teal text-white' : 'bg-white text-sier-dark hover:bg-sier-card')}
          >
            Inframerah (IR)
          </button>
        </div>
        <span className="text-xs text-sier-gray ml-4">
          Video diproses YOLO di perangkat edge di lokasi; yang dikirim ke DASHCAM hanya data kejadian (jenis, lokasi, waktu, keyakinan, keparahan) + 1 cuplikan.
        </span>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 items-start">
        <div className="space-y-4">
          {/* Feeds Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CAMERA_FEEDS.map(feed => (
              <div key={feed.id} className="overflow-hidden rounded-lg border border-[#2F3E4D] bg-sier-dark text-[#E9ECEF] flex flex-col">
                <canvas
                  ref={el => { if (el) canvasRefs.current.set(feed.id, el); else canvasRefs.current.delete(feed.id); }}
                  width={640}
                  height={360}
                  className="w-full h-auto block"
                  role="img"
                  aria-label={`Tayangan ${feed.name}`}
                />
                <div className="p-3 flex items-center justify-between border-t border-[#2F3E4D]">
                  <div>
                    <p className="font-medium text-[#E9ECEF] text-sm">{feed.name}</p>
                    <p className="text-xs text-[#ADB5BD]">{feed.sub}</p>
                  </div>
                  <div className="flex border border-[#2F3E4D] rounded overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleCameraIR(feed.id, false)}
                      className={cn(
                        'px-2 py-1 text-[11px] font-semibold transition-colors',
                        !cameraIRMode[feed.id] ? 'bg-sier-tealLight text-sier-dark' : 'bg-[#1E2B38] text-sier-gray hover:text-white'
                      )}
                    >
                      Siang
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCameraIR(feed.id, true)}
                      className={cn(
                        'px-2 py-1 text-[11px] font-semibold transition-colors',
                        cameraIRMode[feed.id] ? 'bg-sier-tealLight text-sier-dark' : 'bg-[#1E2B38] text-sier-gray hover:text-white'
                      )}
                    >
                      IR
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {/* Stats */}
          <Card>
            <CardHeader title="Ringkasan inferensi edge" />
            <div className="grid grid-cols-3 gap-2">
              {[
                ['10', 'fps analisis / kamera'],
                ['0', 'token LLM terpakai'],
                [kbSent.toFixed(1), 'KB data kejadian terkirim'],
                [String(detectionsCount), 'objek terdeteksi'],
                [String(eventsCount), 'kejadian dilaporkan'],
                [String(CAMERA_FEEDS.length), 'sumber video'],
              ].map(([value, label]) => (
                <div key={label} className="p-2 bg-sier-card rounded-lg">
                  <b className="block text-lg text-sier-dark">{value}</b>
                  <span className="text-[10px] text-sier-gray leading-tight">{label}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* AI Log */}
          <Card>
            <CardHeader title="Aliran data kejadian (MQTT → DASHCAM)" />
            <div className="font-mono text-[11px] bg-sier-dark text-green-300 rounded-lg p-3 h-[420px] overflow-auto whitespace-pre-wrap">
              {detectionLogs.length === 0 ? 'Menunggu data...' : detectionLogs.map((log, i) => (
                <div key={i} className={cn('border-b border-white/5 py-0.5', log.severity ? 'text-[#FFA8A8]' : log.mode === 'IR' ? 'text-amber-300' : '')}>
                  {JSON.stringify(log)}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

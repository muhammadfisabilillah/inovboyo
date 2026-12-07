import { useAppStore } from '../../store/appStore';
import { Card, CardHeader, Badge, Button } from '../ui';
import { cn, formatNumber, formatPercent } from '../../utils/helpers';
import { CAMERA_FEEDS } from '../../constants';
import { useMemo, useEffect, useRef, useState } from 'react';

export function CCTVTab() {
  const { activeTab, cameraIRMode, globalIRMode, setGlobalIR, toggleCameraIR, kbSent, detectionsCount, eventsCount, detectionLogs, incrementStats } = useAppStore();
  const [feedTime, setFeedTime] = useState(0);
  const canvasRefs = useRef<Map<string, HTMLCanvasElement>>(new Map());
  
  if (activeTab !== 't-cctv') return null;

  // Animation loop
  useEffect(() => {
    let rafId: number;
    const animate = () => {
      setFeedTime(t => t + 0.1);
      rafId = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Tarik frame kanvas ke canvas (feed simulasi)
  useEffect(() => {
    canvasRefs.current.forEach((canvas, id) => {
      const ctx = canvas.getContext('2d');
      const feed = CAMERA_FEEDS.find(f => f.id === id);
      if (ctx && feed) renderFeed(ctx, feed, feedTime, cameraIRMode[id] || globalIRMode);
    });
  }, [feedTime, globalIRMode, cameraIRMode]);

  // Simulate detection logs
  useEffect(() => {
    const interval = setInterval(() => {
      const feed = CAMERA_FEEDS[Math.floor(Math.random() * CAMERA_FEEDS.length)];
      incrementStats('det', 1);
      incrementStats('kb', 0.9);
    }, 1600);
    return () => clearInterval(interval);
  }, [incrementStats]);

  const renderFeed = (ctx: CanvasRenderingContext2D, feed: typeof CAMERA_FEEDS[0], t: number, ir: boolean) => {
    const W = 640, H = 360;
    const p = ir ? {
      bg: '#202020', grass: '#2a2a2a', road: '#3b3b3b', lane: '#8a8a8a', side: '#474747',
      bld: '#343434', bld2: '#2c2c2c', win: '#4a4a4a', sky: '#151515',
      car: ['#d6d6d6', '#c4c4c4', '#e4e4e4', '#bcbcbc', '#cfcfcf'],
      hot: '#ffffff', person: '#f4f4f4', water: '#141414', waterHi: '#2b2b2b',
      fire: '#ffffff', fire2: '#f1f1f1', smoke: '#5c5c5c', box: '#39FF14', alert: '#FF4D4D'
    } : {
      bg: '#9FB98A', grass: '#8DB86B', road: '#6C7178', lane: '#F1F3F5', side: '#B5B0A6',
      bld: '#C9CED6', bld2: '#AEB5BF', win: '#6F7E8C', sky: '#BFD7EA',
      car: ['#E03131', '#1C7ED6', '#F1F3F5', '#495057', '#F59F00'],
      hot: '#FFD43B', person: '#343A40', water: '#7E8B83', waterHi: '#B7C7C0',
      fire: '#FF922B', fire2: '#FFD43B', smoke: '#868E96', box: '#40C057', alert: '#FA5252'
    };

    const drawRect = (x: number, y: number, w: number, h: number, color?: string) => {
      if (color) ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };

    const drawCar = (x: number, y: number, w: number, h: number, color: string, angle = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(-w/2, -h/2, w, h, Math.min(w,h)*0.25);
      ctx.fill();
      ctx.fillStyle = ir ? '#8a8a8a' : 'rgba(30,40,50,.55)';
      ctx.fillRect(-w*0.32, -h*0.38, w*0.64, h*0.3);
      if (ir) {
        ctx.fillStyle = '#fff';
        ctx.globalAlpha = 0.9;
        ctx.fillRect(-w*0.45, h*0.15, w*0.25, h*0.25);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    };

    const drawBox = (x: number, y: number, w: number, h: number, label: string, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, w, h);
      ctx.font = '600 13px Inter,Arial';
      const tw = ctx.measureText(label).width + 10;
      ctx.fillStyle = color;
      ctx.fillRect(x, y - 18, tw, 18);
      ctx.fillStyle = '#0b0b0b';
      ctx.fillText(label, x + 5, y - 5);
    };

    const drawHUD = () => {
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(0, 0, W, 26);
      ctx.fillStyle = '#fff';
      ctx.font = '600 13px ui-monospace,Consolas,monospace';
      ctx.fillText(`${feed.id}  ${new Date().toLocaleTimeString('id-ID', { hour12: false })}`, 8, 18);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#63E6BE';
      ctx.fillText(`● YOLO edge${ir ? '  ·  IR' : ''}`, W - 8, 18);
      ctx.textAlign = 'left';
      if (ir) {
        ctx.fillStyle = 'rgba(255,255,255,.04)';
        for (let y = 26; y < H; y += 3) ctx.fillRect(0, y, W, 1);
      }
    };

    // Clear
    ctx.clearRect(0, 0, W, H);

    // Simple scene based on feed type
    if (feed.scene === 'road') {
      // Road perspective
      ctx.fillStyle = p.grass;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = p.bld;
      drawRect(20, 30, 200, 90);
      drawRect(430, 20, 190, 100);
      ctx.fillStyle = p.win;
      for (let i = 0; i < 6; i++) { drawRect(32 + i*31, 50, 20, 14); drawRect(445 + i*28, 42, 18, 12); }
      ctx.fillStyle = p.side;
      ctx.beginPath(); ctx.moveTo(20, H); ctx.lineTo(250, 120); ctx.lineTo(390, 120); ctx.lineTo(620, H); ctx.fill();
      ctx.fillStyle = p.road;
      ctx.beginPath(); ctx.moveTo(60, H); ctx.lineTo(265, 120); ctx.lineTo(375, 120); ctx.lineTo(580, H); ctx.fill();
      ctx.strokeStyle = p.lane; ctx.lineWidth = 3; ctx.setLineDash([18, 16]); ctx.lineDashOffset = -t * 40;
      ctx.beginPath(); ctx.moveTo(320, H); ctx.lineTo(320, 120); ctx.stroke(); ctx.setLineDash([]);

      // Cars
      for (let i = 0; i < 4; i++) {
        const s = ((t * 0.08 + i * 0.25) % 1);
        const y = H - s * 230;
        const half = 260 * (1 - s) + 55 * s;
        const x = 320 + (i % 2 === 0 ? -1 : 1) * half * 0.5;
        const sc = 1 - 0.72 * s;
        drawCar(x, y, 78 * sc, 46 * sc, p.car[i % 5]);
      }
    } else if (feed.scene === 'junction') {
      // Junction
      ctx.fillStyle = p.grass; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = p.bld; drawRect(20, 20, 200, 110); drawRect(430, 250, 190, 100);
      ctx.fillStyle = p.bld2; drawRect(430, 20, 190, 110); drawRect(20, 250, 200, 100);
      ctx.fillStyle = p.road; drawRect(0, 150, W, 82); drawRect(260, 0, 120, H);
      ctx.fillStyle = p.lane;
      for (let i = 0; i < 8; i++) { drawRect(270 + i*14, 136, 8, 12); drawRect(270 + i*14, 234, 8, 12); }
      ctx.strokeStyle = p.lane; ctx.setLineDash([14, 12]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 191); ctx.lineTo(255, 191); ctx.moveTo(385, 191); ctx.lineTo(W, 191); ctx.moveTo(320, 0); ctx.lineTo(320, 130); ctx.moveTo(320, 250); ctx.lineTo(320, H); ctx.stroke(); ctx.setLineDash([]);

      // Cars
      for (let k = 0; k < 3; k++) {
        const x = ((t * 70 + k * 230) % (W + 100)) - 50;
        drawCar(x, 172, 54, 28, p.car[k]);
      }
    } else if (feed.scene === 'building') {
      // Building
      ctx.fillStyle = ir ? p.sky : '#CFE3F2'; drawRect(0, 0, W, 70);
      ctx.fillStyle = p.grass; drawRect(0, 70, W, H);
      ctx.fillStyle = p.bld; drawRect(70, 70, 500, 170);
      ctx.fillStyle = p.bld2; drawRect(70, 60, 500, 16);
      ctx.fillStyle = p.win;
      for (let i = 0; i < 9; i++) drawRect(92 + i*52, 100, 30, 22);
      ctx.fillStyle = p.road; drawRect(0, 262, W, 98);
      ctx.fillStyle = p.lane;
      for (let i = 0; i < 12; i++) drawRect(i*60 + (t*30 % 60) - 60, 310, 32, 4);
      drawCar(470, 222, 110, 38, p.car[2]);
    } else if (feed.scene === 'gate') {
      // Gate
      ctx.fillStyle = p.grass; drawRect(0, 0, W, H);
      ctx.fillStyle = p.road; drawRect(0, 130, W, 120);
      ctx.fillStyle = p.bld; drawRect(270, 40, 100, 70);
      ctx.fillStyle = p.lane; drawRect(300, 120, 6, 140);
      const open = Math.sin(t * 0.7) > 0;
      ctx.save(); ctx.translate(303, 250); ctx.rotate(open ? -1.4 : 0);
      ctx.fillStyle = ir ? '#ddd' : '#E8590C'; drawRect(0, -4, 120, 8); ctx.restore();
      const x = ((t * 55) % (W + 160)) - 80;
      drawCar(x, 168, 120, 44, p.car[2]);
    } else if (feed.scene === 'dash') {
      // Dashcam
      ctx.fillStyle = p.sky; drawRect(0, 0, W, 150);
      ctx.fillStyle = p.grass; drawRect(0, 150, W, H);
      ctx.fillStyle = p.bld; drawRect(30, 90, 120, 60); drawRect(500, 80, 110, 70);
      ctx.fillStyle = p.road;
      ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(300, 150); ctx.lineTo(340, 150); ctx.lineTo(W, H); ctx.fill();
      ctx.fillStyle = p.lane;
      for (let i = 0; i < 6; i++) {
        const s = ((t * 0.6 + i / 6) % 1);
        const y1 = 150 + s * s * 210;
        const w1 = 2 + s * 8;
        drawRect(320 - w1/2, y1, w1, 10);
      }
      const s = 0.35 + 0.08 * Math.sin(t * 0.5);
      const y = 150 + s * s * 210;
      const w = 40 + s * 120;
      drawCar(320 - s * 40, y, w, w * 0.55, p.car[3]);
    }

    drawHUD();
  };

  return (
    <div className="space-y-4">
      {/* Global IR Toggle */}
      <Card className="flex items-center gap-4 flex-wrap">
        <CardHeader title="Mode semua kamera:" />
        <div className="flex border border-sier-border rounded-lg overflow-hidden">
          <Button
            variant={globalIRMode ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => setGlobalIR(false)}
            className="rounded-none"
          >
            Siang
          </Button>
          <Button
            variant={globalIRMode ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setGlobalIR(true)}
            className="rounded-none"
          >
            Inframerah (IR)
          </Button>
        </div>
        <span className="text-xs text-sier-gray ml-4">
          Video diproses YOLO di perangkat edge di lokasi; yang dikirim ke DASHCAM hanya data kejadian (jenis, lokasi, waktu, keyakinan, keparahan) + 1 cuplikan.
        </span>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card padding="sm">
          <div className="text-2xl font-bold text-sier-dark">{kbSent.toFixed(1)}</div>
          <div className="text-xs text-sier-gray">KB data kejadian terkirim</div>
        </Card>
        <Card padding="sm">
          <div className="text-2xl font-bold text-sier-dark">{detectionsCount}</div>
          <div className="text-xs text-sier-gray">objek terdeteksi</div>
        </Card>
        <Card padding="sm">
          <div className="text-2xl font-bold text-sier-dark">{eventsCount}</div>
          <div className="text-xs text-sier-gray">kejadian dilaporkan</div>
        </Card>
      </div>

      {/* Feeds Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CAMERA_FEEDS.map(feed => (
          <div key={feed.id} className="overflow-hidden rounded-lg border border-[#2F3E4D] bg-sier-dark text-[#E9ECEF] flex flex-col">
          <canvas
            ref={el => { if (el) canvasRefs.current.set(feed.id, el); }}
            width={640}
            height={360}
            className="w-full h-auto block"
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
                  !cameraIRMode[feed.id]
                    ? 'bg-sier-tealLight text-sier-dark'
                    : 'bg-[#1E2B38] text-sier-gray hover:text-white'
                )}
              >
                Siang
              </button>
              <button
                type="button"
                onClick={() => toggleCameraIR(feed.id, true)}
                className={cn(
                  'px-2 py-1 text-[11px] font-semibold transition-colors',
                  cameraIRMode[feed.id]
                    ? 'bg-sier-tealLight text-sier-dark'
                    : 'bg-[#1E2B38] text-sier-gray hover:text-white'
                )}
              >
                IR
              </button>
            </div>
          </div>
        </div>
        ))}
      </div>

      {/* AI Log */}
      <Card>
        <CardHeader title="Aliran data kejadian (MQTT → DASHCAM)" />
        <div className="font-mono text-xs bg-sier-dark text-green-300 rounded-lg p-3 h-64 overflow-auto whitespace-pre-wrap">
          {detectionLogs.length === 0 ? 'Menunggu data...' : detectionLogs.map((log, i) => (
            <div key={i} className={log.mode === 'IR' ? 'text-amber-300' : ''}>
              {JSON.stringify(log)}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
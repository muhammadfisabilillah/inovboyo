import type { CameraFeed, IncidentType, SIERItem } from '../types';
import { activeIncidentFor, getIncidentModel, formatTime } from '../data/initialData';

const W = 640;
const H = 360;

interface Palette {
  bg: string; grass: string; road: string; lane: string; side: string;
  bld: string; bld2: string; win: string; sky: string;
  car: string[]; hot: string; person: string; water: string; waterHi: string;
  fire: string; fire2: string; smoke: string; box: string; alert: string;
}

export interface FeedEnv {
  items: SIERItem[];
  time: number;
}

function pal(ir: boolean): Palette {
  return ir
    ? {
        bg: '#202020', grass: '#2a2a2a', road: '#3b3b3b', lane: '#8a8a8a', side: '#474747',
        bld: '#343434', bld2: '#2c2c2c', win: '#4a4a4a', sky: '#151515',
        car: ['#d6d6d6', '#c4c4c4', '#e4e4e4', '#bcbcbc', '#cfcfcf'],
        hot: '#ffffff', person: '#f4f4f4', water: '#141414', waterHi: '#2b2b2b',
        fire: '#ffffff', fire2: '#f1f1f1', smoke: '#5c5c5c', box: '#39FF14', alert: '#FF4D4D',
      }
    : {
        bg: '#9FB98A', grass: '#8DB86B', road: '#6C7178', lane: '#F1F3F5', side: '#B5B0A6',
        bld: '#C9CED6', bld2: '#AEB5BF', win: '#6F7E8C', sky: '#BFD7EA',
        car: ['#E03131', '#1C7ED6', '#F1F3F5', '#495057', '#F59F00'],
        hot: '#FFD43B', person: '#343A40', water: '#7E8B83', waterHi: '#B7C7C0',
        fire: '#FF922B', fire2: '#FFD43B', smoke: '#868E96', box: '#40C057', alert: '#FA5252',
      };
}

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string) {
  c.strokeStyle = col;
  c.lineWidth = 2.5;
  c.strokeRect(x, y, w, h);
  c.font = '600 13px Inter,Arial';
  const tw = c.measureText(label).width + 10;
  c.fillStyle = col;
  c.fillRect(x, y - 18, tw, 18);
  c.fillStyle = '#0b0b0b';
  c.fillText(label, x + 5, y - 5);
}

function car(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string, ir: boolean, ang = 0) {
  c.save();
  c.translate(x, y);
  if (ang) c.rotate(ang);
  c.fillStyle = col;
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.25);
  c.fill();
  c.fillStyle = ir ? '#8a8a8a' : 'rgba(30,40,50,.55)';
  c.fillRect(-w * 0.32, -h * 0.38, w * 0.64, h * 0.3);
  if (ir) {
    c.fillStyle = '#fff';
    c.globalAlpha = 0.9;
    c.fillRect(-w * 0.45, h * 0.15, w * 0.25, h * 0.25);
    c.globalAlpha = 1;
  }
  c.restore();
}

function person(c: CanvasRenderingContext2D, x: number, y: number, s: number, p: Palette) {
  c.fillStyle = p.person;
  c.beginPath();
  c.arc(x, y - 16 * s, 5 * s, 0, 7);
  c.fill();
  c.fillRect(x - 4 * s, y - 11 * s, 8 * s, 13 * s);
  c.fillRect(x - 4 * s, y + 2 * s, 3 * s, 9 * s);
  c.fillRect(x + 1 * s, y + 2 * s, 3 * s, 9 * s);
}

const conf = (b: number, t: number, k: number) => (b + 0.03 * Math.sin(t * 1.3 + k)).toFixed(2);

// --- scene: jalan perspektif (CCTV tiang) ---
function sceneRoad(
  c: CanvasRenderingContext2D,
  t: number,
  p: Palette,
  ir: boolean,
  flood: boolean,
  waterCtx: { depth?: number } | null,
  jamc?: { lv: string; v: number; n: number } | null,
) {
  c.fillStyle = p.grass;
  c.fillRect(0, 0, W, H);
  c.fillStyle = p.bld;
  c.fillRect(20, 30, 200, 90);
  c.fillStyle = p.bld2;
  c.fillRect(430, 20, 190, 100);
  c.fillStyle = p.win;
  for (let i = 0; i < 6; i++) {
    c.fillRect(32 + i * 31, 50, 20, 14);
    c.fillRect(445 + i * 28, 42, 18, 12);
  }
  c.fillStyle = p.side;
  c.beginPath();
  c.moveTo(20, H);
  c.lineTo(250, 120);
  c.lineTo(390, 120);
  c.lineTo(620, H);
  c.fill();
  c.fillStyle = p.road;
  c.beginPath();
  c.moveTo(60, H);
  c.lineTo(265, 120);
  c.lineTo(375, 120);
  c.lineTo(580, H);
  c.fill();
  c.strokeStyle = p.lane;
  c.lineWidth = 3;
  c.setLineDash([18, 16]);
  c.lineDashOffset = -t * 40;
  c.beginPath();
  c.moveTo(320, H);
  c.lineTo(320, 120);
  c.stroke();
  c.setLineDash([]);

  const dets: [number, number, number, number, string][] = [];

  if (jamc) {
    const n = jamc.lv === 'Macet' ? 7 : jamc.lv === 'Padat' ? 5 : 2;
    const jd: [number, number, number, number, string][] = [];
    for (let lane = 0; lane < 2; lane++) {
      for (let i = 0; i < n; i++) {
        const dir = lane ? 1 : -1;
        const s = (i + 0.3) / (n + 1) + (jamc.lv === 'Lancar' ? (t * 0.06) % 0.2 : Math.sin(t * 0.3 + i) * 0.004);
        const y = H - s * 230;
        const half = 260 * (1 - s) + 55 * s;
        const x = 320 + dir * half * 0.5;
        const sc = 1 - 0.72 * s;
        const w = 70 * sc;
        const h = 42 * sc;
        car(c, x, y, w, h, p.car[(i + lane) % 5], ir);
        jd.push([x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 'car ' + conf(0.9, t, i)]);
      }
    }
    jd.forEach(d => box(c, ...d, p.box));
    if (jamc.lv !== 'Lancar') {
      box(c, 50, 130, 540, 222, `kemacetan · ${jamc.lv} · ${jamc.n} kendaraan · ${jamc.v} km/j`, jamc.lv === 'Macet' ? p.alert : '#FAB005');
    }
    return;
  }

  const vs: [number, number, number][] = [[0, -1, 0], [0.45, -1, 1], [0.2, 1, 2], [0.7, 1, 3]];
  vs.forEach(([o, dir, k]) => {
    const s = flood ? (o + 0.02 * Math.sin(t)) % 1 : ((dir < 0 ? t * 0.08 : -t * 0.08) + o + 10) % 1;
    const y = H - s * 230;
    const half = 260 * (1 - s) + 55 * s;
    const x = 320 + (dir < 0 ? -1 : 1) * half * 0.5;
    const sc = 1 - 0.72 * s;
    const w = 78 * sc;
    const h = 46 * sc;
    car(c, x, y, w, h, p.car[k % 5], ir);
    dets.push([x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, (k === 1 ? 'truck ' : 'car ') + conf(0.92, t, k)]);
  });
  person(c, 600, 300, 1.1, p);
  dets.push([588, 270, 26, 46, 'person ' + conf(0.84, t, 9)]);

  if (flood) {
    c.fillStyle = p.water;
    c.globalAlpha = 0.88;
    c.beginPath();
    c.moveTo(0, H);
    c.lineTo(0, 205);
    c.bezierCurveTo(200, 190, 420, 200, W, 195);
    c.lineTo(W, H);
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = p.waterHi;
    c.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const yy = 220 + i * 16;
      c.beginPath();
      for (let x = 0; x <= W; x += 16) c.lineTo(x, yy + Math.sin(x / 30 + t * 2 + i) * 3);
      c.stroke();
    }
    car(c, 260, 260, 86, 50, p.car[0], ir);
    c.fillStyle = p.water;
    c.globalAlpha = 0.8;
    c.fillRect(210, 262, 100, 30);
    c.globalAlpha = 1;
    box(c, 14, 196, 612, 156, 'genangan ' + conf(0.91, t, 1) + (waterCtx?.depth != null ? ' · ±' + waterCtx.depth + ' cm' : ''), p.alert);
    box(c, 214, 232, 92, 34, 'car ' + conf(0.9, t, 2) + ' (terendam)', p.box);
    return;
  }

  dets.forEach(d => box(c, ...d, p.box));
}

// --- scene: simpang ---
function sceneJunction(c: CanvasRenderingContext2D, t: number, p: Palette, ir: boolean, acc: boolean) {
  c.fillStyle = p.grass;
  c.fillRect(0, 0, W, H);
  c.fillStyle = p.bld;
  c.fillRect(20, 20, 200, 110);
  c.fillRect(430, 250, 190, 100);
  c.fillStyle = p.bld2;
  c.fillRect(430, 20, 190, 110);
  c.fillRect(20, 250, 200, 100);
  c.fillStyle = p.road;
  c.fillRect(0, 150, W, 82);
  c.fillRect(260, 0, 120, H);
  c.fillStyle = p.lane;
  for (let i = 0; i < 8; i++) {
    c.fillRect(270 + i * 14, 136, 8, 12);
    c.fillRect(270 + i * 14, 234, 8, 12);
  }
  c.strokeStyle = p.lane;
  c.setLineDash([14, 12]);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 191);
  c.lineTo(255, 191);
  c.moveTo(385, 191);
  c.lineTo(W, 191);
  c.moveTo(320, 0);
  c.lineTo(320, 130);
  c.moveTo(320, 250);
  c.lineTo(320, H);
  c.stroke();
  c.setLineDash([]);

  const dets: [number, number, number, number, string][] = [];

  if (acc) {
    car(c, 300, 180, 70, 36, p.car[0], ir, 0.5);
    car(c, 350, 200, 96, 40, p.car[2], ir, -0.25);
    c.fillStyle = ir ? '#bbb' : '#ADB5BD';
    for (let i = 0; i < 12; i++) c.fillRect(270 + (i * 37) % 120, 214 + (i * 13) % 26, 4, 3);
    person(c, 250, 250, 1.1, p);
    person(c, 400, 140, 1.1, p);
    for (let i = 0; i < 4; i++) car(c, 40 + i * 52, 172, 44, 24, p.car[(i + 1) % 5], ir);
    for (let i = 0; i < 3; i++) car(c, 340, 330 - i * 50, 26, 42, p.car[(i + 3) % 5], ir);
    box(c, 255, 148, 160, 82, 'accident ' + conf(0.87, t, 3), p.alert);
    box(c, 238, 222, 26, 42, 'person ' + conf(0.83, t, 4), p.box);
    box(c, 388, 112, 26, 42, 'person ' + conf(0.81, t, 5), p.box);
    box(c, 14, 158, 220, 30, 'antrean · 4 car', p.box);
    return;
  }

  for (let k = 0; k < 3; k++) {
    const x = ((t * 70 + k * 230) % (W + 100)) - 50;
    car(c, x, 172, 54, 28, p.car[k], ir);
    dets.push([x - 30, 155, 60, 34, 'car ' + conf(0.93, t, k)]);
  }
  for (let k = 0; k < 2; k++) {
    const x = W - (((t * 60 + k * 300) % (W + 100)) - 50);
    car(c, x, 212, 70, 32, p.car[k + 2], ir);
    dets.push([x - 38, 193, 76, 38, (k ? 'truck ' : 'car ') + conf(0.9, t, k + 4)]);
  }
  const y = ((t * 50) % (H + 80)) - 40;
  car(c, 345, y, 28, 46, p.car[4], ir, Math.PI / 2);
  dets.push([328, y - 27, 34, 54, 'car ' + conf(0.88, t, 8)]);
  person(c, 240, 120, 1, p);
  dets.push([230, 96, 22, 40, 'person ' + conf(0.8, t, 7)]);
  dets.forEach(d => box(c, ...d, p.box));
}

// --- scene: bangunan kavling ---
function sceneBuilding(c: CanvasRenderingContext2D, t: number, p: Palette, ir: boolean, fire: boolean, fireCtx: { k?: number } | null) {
  c.fillStyle = ir ? p.sky : '#CFE3F2';
  c.fillRect(0, 0, W, 70);
  c.fillStyle = p.grass;
  c.fillRect(0, 70, W, H);
  c.fillStyle = p.bld;
  c.fillRect(70, 70, 500, 170);
  c.fillStyle = p.bld2;
  c.fillRect(70, 60, 500, 16);
  c.fillStyle = p.win;
  for (let i = 0; i < 9; i++) c.fillRect(92 + i * 52, 100, 30, 22);
  for (let i = 0; i < 3; i++) c.fillRect(120 + i * 150, 160, 90, 80);
  c.fillStyle = p.road;
  c.fillRect(0, 262, W, 98);
  c.fillStyle = p.lane;
  for (let i = 0; i < 12; i++) c.fillRect(i * 60 + ((t * 30) % 60) - 60, 310, 32, 4);
  car(c, 470, 222, 110, 38, p.car[2], ir);

  const dets: [number, number, number, number, string][] = [[412, 200, 116, 44, 'truck ' + conf(0.91, t, 1)]];
  const x = ((t * 80) % (W + 120)) - 60;
  car(c, x, 290, 60, 30, p.car[1], ir);
  dets.push([x - 33, 272, 66, 36, 'car ' + conf(0.92, t, 2)]);

  if (fire) {
    const k = fireCtx?.k ?? 1;
    if (ir) {
      const g = c.createRadialGradient(330, 140, 5, 330, 140, 120 * k);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.4, 'rgba(230,230,230,.7)');
      g.addColorStop(1, 'rgba(120,120,120,0)');
      c.fillStyle = g;
      c.fillRect(150, 0, 360, 260);
    }
    for (let i = 0; i < 6; i++) {
      c.fillStyle = p.smoke;
      c.globalAlpha = 0.55;
      c.beginPath();
      c.arc(300 + i * 18 + Math.sin(t + i) * 10, 70 - ((t * 25 + i * 22) % 90), 26 + i * 4, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const fx = 270 + i * 26;
      const fh = (50 + 30 * Math.abs(Math.sin(t * 6 + i))) * k;
      c.fillStyle = i % 2 ? p.fire : p.fire2;
      c.beginPath();
      c.moveTo(fx - 18, 170);
      c.quadraticCurveTo(fx - 10, 170 - fh * 0.6, fx, 170 - fh);
      c.quadraticCurveTo(fx + 10, 170 - fh * 0.6, fx + 18, 170);
      c.fill();
    }
    box(c, 246, 60, 158, 116, 'fire ' + conf(0.93, t, 1), p.alert);
    box(c, 260, 0, 210, 58, 'smoke ' + conf(0.88, t, 2), p.alert);
  }
  dets.forEach(d => box(c, ...d, p.box));
}

// --- scene: gerbang ---
function sceneGate(c: CanvasRenderingContext2D, t: number, p: Palette, ir: boolean) {
  c.fillStyle = p.grass;
  c.fillRect(0, 0, W, H);
  c.fillStyle = p.road;
  c.fillRect(0, 130, W, 120);
  c.fillStyle = p.bld;
  c.fillRect(270, 40, 100, 70);
  c.fillStyle = p.lane;
  c.fillRect(300, 120, 6, 140);
  const open = Math.sin(t * 0.7) > 0;
  c.save();
  c.translate(303, 250);
  c.rotate(open ? -1.4 : 0);
  c.fillStyle = ir ? '#ddd' : '#E8590C';
  c.fillRect(0, -4, 120, 8);
  c.restore();
  const x = ((t * 55) % (W + 160)) - 80;
  car(c, x, 168, 120, 44, p.car[2], ir);
  person(c, 340, 128, 1, p);
  ([[x - 64, 144, 128, 50, 'truck ' + conf(0.94, t, 1)], [330, 104, 22, 40, 'person ' + conf(0.86, t, 2)]] as [number, number, number, number, string][]).forEach(d => box(c, ...d, p.box));
}

// --- scene: dashcam ---
function sceneDash(c: CanvasRenderingContext2D, t: number, p: Palette, ir: boolean, flood: boolean) {
  c.fillStyle = p.sky;
  c.fillRect(0, 0, W, 150);
  c.fillStyle = p.grass;
  c.fillRect(0, 150, W, H);
  c.fillStyle = p.bld;
  c.fillRect(30, 90, 120, 60);
  c.fillRect(500, 80, 110, 70);
  c.fillStyle = p.road;
  c.beginPath();
  c.moveTo(0, H);
  c.lineTo(300, 150);
  c.lineTo(340, 150);
  c.lineTo(W, H);
  c.fill();
  c.fillStyle = p.lane;
  for (let i = 0; i < 6; i++) {
    const s = (t * 0.6 + i / 6) % 1;
    const y1 = 150 + s * s * 210;
    const y2 = 150 + Math.min(1, s + 0.06) ** 2 * 210;
    const w1 = 2 + s * 8;
    c.fillRect(320 - w1 / 2, y1, w1, y2 - y1);
  }
  const s = 0.35 + 0.08 * Math.sin(t * 0.5);
  const y = 150 + s * s * 210;
  const w = 40 + s * 120;
  car(c, 320 - s * 40, y, w, w * 0.55, p.car[3], ir);
  const dets: [number, number, number, number, string][] = [[320 - s * 40 - w / 2 - 3, y - w * 0.3, w + 6, w * 0.6, 'car ' + conf(0.95, t, 1)]];
  if (flood) {
    c.fillStyle = p.water;
    c.globalAlpha = 0.85;
    c.beginPath();
    c.moveTo(150, 240);
    c.quadraticCurveTo(320, 215, 490, 240);
    c.lineTo(560, 300);
    c.lineTo(90, 300);
    c.fill();
    c.globalAlpha = 1;
    box(c, 90, 216, 470, 86, 'genangan ' + conf(0.89, t, 2) + ' · jalur ditutup', p.alert);
  }
  c.fillStyle = ir ? '#101010' : '#212529';
  c.beginPath();
  c.moveTo(0, H);
  c.quadraticCurveTo(320, 300, W, H);
  c.fill();
  dets.forEach(d => box(c, ...d, p.box));
}

function noSignal(c: CanvasRenderingContext2D, label: string) {
  const img = c.createImageData(W, H);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  c.fillStyle = 'rgba(0,0,0,.7)';
  c.fillRect(120, 140, 400, 80);
  c.fillStyle = '#FFA8A8';
  c.font = '700 20px Inter,Arial';
  c.textAlign = 'center';
  c.fillText('TIDAK ADA SINYAL', 320, 175);
  c.font = '500 13px Inter,Arial';
  c.fillStyle = '#fff';
  c.fillText(label, 320, 200);
  c.textAlign = 'left';
}

function hud(c: CanvasRenderingContext2D, f: { id: string }, t: number, ir: boolean, time: number) {
  c.fillStyle = 'rgba(0,0,0,.55)';
  c.fillRect(0, 0, W, 26);
  c.fillStyle = '#fff';
  c.font = '600 13px ui-monospace,Consolas,monospace';
  c.fillText(f.id + '  ' + formatTime(time) + ':' + String(Math.floor(t * 10) % 60).padStart(2, '0'), 8, 18);
  c.textAlign = 'right';
  c.fillStyle = '#63E6BE';
  c.fillText('● YOLO edge' + (ir ? '  ·  IR' : ''), W - 8, 18);
  c.textAlign = 'left';
  if (ir) {
    c.fillStyle = 'rgba(255,255,255,.04)';
    for (let y = 26; y < H; y += 3) c.fillRect(0, y, W, 1);
  }
}

export function drawFeed(
  c: CanvasRenderingContext2D,
  feed: CameraFeed,
  t: number,
  ir: boolean,
  env: FeedEnv,
) {
  const p = pal(ir);

  if (feed.asset) {
    const a = env.items.find(x => x.kind === 'aset' && x.lok === feed.asset);
    if (a && a.kind === 'aset' && a.status !== 'Normal') {
      noSignal(c, feed.asset + ' gangguan · menunggu perbaikan PIC Keamanan');
      hud(c, feed, t, ir, env.time);
      return;
    }
  }

  const inc = feed.inc ? activeIncidentFor(env.items, feed.inc as IncidentType) : undefined;
  const model = inc ? getIncidentModel(inc, env.time) : null;

  if (feed.scene === 'road' && feed.inc === 'kemacetan') {
    const v = model ? model.v : 28;
    const lv = model ? model.lv : 'Lancar';
    sceneRoad(c, t, p, ir, false, null, { lv, v: Math.round(v), n: Math.round(Math.min(46, 10 + (28 - v) * 1.5)) });
  } else if (feed.scene === 'road') {
    sceneRoad(c, t, p, ir, !!inc, model ? { depth: Math.round(model.v) } : null);
  } else if (feed.scene === 'junction') {
    sceneJunction(c, t, p, ir, !!inc);
  } else if (feed.scene === 'building') {
    sceneBuilding(c, t, p, ir, !!inc, model ? { k: Math.min(1.5, 0.5 + (model.v - 32) / 100) } : null);
  } else if (feed.scene === 'gate') {
    sceneGate(c, t, p, ir);
  } else if (feed.scene === 'dash') {
    sceneDash(c, t, p, ir, !!(inc && inc.flow !== 'Terdeteksi'));
  }

  hud(c, feed, t, ir, env.time);
}

export type GalleryKind = 'kebakaran' | 'kecelakaan' | 'kemacetan' | 'banjir';

export function drawGallery(c: CanvasRenderingContext2D, kind: GalleryKind, ir: boolean) {
  const t = 2.2;
  const p = pal(ir);
  if (kind === 'kebakaran') sceneBuilding(c, t, p, ir, true, { k: 1.3 });
  else if (kind === 'kecelakaan') sceneJunction(c, t, p, ir, true);
  else if (kind === 'kemacetan') sceneRoad(c, t, p, ir, false, null, { lv: 'Macet', v: 6, n: 14 });
  else sceneRoad(c, t, p, ir, true, { depth: 34 });
  hud(c, { id: 'CONTOH' }, t, ir, 0);
}

import { useEffect } from 'react';
import {
  Camera,
  Car,
  Flame,
  Gauge,
  Info,
  ScanLine,
  ShieldAlert,
  TrafficCone,
  Waves,
} from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { drawGallery, type GalleryKind } from '../../utils/feedRenderer';

interface GalleryItem {
  title: string;
  kind: GalleryKind;
  category: string;
  icon: typeof Flame;
  tone: {
    icon: string;
    chip: string;
    border: string;
  };
  description: string[];
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    title: 'Kebakaran',
    kind: 'kebakaran',
    category: 'KESELAMATAN',
    icon: Flame,
    tone: { icon: 'bg-rose-50 text-rose-700', chip: 'bg-rose-50 text-rose-700', border: 'border-rose-200' },
    description: [
      'Nyala api oranye–kuning terang yang berkedip dan bentuknya berubah cepat',
      'Asap abu-abu/hitam membubung dan melebar ke atas, menutupi sebagian bangunan',
      'Di kamera termal/IR, api tampak sebagai titik paling putih (paling panas) dan tetap terlihat walau tertutup asap',
      'Kelas YOLO: fire, smoke · pemicu: confidence ≥ 0,6 selama ≥ 5 frame, dikonfirmasi sensor suhu/asap',
    ],
  },
  {
    title: 'Kecelakaan',
    kind: 'kecelakaan',
    category: 'KESELAMATAN',
    icon: Car,
    tone: { icon: 'bg-amber-50 text-amber-700', chip: 'bg-amber-50 text-amber-700', border: 'border-amber-200' },
    description: [
      'Dua kendaraan atau lebih bersentuhan atau posisinya miring tidak wajar di tengah jalan',
      'Kendaraan berhenti lama (> 60 detik) di jalur lalu lintas dan muncul antrean di belakangnya',
      'Ada serpihan di jalan dan orang keluar kendaraan / berkerumun',
      'Di IR, mesin kendaraan dan orang tampak terang sehingga tetap terdeteksi malam hari',
      'Kelas YOLO: car, truck, motorcycle, person + accident (custom) · pemicu: kotak kendaraan tumpang-tindih + berhenti + orang di jalur',
    ],
  },
  {
    title: 'Kemacetan',
    kind: 'kemacetan',
    category: 'LALU LINTAS',
    icon: Gauge,
    tone: { icon: 'bg-sky-50 text-sky-700', chip: 'bg-sky-50 text-sky-700', border: 'border-sky-200' },
    description: [
      'Banyak kendaraan rapat di kedua lajur, jarak antarkendaraan pendek',
      'Kendaraan yang dilacak (ByteTrack) bergerak sangat lambat: kecepatan rata-rata di zona ruas turun',
      'Jumlah kendaraan di zona ruas melebihi kapasitas normal',
      'Di IR, lampu dan mesin kendaraan tampak terang sehingga tetap terhitung malam hari',
      'Kelas YOLO: car, truck, motorcycle (bawaan COCO) · aturan: Lancar > 20 km/j, Padat 10–20 km/j, Macet < 10 km/j',
    ],
  },
  {
    title: 'Banjir / genangan',
    kind: 'banjir',
    category: 'LINGKUNGAN',
    icon: Waves,
    tone: { icon: 'bg-teal-50 text-teal-700', chip: 'bg-teal-50 text-teal-700', border: 'border-teal-200' },
    description: [
      'Permukaan air menutupi aspal dan marka jalan; batas trotoar tidak terlihat',
      'Ada pantulan cahaya dan riak saat kendaraan lewat',
      'Ban atau bagian bawah kendaraan terendam (dipakai untuk memperkirakan kedalaman)',
      'Di IR, air tampak gelap dan rata karena lebih dingin dari aspal',
      'Kelas YOLO: genangan (segmentasi) · pemicu: area air di zona jalan > 15% dan sensor muka air naik',
    ],
  },
];

// Baris yang dimulai dengan "Kelas YOLO" adalah parameter teknis, bukan ciri visual.
function isTechnicalLine(line: string) {
  return line.startsWith('Kelas YOLO');
}

export function GalleryTab() {
  const { activeTab } = useAppStore();

  useEffect(() => {
    if (activeTab !== 't-gal') return;
    GALLERY_ITEMS.forEach((g, i) => {
      ([['day', false], ['ir', true]] as const).forEach(([suffix, ir]) => {
        const canvas = document.getElementById(`gallery-${i}-${suffix}`) as HTMLCanvasElement | null;
        const ctx = canvas?.getContext('2d');
        if (ctx) drawGallery(ctx, g.kind, ir);
      });
    });
  }, [activeTab]);

  if (activeTab !== 't-gal') return null;

  return (
    <div className="mx-auto max-w-[1480px] space-y-5 pb-8">
      <section className="relative overflow-hidden rounded-2xl bg-[#102C35] px-6 py-6 text-white shadow-sm sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/20 bg-teal-100/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-100">
              <ScanLine className="h-3.5 w-3.5" /> Contoh deteksi AI
            </div>
            <h1 className="mt-4 max-w-2xl text-2xl font-semibold leading-tight tracking-tight sm:text-[2rem]">
              Apa yang dilihat kamera, dan bagaimana YOLO membacanya.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
              Kiri: kamera biasa (siang). Kanan: inframerah/termal (malam atau tertutup asap). Gambar adalah ilustrasi,
              bukan rekaman nyata.
            </p>
          </div>
          <div className="grid flex-shrink-0 grid-cols-2 gap-2 lg:grid-cols-1">
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <Camera className="h-5 w-5 text-teal-200" />
              <div>
                <p className="text-sm font-semibold text-white">Siang hari</p>
                <p className="text-[11px] text-slate-400">Kamera RGB</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <ShieldAlert className="h-5 w-5 text-teal-200" />
              <div>
                <p className="text-sm font-semibold text-white">Malam / berasap</p>
                <p className="text-[11px] text-slate-400">Inframerah</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-700" />
        <p className="text-xs leading-relaxed text-amber-900">
          Kelas api, asap, genangan, dan kecelakaan perlu dilatih ulang (fine-tune) dengan dataset publik dan klip simulasi,
          lalu rekaman CCTV SIER yang sudah diberi label.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {GALLERY_ITEMS.map((item, i) => {
          const Icon = item.icon;
          const cues = item.description.filter(line => !isTechnicalLine(line));
          const tech = item.description.find(isTechnicalLine);
          return (
            <article key={item.title} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
              <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.tone.icon}`}>
                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.13em] text-slate-400">{item.category}</p>
                    <h2 className="mt-0.5 font-semibold text-slate-900">{item.title}</h2>
                  </div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.1em] ${item.tone.chip}`}>
                  YOLO
                </span>
              </header>

              <div className="grid grid-cols-1 gap-2 bg-slate-50 p-3 sm:grid-cols-2">
                <figure className="overflow-hidden rounded-lg border border-slate-200 bg-black">
                  <canvas id={`gallery-${i}-day`} width={640} height={360} className="block w-full" aria-label={`Ilustrasi ${item.title} kamera biasa`} />
                  <figcaption className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-600">
                    <Camera className="h-3 w-3" /> Kamera biasa (siang)
                  </figcaption>
                </figure>
                <figure className="overflow-hidden rounded-lg border border-slate-200 bg-black">
                  <canvas id={`gallery-${i}-ir`} width={640} height={360} className="block w-full" aria-label={`Ilustrasi ${item.title} inframerah`} />
                  <figcaption className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-600">
                    <ShieldAlert className="h-3 w-3" /> Inframerah / termal
                  </figcaption>
                </figure>
              </div>

              <div className="flex-1 px-4 py-3.5">
                <h3 className="text-[10px] font-bold tracking-[0.14em] text-slate-400">CIRI VISUAL YANG DIKENALI AI</h3>
                <ul className="mt-2 space-y-1.5">
                  {cues.map((cue, j) => (
                    <li key={j} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                      <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-slate-300" aria-hidden="true" />
                      <span>{cue}</span>
                    </li>
                  ))}
                </ul>
                {tech && (
                  <div className={`mt-3 rounded-lg border px-3 py-2 ${item.tone.border}`}>
                    <p className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-slate-500">
                      <TrafficCone className="h-3 w-3" /> PARAMETER MODEL
                    </p>
                    <p className="mt-1 font-mono text-[11px] leading-relaxed text-slate-700">{tech.replace('Kelas YOLO: ', '')}</p>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

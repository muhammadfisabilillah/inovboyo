import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  CircleDot,
  ClipboardCheck,
  Database,
  FileBarChart2,
  LockKeyhole,
  Radio,
  Route,
  ScanLine,
  ShieldCheck,
  Timer,
  Waypoints,
  Waves,
  Workflow,
  Zap,
} from 'lucide-react';
import { useAppStore } from '../../store/appStore';

const STEPS = [
  { number: '01', icon: Database, title: 'Integrasi data', eyebrow: 'INPUT', desc: 'Okupansi lahan, utilitas air & listrik, IPAL, PJU, CCTV, lalu lintas, dan insiden lewat API, database, dan IoT.', meta: 'Setiap data punya lokasi, waktu pembaruan, dan kondisi', color: 'teal' },
  { number: '02', icon: ScanLine, title: 'Deteksi YOLO di edge', eyebrow: 'ANALISIS', desc: 'Deteksi & pelacakan kendaraan (ByteTrack), kecelakaan, segmentasi genangan, serta kepadatan dan kecepatan untuk kemacetan.', meta: 'Keluaran: jenis, lokasi, waktu, confidence, severity', color: 'blue' },
  { number: '03', icon: BadgeCheck, title: 'Gabung sensor & verifikasi', eyebrow: 'VALIDASI', desc: 'Hasil AI digabung dengan sensor, misalnya muka air untuk kedalaman. Kejadian diverifikasi operator sebelum ruas ditutup.', meta: 'Validasi manusia sebelum tindakan operasional', color: 'amber' },
  { number: '04', icon: Route, title: 'Peta & rute', eyebrow: 'RESPONS', desc: 'Ruas hijau, kuning, merah. Rute alternatif memakai Dijkstra pada graf jalan berbobot.', meta: 'Macet = bobot besar; ruas ditutup = simpul dihapus', color: 'orange' },
  { number: '05', icon: ClipboardCheck, title: 'PIC & laporan', eyebrow: 'TINDAK LANJUT', desc: 'Notifikasi & tugas ke unit Teknik, Lingkungan, Keamanan, dan Bisnis. PIC menutup tugas dengan foto bukti; laporan disusun otomatis.', meta: 'Laporan harian dari log kejadian', color: 'green' },
] as const;

const DETECTION_ROWS = [
  { icon: Activity, kind: 'KESELAMATAN', jenis: 'Kecelakaan', cara: 'YOLO mendeteksi dan melacak kendaraan. Kejadian dicurigai bila ada tabrakan, kendaraan berhenti mendadak, atau orang berada di badan jalan.', dampak: 'Ruas menjadi merah dan ditutup setelah verifikasi operator. Rute alternatif ditampilkan.', color: 'red' },
  { icon: Waves, kind: 'LINGKUNGAN', jenis: 'Banjir / genangan', cara: 'Segmentasi genangan dari kamera digabung dengan sensor muka air. Ambang: Low 5–<15 cm, Medium 15–30 cm, High >30 cm.', dampak: 'Medium: ruas diberi peringatan. High: ruas ditutup. Gudang tenant di sekitar genangan disorot.', color: 'blue' },
  { icon: Route, kind: 'LALU LINTAS', jenis: 'Kemacetan', cara: 'Jumlah kendaraan dan kecepatan rata-rata hasil pelacakan pada zona ruas jalan, dikelompokkan Lancar / Padat / Macet.', dampak: 'Padat ditandai kuning; Macet memberi bobot besar pada rute sehingga rute dialihkan.', color: 'amber' },
] as const;

const BENEFITS = [
  { icon: Zap, title: 'Efisien biaya', text: 'Analisis video memakai model computer vision (YOLO) di perangkat lokal, bukan LLM, sehingga tidak ada biaya token per frame.' },
  { icon: LockKeyhole, title: 'Data tetap terkendali', text: 'Video tidak keluar dari lokasi; yang dikirim hanya data kejadian (~1 KB) beserta cuplikan, sejalan dengan kerahasiaan data tenant.' },
  { icon: Radio, title: 'Siap siang dan malam', text: 'Kamera IR/termal tetap bekerja malam hari dan saat berasap.' },
  { icon: ShieldCheck, title: 'Alarm lebih terjaga', text: 'Alarm palsu ditekan dengan ambang confidence, konfirmasi beberapa frame, dan verifikasi operator.' },
  { icon: Timer, title: 'Akurasi diuji terpisah', text: 'Simulasi belum membuktikan akurasi AI; validasi lanjutan memakai mAP, precision, recall, F1, dan IoU pada data uji terpisah.' },
];

const PHASES = [
  { title: 'Prototipe & simulasi', phase: 'FASE 01', period: 'Des 2026', icon: Workflow, tone: 'teal', items: ['Dashboard GIS 2D berbasis web', 'Data simulasi & klip uji', 'Validasi alur kerja operator', 'Rute alternatif & laporan otomatis'] },
  { title: 'Pilot project', phase: 'FASE 02', period: 'Q1 2027', icon: Camera, tone: 'amber', items: ['3–5 titik CCTV prioritas', 'Integrasi sensor muka air', 'Fine-tuning YOLO & kalibrasi', 'Server edge GPU lokal'] },
  { title: 'Ekspansi & digital twin', phase: 'FASE 03', period: 'Q2–Q4 2027', icon: Waypoints, tone: 'green', items: ['Seluruh jaringan CCTV & IoT', 'Visualisasi 3D interaktif', 'Validasi keamanan & keandalan', 'Alih teknologi ke SIER'] },
];

const STEP_TONE: Record<string, { icon: string; tag: string }> = {
  teal: { icon: 'bg-teal-100 text-teal-800', tag: 'bg-teal-50 text-teal-700' },
  blue: { icon: 'bg-sky-100 text-sky-800', tag: 'bg-sky-50 text-sky-700' },
  amber: { icon: 'bg-amber-100 text-amber-800', tag: 'bg-amber-50 text-amber-700' },
  orange: { icon: 'bg-orange-100 text-orange-800', tag: 'bg-orange-50 text-orange-700' },
  green: { icon: 'bg-emerald-100 text-emerald-800', tag: 'bg-emerald-50 text-emerald-700' },
};

const PHASE_TONE: Record<string, { border: string; icon: string; badge: string; check: string }> = {
  teal: { border: 'border-teal-200', icon: 'bg-teal-50 text-teal-700', badge: 'bg-teal-50 text-teal-700', check: 'text-teal-600' },
  amber: { border: 'border-amber-200', icon: 'bg-amber-50 text-amber-700', badge: 'bg-amber-50 text-amber-700', check: 'text-amber-600' },
  green: { border: 'border-emerald-200', icon: 'bg-emerald-50 text-emerald-700', badge: 'bg-emerald-50 text-emerald-700', check: 'text-emerald-600' },
};

const EVENT_TONE: Record<string, string> = {
  red: 'bg-rose-50 text-rose-700',
  blue: 'bg-sky-50 text-sky-700',
  amber: 'bg-amber-50 text-amber-800',
};

export function ArchitectureTab() {
  const { activeTab } = useAppStore();
  if (activeTab !== 't-arch') return null;

  return (
    <div className="mx-auto max-w-[1480px] space-y-6 pb-8">
      <section className="relative overflow-hidden rounded-2xl bg-[#102C35] px-6 py-7 text-white shadow-sm sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-2 -top-12 h-56 w-56 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-10 top-4 h-40 w-40 rounded-full border border-white/10" />
        <div className="relative max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-teal-200/20 bg-teal-100/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-100">
            <CircleDot className="h-3.5 w-3.5" /> Sistem respons kawasan
          </div>
          <h1 className="max-w-2xl text-2xl font-semibold leading-tight tracking-tight sm:text-4xl">Dari sinyal lapangan menjadi tindakan yang terkoordinasi.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            DASHCAM menghubungkan kamera, sensor, operator, dan PIC dalam satu alur respons kawasan SIER.
            Setiap kejadian dapat ditelusuri dari deteksi sampai laporan.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-xs text-slate-300">
            <span className="inline-flex items-center gap-2"><ScanLine className="h-4 w-4 text-teal-200" /> AI di perangkat lokal</span>
            <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-teal-200" /> Operator memverifikasi</span>
            <span className="inline-flex items-center gap-2"><FileBarChart2 className="h-4 w-4 text-teal-200" /> Laporan dari log</span>
          </div>
        </div>
      </section>

      <section>
        <SectionHeading eyebrow="ALUR KERJA" title="Lima tahap, satu alur respons" description="Data bergerak dari lapangan ke pusat kendali, lalu kembali menjadi tindakan di kawasan." />
        <ol className="relative grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5 xl:gap-0">
          <div className="absolute left-[8%] right-[8%] top-8 hidden h-px bg-slate-200 xl:block" aria-hidden="true" />
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const tone = STEP_TONE[step.color];
            return (
              <li key={step.number} className="relative flex min-w-0 flex-col px-0 xl:px-2 first:xl:pl-0 last:xl:pr-0">
                <div className="relative z-10 mb-3 flex items-center justify-between xl:justify-start">
                  <span className={`inline-flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-[#F4F7F6] ${tone.icon}`}><Icon className="h-7 w-7" strokeWidth={1.7} /></span>
                  <span className="text-3xl font-light tracking-tight text-slate-300 xl:absolute xl:left-[4.5rem] xl:top-2">{step.number}</span>
                  {index < STEPS.length - 1 && <ArrowRight className="mr-2 h-4 w-4 text-slate-300 xl:hidden" aria-hidden="true" />}
                </div>
                <div className="flex-1 rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(16,42,50,0.04)] transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
                  <span className={`inline-flex rounded px-2 py-1 text-[9px] font-bold tracking-[0.14em] ${tone.tag}`}>{step.eyebrow}</span>
                  <h3 className="mt-2 text-sm font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{step.desc}</p>
                  <div className="mt-4 border-t border-slate-100 pt-3"><p className="text-[11px] leading-relaxed text-slate-500">{step.meta}</p></div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <SectionHeading eyebrow="LOGIKA OPERASIONAL" title="Apa yang dikenali sistem" description="Deteksi tidak berhenti pada alarm: setiap jenis kejadian punya langkah respons yang jelas." />
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {DETECTION_ROWS.map(row => {
            const Icon = row.icon;
            return (
              <article key={row.jenis} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
                <div className="flex items-start gap-3 border-b border-slate-100 p-4">
                  <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${EVENT_TONE[row.color]}`}><Icon className="h-5 w-5" strokeWidth={1.8} /></span>
                  <div><p className="text-[10px] font-semibold tracking-[0.13em] text-slate-400">{row.kind}</p><h3 className="mt-0.5 text-base font-semibold text-slate-900">{row.jenis}</h3></div>
                </div>
                <div className="space-y-4 p-4"><InfoBlock label="CARA MEMBACA" text={row.cara} /><InfoBlock label="DAMPAK PADA PETA" text={row.dampak} /></div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-2xl bg-[#183B44] p-5 text-white sm:p-6">
          <div className="flex items-center gap-2 text-teal-200"><ShieldCheck className="h-5 w-5" /><p className="text-[10px] font-bold uppercase tracking-[0.16em]">Prinsip desain</p></div>
          <h2 className="mt-3 text-xl font-semibold tracking-tight">Dirancang untuk respons yang aman dan terukur.</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">Manfaat sistem dibangun dari pemrosesan lokal, verifikasi operator, dan evaluasi yang transparan.</p>
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
            <Metric icon={Zap} title="Lokal" text="AI di edge" />
            <Metric icon={LockKeyhole} title="Terkendali" text="Data tenant" />
            <Metric icon={BadgeCheck} title="Terverifikasi" text="Oleh operator" />
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,42,50,0.04)] sm:p-6">
          <div className="mb-4"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Hemat & aman</p><h2 className="mt-1 text-lg font-semibold text-slate-900">Lima pertimbangan implementasi</h2></div>
          <ul className="space-y-3">
            {BENEFITS.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <li key={benefit.title} className="flex items-start gap-3">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-600"><Icon className="h-4 w-4" strokeWidth={1.8} /></span>
                  <div><p className="text-xs font-semibold text-slate-900">{index + 1}. {benefit.title}</p><p className="mt-0.5 text-xs leading-relaxed text-slate-600">{benefit.text}</p></div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section>
        <SectionHeading eyebrow="PETA JALAN" title="Bertahap dari simulasi ke implementasi" description="Rencana pengembangan disusun bertingkat agar integrasi, validasi, dan perluasan berjalan terukur." />
        <div className="relative grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="absolute left-[16%] right-[16%] top-8 hidden h-px bg-slate-200 md:block" aria-hidden="true" />
          {PHASES.map(phase => {
            const Icon = phase.icon;
            const tone = PHASE_TONE[phase.tone];
            return (
              <article key={phase.phase} className={`relative rounded-xl border bg-white p-5 shadow-[0_1px_2px_rgba(16,42,50,0.04)] ${tone.border}`}>
                <div className="relative z-10 mb-4 flex items-center justify-between"><span className={`flex h-12 w-12 items-center justify-center rounded-xl border-4 border-white ${tone.icon}`}><Icon className="h-5 w-5" /></span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] ${tone.badge}`}>{phase.phase}</span></div>
                <p className="text-xs font-medium text-slate-500">{phase.period}</p><h3 className="mt-1 text-base font-semibold text-slate-900">{phase.title}</h3>
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                  {phase.items.map(item => <li key={item} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700"><Check className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 ${tone.check}`} /><span>{item}</span></li>)}
                </ul>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">{eyebrow}</p><h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">{title}</h2></div><p className="max-w-xl text-xs leading-relaxed text-slate-500 sm:text-right">{description}</p></div>;
}

function InfoBlock({ label, text }: { label: string; text: string }) {
  return <div><p className="text-[9px] font-bold tracking-[0.14em] text-slate-400">{label}</p><p className="mt-1 text-xs leading-relaxed text-slate-600">{text}</p></div>;
}

function Metric({ icon: Icon, title, text }: { icon: typeof Zap; title: string; text: string }) {
  return <div className="min-w-0"><Icon className="mb-1 h-4 w-4 text-teal-200" /><p className="text-[10px] font-semibold text-white">{title}</p><p className="text-[9px] text-slate-400">{text}</p></div>;
}

import { ArrowRight } from 'lucide-react';
import { Card, CardHeader } from '../ui';
import { useAppStore } from '../../store/appStore';

const STEPS = [
  {
    number: 1,
    title: 'Integrasi data',
    desc: 'Okupansi lahan, utilitas air & listrik, IPAL, PJU, CCTV, lalu lintas, dan insiden lewat API, database, dan IoT.',
    meta: 'Setiap data punya lokasi, waktu pembaruan, dan kondisi',
  },
  {
    number: 2,
    title: 'Deteksi YOLO di edge',
    desc: 'Deteksi & pelacakan kendaraan (ByteTrack), kecelakaan, segmentasi genangan, serta kepadatan dan kecepatan untuk kemacetan.',
    meta: 'Keluaran: jenis, lokasi, waktu, confidence, severity',
  },
  {
    number: 3,
    title: 'Gabung sensor & verifikasi',
    desc: 'Hasil AI digabung dengan sensor, misalnya muka air untuk kedalaman. Kejadian diverifikasi operator sebelum ruas ditutup.',
    meta: 'Validasi manusia sebelum tindakan operasional',
  },
  {
    number: 4,
    title: 'Peta & rute',
    desc: 'Ruas hijau, kuning, merah. Rute alternatif memakai Dijkstra pada graf jalan berbobot.',
    meta: 'Macet = bobot besar; ruas ditutup = simpul dihapus',
  },
  {
    number: 5,
    title: 'PIC & laporan',
    desc: 'Notifikasi & tugas ke unit Teknik, Lingkungan, Keamanan, dan Bisnis. PIC menutup tugas dengan foto bukti; laporan disusun otomatis.',
    meta: 'Laporan harian dari log kejadian',
  },
];

const DETECTION_ROWS = [
  {
    jenis: 'Kecelakaan',
    cara: 'YOLO mendeteksi dan melacak kendaraan. Kejadian dicurigai bila ada tabrakan, kendaraan berhenti mendadak, atau orang berada di badan jalan.',
    dampak: 'Ruas menjadi merah dan ditutup setelah verifikasi operator. Rute alternatif ditampilkan.',
  },
  {
    jenis: 'Banjir / genangan',
    cara: 'Segmentasi genangan dari kamera digabung dengan sensor muka air. Ambang: Low 5–<15 cm, Medium 15–30 cm, High >30 cm.',
    dampak: 'Medium: ruas diberi peringatan. High: ruas ditutup. Gudang tenant di sekitar genangan disorot.',
  },
  {
    jenis: 'Kemacetan',
    cara: 'Jumlah kendaraan dan kecepatan rata-rata hasil pelacakan pada zona ruas jalan, dikelompokkan Lancar / Padat / Macet.',
    dampak: 'Padat ditandai kuning; Macet memberi bobot besar pada rute sehingga rute dialihkan.',
  },
];

const BENEFITS = [
  'Analisis video memakai model computer vision (YOLO) di perangkat lokal, bukan LLM, sehingga tidak ada biaya token per frame.',
  'Video tidak keluar dari lokasi; yang dikirim hanya data kejadian (~1 KB) beserta cuplikan, sejalan dengan kerahasiaan data tenant.',
  'Kamera IR/termal tetap bekerja malam hari dan saat berasap.',
  'Alarm palsu ditekan dengan ambang confidence, konfirmasi beberapa frame, dan verifikasi operator.',
  'Simulasi belum membuktikan akurasi AI; validasi lanjutan memakai mAP, precision, recall, F1, dan IoU pada data uji terpisah.',
];

const PHASES = [
  {
    title: 'Fase 1',
    period: 'Prototipe & simulasi · Des 2026',
    accent: 'border-sier-teal/30 bg-sier-teal/5',
    heading: 'text-sier-teal',
    items: ['Dashboard GIS 2D berbasis web', 'Data simulasi & klip uji', 'Validasi alur kerja operator', 'Rute alternatif & laporan otomatis'],
  },
  {
    title: 'Fase 2',
    period: 'Pilot project · Q1 2027',
    accent: 'border-sier-amber/30 bg-sier-amber/5',
    heading: 'text-sier-amber',
    items: ['3–5 titik CCTV prioritas', 'Integrasi sensor muka air', 'Fine-tuning YOLO & kalibrasi', 'Server edge GPU lokal'],
  },
  {
    title: 'Fase 3',
    period: 'Ekspansi & digital twin · Q2–Q4 2027',
    accent: 'border-sier-green/30 bg-sier-green/5',
    heading: 'text-sier-green',
    items: ['Seluruh jaringan CCTV & IoT', 'Visualisasi 3D interaktif', 'Validasi keamanan & keandalan', 'Alih teknologi ke SIER'],
  },
];

export function ArchitectureTab() {
  const { activeTab } = useAppStore();

  if (activeTab !== 't-arch') return null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Cara kerja DASHCAM"
          subtitle="Dari sensor dan kamera sampai laporan, dalam lima tahap."
        />
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[repeat(5,minmax(0,1fr))]">
          {STEPS.map((step, index) => (
            <li key={step.number} className="flex items-stretch gap-2">
              <div className="flex-1 rounded-xl border border-sier-border bg-white p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sier-teal text-xs font-bold text-white">
                    {step.number}
                  </span>
                  <h4 className="text-sm font-semibold text-sier-dark">{step.title}</h4>
                </div>
                <p className="text-xs leading-relaxed text-sier-gray">{step.desc}</p>
                <p className="mt-2 border-t border-sier-border pt-2 text-[11px] font-medium text-sier-teal">{step.meta}</p>
              </div>
              {index < STEPS.length - 1 && (
                <div className="hidden items-center text-sier-gray xl:flex" aria-hidden="true">
                  <ArrowRight className="h-5 w-5" />
                </div>
              )}
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Logika deteksi" subtitle="Rancangan awal pembacaan kamera dan dampaknya pada peta." />
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Kejadian</th>
                  <th>Cara membaca</th>
                  <th>Dampak pada peta</th>
                </tr>
              </thead>
              <tbody>
                {DETECTION_ROWS.map(row => (
                  <tr key={row.jenis}>
                    <td className="font-semibold text-sier-dark">{row.jenis}</td>
                    <td className="text-xs leading-relaxed text-sier-dark">{row.cara}</td>
                    <td className="text-xs leading-relaxed text-sier-dark">{row.dampak}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader title="Kenapa hemat & aman" subtitle="Lima alasan desain yang menjaga biaya dan kerahasiaan." />
          <ul className="space-y-3">
            {BENEFITS.map((text, index) => (
              <li key={index} className="flex items-start gap-3 text-sm text-sier-dark">
                <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-sier-teal/15 text-xs font-bold text-sier-teal">
                  {index + 1}
                </span>
                <span className="leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeader title="Rencana pengembangan" subtitle="Tiga fase menuju implementasi penuh di kawasan SIER." />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PHASES.map(phase => (
            <div key={phase.title} className={`rounded-xl border p-4 ${phase.accent}`}>
              <h4 className={`text-sm font-semibold ${phase.heading}`}>{phase.title}</h4>
              <p className="mb-2 text-xs font-medium text-sier-gray">{phase.period}</p>
              <ul className="space-y-1 text-sm text-sier-dark">
                {phase.items.map(item => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-current opacity-40" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

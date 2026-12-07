import { Card, CardHeader } from '../ui';
import { useAppStore } from '../../store/appStore';

export function ArchitectureTab() {
  const { activeTab } = useAppStore();
  
  if (activeTab !== 't-arch') return null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Cara kerja DASHCAM" />
        <div className="flex flex-col md:flex-row items-center gap-4 flex-wrap">
          <ArchStep number={1} title="Integrasi data" desc="Okupansi lahan & gudang, utilitas air & listrik, IPAL, PJU, CCTV, lalu lintas dan insiden lewat API, database dan IoT. Setiap data punya lokasi, waktu pembaruan dan kondisi; target pembaruan ≤ 15 menit, data usang ditandai." />
          <div className="text-3xl text-sier-teal md:rotate-90">→</div>
          <ArchStep number={2} title="Deteksi YOLO di edge" desc="Deteksi & pelacakan kendaraan (ByteTrack), kecelakaan, segmentasi genangan, kepadatan & kecepatan untuk kemacetan. Keluaran: jenis, lokasi, waktu, confidence, severity." />
          <div className="text-3xl text-sier-teal md:rotate-90">→</div>
          <ArchStep number={3} title="Gabung sensor & verifikasi" desc="Hasil AI digabung dengan sensor (mis. muka air untuk kedalaman). Kejadian diverifikasi operator ruang kontrol sebelum ruas ditutup." />
          <div className="text-3xl text-sier-teal md:rotate-90">→</div>
          <ArchStep number={4} title="Peta & rute" desc="Ruas hijau/kuning/merah, rute alternatif dengan Dijkstra pada graf jalan berbobot (macet = bobot besar, ditutup = dihapus)." />
          <div className="text-3xl text-sier-teal md:rotate-90">→</div>
          <ArchStep number={5} title="PIC & laporan" desc="Notifikasi & tugas ke unit Teknik, Lingkungan, Keamanan, Bisnis; PIC menutup tugas dengan foto bukti; laporan harian disusun otomatis dari log." />
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Logika deteksi (rancangan awal)" />
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr className="text-left text-xs text-sier-gray border-b border-sier-border">
                  <th className="pb-2">Kejadian</th>
                  <th className="pb-2">Cara membaca</th>
                  <th className="pb-2">Dampak pada peta</th>
                </tr>
              </thead>
              <tbody className="text-sm text-sier-dark divide-y divide-sier-border">
                <tr>
                  <td className="py-3 font-semibold"><strong>Kecelakaan</strong></td>
                  <td className="py-3">YOLO mendeteksi dan melacak kendaraan. Kejadian dicurigai bila ada tumpang tindih/tabrakan antarkendaraan, lalu kendaraan berhenti mendadak atau orang berada di badan jalan. Model dilatih ulang (fine-tune) dengan dataset publik dan klip simulasi.</td>
                  <td className="py-3">Ruas jadi merah dan ditutup setelah verifikasi operator. Rute alternatif dihitung dan ditampilkan.</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold"><strong>Banjir/genangan</strong></td>
                  <td className="py-3">Segmentasi genangan dari kamera, digabung dengan sensor muka air. Ambang awal dari prototipe kami: Low 5–&lt;15 cm, Medium 15–30 cm, High &gt; 30 cm.</td>
                  <td className="py-3">Medium: ruas ditandai peringatan. High: ruas ditutup. Gudang tenant di sekitar genangan disorot.</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold"><strong>Kemacetan</strong></td>
                  <td className="py-3">Jumlah kendaraan dan kecepatan rata-rata hasil pelacakan pada zona ruas jalan, dikelompokkan Lancar / Padat / Macet.</td>
                  <td className="py-3">Ruas Padat ditandai kuning, dan Macet memberi bobot besar pada rute sehingga rute dialihkan.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader title="Kenapa hemat &amp; aman" />
          <ul className="space-y-3 text-sm text-sier-dark">
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-sier-teal/20 text-sier-teal text-center text-xs font-bold mt-0.5">1</span>
              <span>Analisis video memakai model computer vision (YOLO) di perangkat lokal, bukan LLM, sehingga tidak ada biaya token per frame.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-sier-teal/20 text-sier-teal text-center text-xs font-bold mt-0.5">2</span>
              <span>Video tidak keluar dari lokasi; yang dikirim hanya data kejadian (~1 KB) + 1 cuplikan, sejalan dengan batasan kerahasiaan data tenant.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-sier-teal/20 text-sier-teal text-center text-xs font-bold mt-0.5">3</span>
              <span>Kamera IR/termal tetap bekerja malam hari dan saat berasap.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-sier-teal/20 text-sier-teal text-center text-xs font-bold mt-0.5">4</span>
              <span>Alarm palsu ditekan dengan ambang confidence, konfirmasi beberapa frame dan verifikasi operator.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-sier-teal/20 text-sier-teal text-center text-xs font-bold mt-0.5">5</span>
              <span>Keberhasilan simulasi belum membuktikan akurasi AI; validasi lanjutan memakai mAP, precision/recall/F1 dan IoU pada data uji terpisah.</span>
            </li>
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeader title="Rencana pengembangan pasca-Innovathon" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-sier-teal/5 rounded-lg border border-sier-teal/20">
            <h4 className="font-semibold text-sier-teal mb-2">Fase 1: Prototipe & Simulasi (Des 2026)</h4>
            <ul className="text-sm text-sier-dark space-y-1">
              <li>• Dashboard GIS 2D berbasis web</li>
              <li>• Data simulasi & klip uji</li>
              <li>• Validasi alur kerja operator</li>
              <li>• Rute alternatif & pelaporan otomatis</li>
            </ul>
          </div>
          <div className="p-4 bg-sier-amber/5 rounded-lg border border-sier-amber/20">
            <h4 className="font-semibold text-sier-amber mb-2">Fase 2: Pilot Project (Q1 2027)</h4>
            <ul className="text-sm text-sier-dark space-y-1">
              <li>• 3–5 titik CCTV prioritas</li>
              <li>• Integrasi sensor muka air</li>
              <li>• Fine-tuning YOLO & kalibrasi</li>
              <li>• Server edge GPU lokal</li>
            </ul>
          </div>
          <div className="p-4 bg-sier-green/5 rounded-lg border border-sier-green/20">
            <h4 className="font-semibold text-sier-green mb-2">Fase 3: Ekspansi & Digital Twin 3D (Q2–Q4 2027)</h4>
            <ul className="text-sm text-sier-dark space-y-1">
              <li>• Seluruh jaringan CCTV & IoT</li>
              <li>• Visualisasi 3D interaktif</li>
              <li>• Validasi keamanan & keandalan</li>
              <li>• Alih teknologi ke SIER</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}

function ArchStep({ number, title, desc }: { number: number; title: string; desc: string }) {
  return (
    <div className="flex-1 min-w-[170px] p-4 bg-white border border-sier-border rounded-xl">
      <div className="flex items-center gap-2 mb-2">
        <span className="w-6 h-6 rounded-full bg-sier-teal text-white text-xs font-bold flex items-center justify-center">{number}</span>
        <h4 className="font-semibold text-sier-dark">{title}</h4>
      </div>
      <p className="text-xs text-sier-gray leading-relaxed">{desc}</p>
    </div>
  );
}
import { useEffect } from 'react';
import { useAppStore } from '../../store/appStore';
import { Card, CardHeader } from '../ui';
import { drawGallery, type GalleryKind } from '../../utils/feedRenderer';

const GALLERY_ITEMS: { title: string; kind: GalleryKind; description: string[] }[] = [
    {
      title: 'Kebakaran',
      kind: 'kebakaran',
      description: [
        'Nyala api oranye–kuning terang yang berkedip dan bentuknya berubah cepat',
        'Asap abu-abu/hitam membubung dan melebar ke atas, menutupi sebagian bangunan',
        'Di kamera termal/IR, api tampak sebagai titik paling putih (paling panas) dan tetap terlihat walau tertutup asap',
        'Kelas YOLO: fire, smoke · pemicu: confidence ≥ 0,6 selama ≥ 5 frame, dikonfirmasi sensor suhu/asap'
      ]
    },
    {
      title: 'Kecelakaan',
      kind: 'kecelakaan',
      description: [
        'Dua kendaraan atau lebih bersentuhan atau posisinya miring tidak wajar di tengah jalan',
        'Kendaraan berhenti lama (> 60 detik) di jalur lalu lintas dan muncul antrean di belakangnya',
        'Ada serpihan di jalan dan orang keluar kendaraan / berkerumun',
        'Di IR, mesin kendaraan dan orang tampak terang sehingga tetap terdeteksi malam hari',
        'Kelas YOLO: car, truck, motorcycle, person + accident (custom) · pemicu: kotak kendaraan tumpang-tindih + berhenti + orang di jalur'
      ]
    },
    {
      title: 'Kemacetan',
      kind: 'kemacetan',
      description: [
        'Banyak kendaraan rapat di kedua lajur, jarak antarkendaraan pendek',
        'Kendaraan yang dilacak (ByteTrack) bergerak sangat lambat: kecepatan rata-rata di zona ruas turun',
        'Jumlah kendaraan di zona ruas melebihi kapasitas normal',
        'Di IR, lampu dan mesin kendaraan tampak terang sehingga tetap terhitung malam hari',
        'Kelas YOLO: car, truck, motorcycle (bawaan COCO) · aturan: Lancar > 20 km/j, Padat 10–20 km/j, Macet < 10 km/j'
      ]
    },
    {
      title: 'Banjir / genangan',
      kind: 'banjir',
      description: [
        'Permukaan air menutupi aspal dan marka jalan; batas trotoar tidak terlihat',
        'Ada pantulan cahaya dan riak saat kendaraan lewat',
        'Ban atau bagian bawah kendaraan terendam (dipakai untuk memperkirakan kedalaman)',
        'Di IR, air tampak gelap dan rata karena lebih dingin dari aspal',
        'Kelas YOLO: genangan (segmentasi) · pemicu: area air di zona jalan > 15% dan sensor muka air naik'
      ]
    }
];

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
    <div className="space-y-6">
      <Card>
        <CardHeader title="Ilustrasi tampilan kamera saat kejadian dan objek yang dikenali YOLO" />
        <p className="text-sm text-sier-gray">
          Kiri: kamera biasa (siang). Kanan: inframerah/termal (malam atau tertutup asap). 
          Gambar ini ilustrasi, bukan rekaman nyata. Kelas api, asap, genangan dan kecelakaan perlu dilatih ulang (fine-tune) 
          dengan dataset publik dan klip simulasi, lalu rekaman CCTV SIER yang sudah diberi label.
        </p>
      </Card>

      <div className="space-y-6">
        {GALLERY_ITEMS.map((item, i) => (
          <Card key={i}>
            <CardHeader title={item.title} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <canvas 
                  id={`gallery-${i}-day`} 
                  width={640} 
                  height={360} 
                  className="w-full rounded-lg border border-sier-border"
                />
                <p className="text-center text-xs text-sier-gray mt-1">Kamera biasa (siang)</p>
              </div>
              <div>
                <canvas 
                  id={`gallery-${i}-ir`} 
                  width={640} 
                  height={360} 
                  className="w-full rounded-lg border border-sier-border"
                />
                <p className="text-center text-xs text-sier-gray mt-1">Inframerah / termal</p>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-sier-dark mb-2">Ciri visual yang dikenali AI</h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-sier-dark">
                {item.description.map((d, j) => <li key={j}>{d}</li>)}
              </ul>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
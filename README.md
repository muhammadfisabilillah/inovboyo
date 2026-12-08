# DASHCAM SIER — Prototipe Surabaya Innovathon 2026

Prototipe **Dashboard Command Center Monitoring Kawasan Industri SIER** untuk SIER-09 (Tim Duta Telkom, Universitas Telkom Surabaya).

## Fitur Utama

| Fitur | Deskripsi |
|-------|-----------|
| **Peta GIS 2D** | Kawasan industri dengan lapisan aset, utilitas, CCTV, status ruas jalan, dan rute alternatif |
| **Deteksi AI CCTV** | Simulasi YOLO edge untuk banjir/genangan, kecelakaan, kemacetan, kebakaran |
| **Alur Kejadian** | Terdeteksi → Terverifikasi (Operator) → Ditugaskan (PIC) → Dalam penanganan → Menunggu verifikasi (foto bukti) → Selesai (Command Center approve) |
| **Routing Dijkstra** | Rute normal vs rute dialihkan berdasarkan status ruas (lancar/waspada/padat/macet/tutup) |
| **Laporan Otomatis** | Ringkasan aset, kejadian, status ruas, rute, perbaikan disetujui, antrean verifikasi |
| **Galeri Foto Bukti** | Before/after perbaikan dengan timeline |
| **Arsitektur Sistem** | Diagram alur: Sensor/CCTV → Edge AI → MQTT/HTTPS → DASHCAM → Command Center |

## Stack Teknologi

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS 4** (via `@tailwindcss/postcss`)
- **Zustand** (state management + persist)
- **Peta SVG kustom** (skematik kawasan dari prototipe; `leaflet` masih terpasang sebagai dependensi)
- **lucide-react** (ikon)
- **date-fns** (format waktu)

## Status Migrasi dari Prototipe HTML

Seluruh alur prototipe sudah dipindahkan ke React:

- Simulasi jam kawasan (1 detik = 1 menit, kecepatan 1×/5×/10×) dan pembaruan sensor.
- Alur kejadian lengkap: verifikasi operator → tugas PIC → penanganan → unggah foto bukti → verifikasi/penolakan Command Center, dengan WO otomatis dan hak akses per peran.
- Modal unggah foto perbaikan dan modal verifikasi perbaikan.
- Notifikasi lonceng, toast, dan log deteksi CCTV (MQTT → DASHCAM).
- Efek kejadian di peta (genangan, api, antrean, kecelakaan, ruas ditutup, ring aset terdampak).
- Feed CCTV dengan kotak deteksi YOLO, mode IR, dan kondisi "tidak ada sinyal".
- Galeri contoh deteksi AI yang digambar di canvas (siang & inframerah).
- Laporan otomatis, unduh/salin laporan, dan uji efisiensi pelaporan.

## Quick Start

```bash
# Install dependencies
npm install

# Development server
npm run dev

# Production build
npm run build

# Preview build
npm run preview
```

## Akun Demo

| Username | Peran | Akses |
|----------|-------|-------|
| `operator` | Operator Ruang Kontrol | Verifikasi & tutup ruas |
| `manajemen` | Manajemen SIER | Ringkasan & laporan |
| `pic.teknik` | PIC Teknik | Tugas unit Teknik |
| `pic.keamanan` | PIC Keamanan | Tugas unit Keamanan |
| `pic.lingkungan` | PIC Lingkungan | Tugas unit Lingkungan |
| `pic.bisnis` | PIC Bisnis | Tugas unit Bisnis |
| `tamu` (guest) | Tamu | Hanya melihat |

**Password semua akun:** `sier2026`

## Struktur Data (SIER09_INITIAL)

12 lokasi aset dummy:
- **Kavling**: K-01 (PT Contoh A), K-04, K-08 (PT Contoh D), K-11 (PT Contoh E)
- **Pompa**: K-02, K-10
- **PJU**: K-03 (Jalan utama), K-09 (Jalan 3)
- **IPAL**: K-05
- **Saluran**: K-07
- **CCTV**: K-06 (Simpang Jl. 2), K-12 (Simpang Jl. 3)

## Skenario Kejadian (Simulasi)

| Jenis | Lokasi | PIC | Sensor | AI Model | Conf |
|-------|--------|-----|--------|----------|------|
| Banjir | Jl. 1 depan K-11 | Teknik | Sensor muka air | genangan | 91% |
| Kecelakaan | Simpang K-06 (Jl. 2) | Keamanan | AI CCTV (antrean) | accident | 87% |
| Kemacetan | Jalan utama (Jl. 1–Jl. 2) | Keamanan | AI CCTV (kecepatan) | kemacetan | 90% |
| Kebakaran | Kavling K-08 (PT Contoh D) | Keamanan | Sensor suhu | fire + smoke | 93% |

## Target KPI (dari Proposal)

- ≥ 4 lapisan data terintegrasi (GIS, CCTV, Sensor, Aset, Lalu lintas)
- ≤ 15 menit pembaruan data sensor
- ≥ 50% efisiensi pelaporan (manual vs DASHCAM)

## Deploy ke Vercel

```bash
npx vercel --prod
```

Atau hubungkan repo GitHub ke Vercel untuk auto-deploy.

## Referensi

- Proposal: `Format Proposal Solusi Awal Surabaya Innovathon 2026 (1).docx`
- Prototipe HTML asli: `DASHCAM_SIER_Prototipe.html`
- Timeline: SIER visit **Dec 9**, Pitching **Dec 15**

---

**Tim Duta Telkom** · Universitas Telkom Surabaya · SIER-09 · Surabaya Innovathon 2026
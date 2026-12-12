# Catatan demo SIER — pertanyaan terbuka untuk dosen/asessor

Dokumen ini mencatat konflik data yang ditemukan saat integrasi dummy CSV
`sier_titik_koordinat.csv` (branch `feat/csv-utility-values`). Nilai meter
CSV dipakai, tetapi posisi titik tetap dari marker terverifikasi aplikasi.
Semua data dummy/ilustrasi.

## Konflik sektor: CSV vs spreadsheet dosen (TENANT_SEED)

Untuk kavling yang sama, sektor di CSV berbeda dari spreadsheet dosen yang
menjadi sumber `TENANT_SEED`. Aplikasi mempertahankan sektor spreadsheet:

| Kavling | Sektor di CSV | Sektor dipakai aplikasi (spreadsheet) |
|---|---|---|
| K-04 | Tekstil (IND-02) | Kimia — PT Cipta Kimia Mandiri |
| K-08 | Kimia (IND-03) | Kertas & kemasan — PT Bumi Packaging Prima |
| K-11 | Logam (IND-04) | Furnitur — PT Mebel Kriya Nusantara |
| K-01 | Makanan & Minuman (IND-01) | Makanan & minuman (sama) |

**Pertanyaan:** sumber mana yang benar untuk sektor K-04, K-08, K-11 —
CSV ini atau spreadsheet sebelumnya? Bila CSV yang benar, nama perusahaan
di direktori industri perlu disesuaikan (saat ini hanya nilai meter CSV
yang dipakai, nama/sektor tetap spreadsheet).

## Pertanyaan lain

1. **Asal-usul CSV:** data dummy dari dosen — apakah koordinat CSV memang
   per-titik ukur, atau perkiraan per klaster? (Analisis `tools/analyzeCsvPoints.mjs`:
   4 titik di dalam poligon air, klaster berjarak ~14 m, K-09 hanya 16 m dari
   marker terverifikasi T04.) Karena itu koordinat CSV **tidak** dipakai;
   posisi diambil dari marker terverifikasi aplikasi.
2. **Kavling K-13..K-16 & industri IND-05..08:** apakah ini kavling resmi
   baru di masterplan SIER? Di aplikasi ditambahkan sebagai dummy
   ("Industri Dummy E–H") dengan tanggal kontrak dummy.
3. **PIC:** CSV memakai Bisnis (kavling) dan Lingkungan (K-05 IPAL). Mengikuti
   catatan revisi, aplikasi hanya memakai **Teknik** (Air/Listrik/PJU) dan
   **Keamanan** (IPAL/CCTV). Mohon konfirmasi mapping resmi ke SIER —
   khususnya IPAL = Keamanan dan PJU = Teknik.
4. **Ambang meter:** status Waspada/Padam untuk tekanan (bar) dan tegangan
   (V) — apakah rentangnya resmi? UA-04 (0,0 bar, 70 mnt) dan UL-05 (0 V,
   55 mnt) dibaca sebagai padam total di aplikasi.
5. **Skema SVG:** sengaja hanya diberi label "Skema arsip prototipe" dan
   tidak disinkronkan ke data task/utilitas (estimasi sinkronisasi penuh
   3–5 jam). Demo memakai peta riil.

## Alur tugas TSK-* (sama dengan alur kejadian lama)

Satu alur untuk semua aset: **Terdeteksi** ("Baru") → operator
**Verifikasi** → **Ditugaskan** → PIC unit sendiri **Mulai penanganan** →
PIC **kirim foto bukti** → **Menunggu verifikasi** → operator **Setujui**
(Selesai, aset pulih) atau **Tolak dengan alasan** (kembali ke PIC).
Operator tidak bisa menyelesaikan task sendiri; PIC hanya task unitnya
(Teknik/Keamanan). Badge "N tugas aktif" dan panel "Kendala aktif" di peta
**hanya menghitung task TSK-***, bukan kejadian SIER09 lama.

Urutan ganti akun saat demo (password semua `sier2026`; dropdown "Akun demo"
di layar login mengisi otomatis, lalu tetap klik **Masuk**):
operator verifikasi → keluar → PIC unit mulai + kirim foto → keluar →
operator tinjau foto & setujui/tolak.

## Duplikasi seed SIER09 lama vs task TSK-* baru
Item seed lama (`K-02` Pompa, `K-03`/`K-09` PJU, `K-05` IPAL, `K-12` CCTV)
memang mengulang tema yang sama dengan titik utilitas baru (AIR-02, PJU-02,
IPAL-02, CCTV-03) — datanya sendiri (identik dengan baris K-01..K-12 di CSV
dosen) sehingga dipertahankan apa adanya di Daftar Kendala lama; cerita
demo tetap pada alur TSK-*. **Reset demo** mengembalikan item kejadian ke
seed SIER09 dan `woSeq=1` (task TG-001 lama hilang), sekaligus semua TSK-*
kembali Baru — teks task diregenerasi dari label sumber terbaru.

## Rename AIR-02 & tag demo

- Label pompa AIR-02 diganti dari label lama berbasis kavling K-10 menjadi
  **"Pompa distribusi utama"** (satu string sumber di `utilities.ts`;
  di CSV, K-10 berstatus Normal sehingga nama lama membingungkan).
  "K-10" tetap dipakai bila merujuk kavling/industri (tenant K-10).
  Migrasi persist v2 membersihkan teks task lama di browser.
- Tag **`demo-sier-14dec`** = demo Fase 5 di master (fallback aman,
  tidak pernah dipindah). Tag **`demo-sier-14dec-v2`** = branch
  `feat/csv-utility-values` termasuk rename ini. Tag
  **`demo-sier-14dec-v3`** = branch `ui/layout` (header/rail baru).
  Master tidak di-merge dari branch mana pun tanpa keputusan go/no-go
  terpisah. Istilah "SIER09" hanya dipakai di dokumen ini; di aplikasi
  dipakai kata netral ("aset" untuk 12 aset seed, "titik" untuk titik peta).

## Walkthrough demo ±5 menit (layout baru)

Persiapan Senin (urutan): 1) tab **Tugas PIC** → **Reset demo**;
2) cek popover **Simulasi** di header — speed harus **1×**;
3) buka **Peta riil** sekali agar tile satelit termuat.

1. LoginPage: dropdown **Akun demo → Operator** → **Masuk**.
   Header: 5 tab utama terlihat; "Header sekarang ringkas, semua yang
   dipakai demo cukup satu klik."
2. **Peta riil**: toggle **Label** mati/nyala; panel **Kendala aktif**
   kini tertutup secara default — klik judulnya sekali untuk membuka,
   lalu klik barisnya → peta menuju marker. Barisnya kini kalimat
   biasa (mis. "K-11 · Air padam, 0 bar") plus hint siapa yang giliran
   bertindak; tombol **Tindak lanjut** membawa langsung ke task itu
   di tab Tugas PIC (highlight), tanpa perlu mencari manual.
   "Marker bermasalah kini mudah ditemukan dan mudah diproses."
3. **Daftar Kendala**: filter Air/Listrik — meter UA/UL per industri.
4. Tab **Industri & Kontrak**: Dummy E–H + masa kontrak.
5. **Tugas PIC** (operator): **Verifikasi** TSK-IPAL-02.
6. **Keluar** (header kanan) → Akun demo **PIC Keamanan** → **Masuk**:
   barisnya kini bertuliskan "Menunggu PIC Keamanan …" — Mulai
   penanganan → Unggah foto → Kirim. Marker IPAL **belum** pulih
   (baru pulih setelah operator menyetujui).
7. **Keluar** → **Operator**: Tinjau foto → Setujui. Label hilang,
   badge turun, IPAL "Pulih".
8. **Laporan**: statistik "12 dari 33 titik", seksi verifikasi/disutujui
   terisi foto asli. Terakhir **Reset demo** (waktu kembali 07:00, 1×).

Catatan navigasi: tab CCTV/Deteksi AI/Arsitektur ada di menu **Lainnya**;
kecepatan jam ada di popover **Simulasi**; Keluar selalu terlihat di header.

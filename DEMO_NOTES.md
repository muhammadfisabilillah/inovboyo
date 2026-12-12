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

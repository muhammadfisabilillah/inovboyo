# TODO — Perbaikan sebelum deploy prototipe

Status: sedang dikerjakan malam ini.

## A. Bug fungsional

- [x] 1. Badge keparahan di *Kendala aktif* (`ActiveIncidentsList`) memakai `severity.toLowerCase() as any` sehingga varian `low`/`high` tidak valid dan badge tanpa warna. Ganti dengan `SeverityBadge` (varian eksplisit LOW/MEDIUM/HIGH/Lancar/Padat/Macet/NORMAL).
- [x] 2. Uji efisiensi (`ReportsTab`) memasukkan baris kosong/0 sebagai nilai. Saring input kosong, tampilkan 0 dengan benar, tangani pembagian nol.
- [x] 3. Animasi feed CCTV (`CCTVTab`) jalan ±60 fps padahal prototipe ±10 fps. Ubah loop ke 100 ms per langkah.
- [x] 4. `selectItem` tidak menyinkronkan `routeTo = dest` saat kejadian dipilih (prototipe `act(id, 'detail')` melakukannya). Tambahkan di `appStore`.

## B. Fidelitas prototipe

- [x] 5. PJU padam (`pju-k03-padam`, `pju-k09-padam`) belum berubah "menyala" setelah perbaikan disetujui. Set status aset Normal dari `approveItem`, render class `fixed` di peta + CSS.
- [x] 6. Titik merah penanda insiden aktif pada kartu aset di peta.
- [x] 7. Animasi api (`class="flame"`) pada overlay kebakaran.
- [x] 8. Kartu detail peta (`AssetDetailPanel`) `sticky` saat scroll (seperti kolom kanan prototipe).
- [x] 9. Pesan error login spesifik (kosong / pengguna tidak dikenal / kata sandi salah). Klik baris akun mengisi field, tombol "Masuk cepat" langsung masuk.
- [x] 10. Batas maksimal 3 toast bersamaan.
- [x] 11. KPI tab laporan disamakan dengan prototipe (6 KPI: aset bermasalah, Waspada/Gangguan/Padam, data usang, rata-rata pembaruan, kejadian aktif, ruas ditutup).

## C. Verifikasi sebelum deploy

- [x] 12. `npm run lint` + `npm run build` bersih.
- [x] 13. Uji manual alur: login → picu kejadian → verifikasi operator → tugas PIC → unggah foto → verifikasi/tolak → rute & laporan.

## Ditunda (jangan malam ini)

- [ ] 14. Refactor selector Zustand di semua komponen.
- [ ] 15. Mutasi state in-place di `tick()` (`sampleSensors`).
- [ ] 16. Hapus kode mati & dependensi tak terpakai (`leaflet`, `react-leaflet`, `@types/leaflet`, `date-fns`, `clsx`, `tailwind-merge`).
- [ ] 17. Konsistensi persist (reload sesi vs data).
- [ ] 18. Test otomatis & CI.

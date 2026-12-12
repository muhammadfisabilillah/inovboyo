// Data dummy industri SIER — bersumber dari file dosen
// `src/components/tenants/tenan_sier_dummy.xlsx` (sheet "Tenan SIER", 12 industri; label UI kini "Industri").
// Kolom nama, sektor, produk, tanggal kontrak, dan status diambil persis dari file.
// Kolom kavling, asal modal, luas, karyawan, PIC, dan kontak adalah dummy tambahan
// (file sumber tidak menyediakannya) — ganti bila data asli tersedia.

export interface Tenant {
  id: string;
  nama: string;
  bidang: string;       // sektor (dari Excel)
  produk: string;       // produk yang dijual (dari Excel)
  asal: 'PMA' | 'PMDN';
  kavling: string;      // kode aset kavling (K-xx) — dummy
  luasLahan: number;    // m² — dummy
  luasGedung: number;   // m² — dummy
  karyawan: number;     // dummy
  pic: string;          // dummy
  telp: string;         // dummy
  kontrakMulai: string; // ISO date (dari Excel)
  kontrakAkhir: string; // ISO date (dari Excel)
  status: 'Aktif' | 'Segera berakhir' | 'Berakhir'; // dari Excel
}

// Data awal (seed) dari spreadsheet dosen. Industri yang ditambahkan operator
// disimpan di store (browser, persist) — seed tetap dipakai sebagai basis awal.
export const TENANT_SEED: Tenant[] = [
  { id: 'T-01', nama: 'PT Rungkut Pangan Nusantara', bidang: 'Makanan & minuman', produk: 'Mi instan, bumbu masak, saus kemasan', asal: 'PMDN', kavling: 'K-01', luasLahan: 8200, luasGedung: 4600, karyawan: 540, pic: 'Budi Santoso', telp: '0812-3456-7801', kontrakMulai: '2018-03-01', kontrakAkhir: '2038-02-28', status: 'Aktif' },
  { id: 'T-02', nama: 'PT Surya Logam Perkasa', bidang: 'Logam & fabrikasi', produk: 'Baja profil, komponen mesin, rangka baja', asal: 'PMA', kavling: 'K-02', luasLahan: 12400, luasGedung: 7100, karyawan: 420, pic: 'Agus Priyanto', telp: '0812-3456-7802', kontrakMulai: '2015-07-01', kontrakAkhir: '2035-06-30', status: 'Aktif' },
  { id: 'T-03', nama: 'PT Kemasan Jaya Abadi', bidang: 'Plastik', produk: 'Botol PET, tutup botol, kantong plastik', asal: 'PMDN', kavling: 'K-03', luasLahan: 6700, luasGedung: 3900, karyawan: 310, pic: 'Sari Wulandari', telp: '0812-3456-7803', kontrakMulai: '2020-01-15', kontrakAkhir: '2030-01-14', status: 'Aktif' },
  { id: 'T-04', nama: 'PT Cipta Kimia Mandiri', bidang: 'Kimia', produk: 'Cat industri, perekat, pelarut', asal: 'PMA', kavling: 'K-04', luasLahan: 9800, luasGedung: 5400, karyawan: 260, pic: 'Hendra Wijaya', telp: '0812-3456-7804', kontrakMulai: '2012-09-01', kontrakAkhir: '2032-08-31', status: 'Aktif' },
  { id: 'T-05', nama: 'PT Karya Tekstil Timur', bidang: 'Tekstil', produk: 'Kain, benang pintal', asal: 'PMDN', kavling: 'K-05', luasLahan: 7600, luasGedung: 4200, karyawan: 480, pic: 'Dewi Kartika', telp: '0812-3456-7805', kontrakMulai: '2019-05-01', kontrakAkhir: '2029-04-30', status: 'Aktif' },
  { id: 'T-06', nama: 'PT Elektro Presisi Indonesia', bidang: 'Elektronik', produk: 'Panel listrik, kabel, trafo', asal: 'PMA', kavling: 'K-06', luasLahan: 5900, luasGedung: 3100, karyawan: 290, pic: 'Fransiska Halim', telp: '0812-3456-7806', kontrakMulai: '2021-08-01', kontrakAkhir: '2031-07-31', status: 'Aktif' },
  { id: 'T-07', nama: 'PT Mitra Otomotif Sejahtera', bidang: 'Otomotif', produk: 'Velg, kampas rem, komponen kendaraan', asal: 'PMDN', kavling: 'K-07', luasLahan: 11200, luasGedung: 6800, karyawan: 640, pic: 'Anton Hartono', telp: '0812-3456-7807', kontrakMulai: '2017-02-01', kontrakAkhir: '2027-01-31', status: 'Segera berakhir' },
  { id: 'T-08', nama: 'PT Bumi Packaging Prima', bidang: 'Kertas & kemasan', produk: 'Kardus, kotak kemasan, karton gelombang', asal: 'PMDN', kavling: 'K-08', luasLahan: 8800, luasGedung: 4900, karyawan: 350, pic: 'Lilis Suryani', telp: '0812-3456-7808', kontrakMulai: '2014-04-01', kontrakAkhir: '2034-03-31', status: 'Aktif' },
  { id: 'T-09', nama: 'PT Segar Boga Lestari', bidang: 'Pengolahan pangan', produk: 'Minyak goreng, margarin', asal: 'PMDN', kavling: 'K-09', luasLahan: 7300, luasGedung: 4000, karyawan: 275, pic: 'Maya Puspita', telp: '0812-3456-7809', kontrakMulai: '2010-06-01', kontrakAkhir: '2030-05-31', status: 'Aktif' },
  { id: 'T-10', nama: 'PT Logistik Rungkut Sentosa', bidang: 'Gudang & logistik', produk: 'Jasa pergudangan dan distribusi', asal: 'PMDN', kavling: 'K-10', luasLahan: 10400, luasGedung: 6200, karyawan: 190, pic: 'Rina Marlina', telp: '0812-3456-7810', kontrakMulai: '2022-02-01', kontrakAkhir: '2032-01-31', status: 'Aktif' },
  { id: 'T-11', nama: 'PT Mebel Kriya Nusantara', bidang: 'Furnitur', produk: 'Meja, lemari, kursi (ekspor)', asal: 'PMDN', kavling: 'K-11', luasLahan: 6100, luasGedung: 3400, karyawan: 160, pic: 'Joko Susilo', telp: '0812-3456-7811', kontrakMulai: '2023-09-01', kontrakAkhir: '2028-08-31', status: 'Aktif' },
  { id: 'T-12', nama: 'PT Farmasi Medika Utama', bidang: 'Farmasi', produk: 'Obat generik, suplemen, alat kesehatan', asal: 'PMA', kavling: 'K-12', luasLahan: 7900, luasGedung: 4400, karyawan: 330, pic: 'Teguh Prakoso', telp: '0812-3456-7812', kontrakMulai: '2018-10-01', kontrakAkhir: '2028-09-30', status: 'Aktif' },
  // Dummy tambahan dari CSV dosen (IND-05..08 terhubung K-13..K-16) — nama & sektor dari CSV,
  // tanggal kontrak/luas/PIC dummy, ditandai "Dummy" agar tidak dikira data asli.
  { id: 'T-13', nama: 'Industri Dummy E', bidang: 'Plastik', produk: 'Dummy — sektor Plastik', asal: 'PMDN', kavling: 'K-13', luasLahan: 7000, luasGedung: 3800, karyawan: 210, pic: 'PIC Dummy E', telp: '0812-3456-0000', kontrakMulai: '2020-01-01', kontrakAkhir: '2032-12-31', status: 'Aktif' },
  { id: 'T-14', nama: 'Industri Dummy F', bidang: 'Farmasi', produk: 'Dummy — sektor Farmasi', asal: 'PMDN', kavling: 'K-14', luasLahan: 6500, luasGedung: 3600, karyawan: 180, pic: 'PIC Dummy F', telp: '0812-3456-0000', kontrakMulai: '2019-06-01', kontrakAkhir: '2030-05-31', status: 'Aktif' },
  { id: 'T-15', nama: 'Industri Dummy G', bidang: 'Kemasan Kertas', produk: 'Dummy — sektor Kemasan Kertas', asal: 'PMDN', kavling: 'K-15', luasLahan: 8000, luasGedung: 4100, karyawan: 240, pic: 'PIC Dummy G', telp: '0812-3456-0000', kontrakMulai: '2021-03-01', kontrakAkhir: '2035-02-28', status: 'Aktif' },
  { id: 'T-16', nama: 'Industri Dummy H', bidang: 'Otomotif', produk: 'Dummy — sektor Otomotif', asal: 'PMDN', kavling: 'K-16', luasLahan: 7200, luasGedung: 3900, karyawan: 260, pic: 'PIC Dummy H', telp: '0812-3456-0000', kontrakMulai: '2018-09-01', kontrakAkhir: '2028-08-31', status: 'Aktif' },
];

export const TENANT_OPTIONS = TENANT_SEED.map(t => t.nama);

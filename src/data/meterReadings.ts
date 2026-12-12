// Nilai meter per industri hasil konversi manual dari
// `sier_titik_koordinat.csv` (dummy dari dosen) — SENGAJA bukan import CSV
// saat runtime. Hanya nilainya yang diambil; posisi titik tetap dari marker
// terverifikasi di utilities.ts/mapGeo.ts (koordinat CSV tidak dipakai).
//
// Pemetaan: UA-<n>/UL-<n> melayani IND-<n> yang terhubung ke kavling terkait
// di CSV (K-01, K-04, K-08, K-11, K-13, K-14, K-15, K-16).

export type MeterStatus = 'Normal' | 'Waspada' | 'Gangguan' | 'Padam' | 'Offline';

export interface MeterReading {
  id: string; // UA-01 .. UL-08 (ID CSV, ditampilkan di UI untuk cross-check)
  jenis: 'Air' | 'Listrik';
  kavling: string;
  industriCsvId: string; // IND-01 ..
  status: MeterStatus;
  nilai: number;
  satuan: 'bar' | 'V';
  menitSejakPembaruan: number;
}

export const METER_READINGS: MeterReading[] = [
  { id: 'UA-01', jenis: 'Air', kavling: 'K-01', industriCsvId: 'IND-01', status: 'Normal', nilai: 3.1, satuan: 'bar', menitSejakPembaruan: 6 },
  { id: 'UL-01', jenis: 'Listrik', kavling: 'K-01', industriCsvId: 'IND-01', status: 'Normal', nilai: 392, satuan: 'V', menitSejakPembaruan: 8 },
  { id: 'UA-02', jenis: 'Air', kavling: 'K-04', industriCsvId: 'IND-02', status: 'Waspada', nilai: 1.6, satuan: 'bar', menitSejakPembaruan: 22 },
  { id: 'UL-02', jenis: 'Listrik', kavling: 'K-04', industriCsvId: 'IND-02', status: 'Normal', nilai: 388, satuan: 'V', menitSejakPembaruan: 12 },
  { id: 'UA-03', jenis: 'Air', kavling: 'K-08', industriCsvId: 'IND-03', status: 'Normal', nilai: 2.8, satuan: 'bar', menitSejakPembaruan: 17 },
  { id: 'UL-03', jenis: 'Listrik', kavling: 'K-08', industriCsvId: 'IND-03', status: 'Waspada', nilai: 342, satuan: 'V', menitSejakPembaruan: 18 },
  { id: 'UA-04', jenis: 'Air', kavling: 'K-11', industriCsvId: 'IND-04', status: 'Padam', nilai: 0, satuan: 'bar', menitSejakPembaruan: 70 },
  { id: 'UL-04', jenis: 'Listrik', kavling: 'K-11', industriCsvId: 'IND-04', status: 'Normal', nilai: 391, satuan: 'V', menitSejakPembaruan: 6 },
  { id: 'UA-05', jenis: 'Air', kavling: 'K-13', industriCsvId: 'IND-05', status: 'Normal', nilai: 3.4, satuan: 'bar', menitSejakPembaruan: 9 },
  { id: 'UL-05', jenis: 'Listrik', kavling: 'K-13', industriCsvId: 'IND-05', status: 'Padam', nilai: 0, satuan: 'V', menitSejakPembaruan: 55 },
  { id: 'UA-06', jenis: 'Air', kavling: 'K-14', industriCsvId: 'IND-06', status: 'Waspada', nilai: 1.2, satuan: 'bar', menitSejakPembaruan: 28 },
  { id: 'UL-06', jenis: 'Listrik', kavling: 'K-14', industriCsvId: 'IND-06', status: 'Waspada', nilai: 410, satuan: 'V', menitSejakPembaruan: 31 },
  { id: 'UA-07', jenis: 'Air', kavling: 'K-15', industriCsvId: 'IND-07', status: 'Normal', nilai: 2.5, satuan: 'bar', menitSejakPembaruan: 11 },
  { id: 'UL-07', jenis: 'Listrik', kavling: 'K-15', industriCsvId: 'IND-07', status: 'Normal', nilai: 385, satuan: 'V', menitSejakPembaruan: 11 },
  { id: 'UA-08', jenis: 'Air', kavling: 'K-16', industriCsvId: 'IND-08', status: 'Normal', nilai: 3, satuan: 'bar', menitSejakPembaruan: 7 },
  { id: 'UL-08', jenis: 'Listrik', kavling: 'K-16', industriCsvId: 'IND-08', status: 'Normal', nilai: 395, satuan: 'V', menitSejakPembaruan: 7 },
];

export const meterReading = (kavling: string, jenis: 'Air' | 'Listrik'): MeterReading | undefined =>
  METER_READINGS.find(m => m.kavling === kavling && m.jenis === jenis);

export const hasMeterPair = (kavling: string): boolean =>
  !!meterReading(kavling, 'Air') && !!meterReading(kavling, 'Listrik');

const STATUS_RANK: Record<MeterStatus, number> = {
  Normal: 0, Waspada: 1, Gangguan: 2, Padam: 3, Offline: 3,
};

const RANK_LABEL: MeterStatus[] = ['Normal', 'Waspada', 'Gangguan', 'Padam'];

// Aturan CSV (terverifikasi 8/8): status industri = terburuk pasangan UA/UL.
export const worstMeterStatus = (a: MeterStatus, b: MeterStatus): MeterStatus =>
  RANK_LABEL[Math.max(STATUS_RANK[a], STATUS_RANK[b])];

// Format nilai Indonesia: 3.1 -> "3,1", 392 -> "392".
export const formatMeterNilai = (m: MeterReading): string =>
  `${m.nilai.toLocaleString('id-ID')} ${m.satuan}`;

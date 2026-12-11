import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input, Select, Label } from '../ui/Input';
import type { Tenant } from '../../data/tenants';

interface TenantFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initial?: Tenant | null;
  onSubmit: (t: Omit<Tenant, 'id'>) => void;
  canSubmit: boolean;
}

const EMPTY: Omit<Tenant, 'id'> = {
  nama: '',
  bidang: '',
  produk: '',
  asal: 'PMDN',
  kavling: '',
  luasLahan: 0,
  luasGedung: 0,
  karyawan: 0,
  pic: '',
  telp: '',
  kontrakMulai: '',
  kontrakAkhir: '',
  status: 'Aktif',
};

export function TenantFormModal({ isOpen, onClose, initial, onSubmit, canSubmit }: TenantFormModalProps) {
  const [form, setForm] = useState<Omit<Tenant, 'id'>>(initial ? { ...initial } : EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form saat modal dibuka untuk industri berbeda.
  const [lastInit, setLastInit] = useState<string | null>(null);
  const initKey = initial?.id ?? 'new';
  if (isOpen && initKey !== lastInit) {
    setForm(initial ? { ...initial } : EMPTY);
    setErrors({});
    setLastInit(initKey);
  }
  if (!isOpen && lastInit !== null) setLastInit(null);

  const set = <K extends keyof Omit<Tenant, 'id'>>(key: K, value: Omit<Tenant, 'id'>[K]) =>
    setForm(f => ({ ...f, [key]: value }));

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.nama.trim()) e.nama = 'Nama industri wajib diisi';
    if (!form.kontrakMulai) e.kontrakMulai = 'Tanggal mulai wajib';
    if (!form.kontrakAkhir) e.kontrakAkhir = 'Tanggal akhir wajib';
    if (form.kontrakMulai && form.kontrakAkhir && form.kontrakAkhir <= form.kontrakMulai) {
      e.kontrakAkhir = 'Tanggal akhir harus setelah mulai';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSubmit({
      ...form,
      luasLahan: Number(form.luasLahan) || 0,
      luasGedung: Number(form.luasGedung) || 0,
      karyawan: Number(form.karyawan) || 0,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initial ? 'Edit industri' : 'Tambah industri baru'}
      subtitle={initial ? `Perbarui data ${initial.nama}` : 'Daftarkan industri baru kawasan SIER'}
      size="lg"
    >
      <div className="space-y-3">
        <div>
          <Label htmlFor="t-nama">Nama perusahaan *</Label>
          <Input id="t-nama" value={form.nama} onChange={e => set('nama', e.target.value)} placeholder="PT Contoh Sejahtera" error={errors.nama} />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="t-bidang">Sektor / bidang usaha</Label>
            <Input id="t-bidang" value={form.bidang} onChange={e => set('bidang', e.target.value)} placeholder="Makanan & minuman" />
          </div>
          <div>
            <Label htmlFor="t-asal">Asal modal</Label>
            <Select id="t-asal" value={form.asal} onChange={e => set('asal', e.target.value as Tenant['asal'])}>
              <option value="PMDN">PMDN (dalam negeri)</option>
              <option value="PMA">PMA (asing)</option>
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="t-produk">Produk yang dijual</Label>
          <Input id="t-produk" value={form.produk} onChange={e => set('produk', e.target.value)} placeholder="Mi instan, bumbu, saus" />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="t-kavling">Kavling</Label>
            <Input id="t-kavling" value={form.kavling} onChange={e => set('kavling', e.target.value.toUpperCase())} placeholder="K-01" />
          </div>
          <div>
            <Label htmlFor="t-lahan">Luas lahan (m²)</Label>
            <Input id="t-lahan" type="number" min={0} value={form.luasLahan || ''} onChange={e => set('luasLahan', Number(e.target.value))} placeholder="8000" />
          </div>
          <div>
            <Label htmlFor="t-gedung">Luas gedung (m²)</Label>
            <Input id="t-gedung" type="number" min={0} value={form.luasGedung || ''} onChange={e => set('luasGedung', Number(e.target.value))} placeholder="4500" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="t-karyawan">Karyawan</Label>
            <Input id="t-karyawan" type="number" min={0} value={form.karyawan || ''} onChange={e => set('karyawan', Number(e.target.value))} placeholder="300" />
          </div>
          <div>
            <Label htmlFor="t-pic">PIC</Label>
            <Input id="t-pic" value={form.pic} onChange={e => set('pic', e.target.value)} placeholder="Nama PIC" />
          </div>
          <div>
            <Label htmlFor="t-telp">Kontak</Label>
            <Input id="t-telp" value={form.telp} onChange={e => set('telp', e.target.value)} placeholder="0812-xxxx-xxxx" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="t-mulai">Kontrak mulai *</Label>
            <Input id="t-mulai" type="date" value={form.kontrakMulai} onChange={e => set('kontrakMulai', e.target.value)} error={errors.kontrakMulai} />
          </div>
          <div>
            <Label htmlFor="t-akhir">Kontrak berakhir *</Label>
            <Input id="t-akhir" type="date" value={form.kontrakAkhir} onChange={e => set('kontrakAkhir', e.target.value)} error={errors.kontrakAkhir} />
          </div>
        </div>

        <div>
          <Label htmlFor="t-status">Status kontrak</Label>
          <Select id="t-status" value={form.status} onChange={e => set('status', e.target.value as Tenant['status'])}>
            <option value="Aktif">Aktif</option>
            <option value="Segera berakhir">Segera berakhir</option>
            <option value="Berakhir">Berakhir</option>
          </Select>
        </div>

        {!canSubmit && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            Hanya Operator / Manajemen yang dapat menyimpan perubahan industri.
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button variant="secondary" onClick={onClose}>Batal</Button>
          <Button variant="primary" onClick={handleSubmit} disabled={!canSubmit}>
            {initial ? 'Simpan perubahan' : 'Tambah industri'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

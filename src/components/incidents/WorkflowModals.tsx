import { useState } from 'react';
import { useAppStore } from '../../store/appStore';
import { Modal, Button, Textarea } from '../ui';
import { getIncidentModel, formatTime } from '../../data/initialData';
import type { SIERItem } from '../../types';
import type { UtilityTask } from '../../data/utilities';

// Adapter: task utilitas TSK-* ditampilkan Fix/ReviewModal yang sama persis.
function taskToItem(t: UtilityTask): SIERItem {
  return {
    kind: 'aset',
    id: t.id,
    lok: t.sourceLabel,
    lokCode: t.sourceLabel,
    jenis: t.type,
    kategori: t.type,
    pic: t.pic,
    flow: t.status === 'Baru' ? 'Terdeteksi' : t.status,
    masalah: t.description,
    status: t.faultStatus,
    ins: true,
    age0: 0,
    nama: '',
    sev: t.severity,
    conf: null,
    src: 'Tugas utilitas',
    log: [],
    updAt: t.createdAt,
    wo: t.id,
    assignedAt: t.assignedAt ?? undefined,
    photo: t.photo ?? undefined,
    note: t.note,
    safe: t.safe,
    by: t.by,
    submitAt: t.submitAt ?? undefined,
    approvedBy: t.approvedBy ?? undefined,
    closedAt: t.closedAt ?? undefined,
    rejects: t.rejects,
    rejectReason: t.rejectReason,
  } as unknown as SIERItem;
}

// Kecilkan foto bukti: maks 800px sisi terpanjang, JPEG kualitas 0.7.
function resizePhoto(dataUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const max = 800;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject(new Error('canvas tidak tersedia')); return; }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => reject(new Error('gambar tidak valid'));
    img.src = dataUrl;
  });
}

export function WorkflowModals() {
  const fixTargetId = useAppStore(s => s.fixTargetId);
  const reviewTargetId = useAppStore(s => s.reviewTargetId);
  // key meremount modal saat target berganti sehingga state form ikut ter-reset.
  return (
    <>
      <FixModal key={fixTargetId ?? 'no-fix'} />
      <ReviewModal key={reviewTargetId ?? 'no-review'} />
    </>
  );
}

function FixModal() {
  const fixTargetId = useAppStore(s => s.fixTargetId);
  const items = useAppStore(s => s.items);
  const utilityTasks = useAppStore(s => s.utilityTasks);
  const user = useAppStore(s => s.user);
  const closeFix = useAppStore(s => s.closeFix);
  const finishItem = useAppStore(s => s.finishItem);
  const finishUtilityTask = useAppStore(s => s.finishUtilityTask);
  const rawTask = utilityTasks.find(t => t.id === fixTargetId);
  const item = items.find(x => x.id === fixTargetId) || (rawTask ? taskToItem(rawTask) : undefined);
  const [photo, setPhoto] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [safe, setSafe] = useState(false);
  const pushToast = useAppStore(s => s.pushToast);

  if (!item) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : null;
      if (!raw) return;
      // Kecilkan dulu (maks 800px, JPEG 0.7) agar tidak meluapkan localStorage.
      resizePhoto(raw)
        .then(resized => {
          if (resized.length > 2_000_000) {
            pushToast('Foto masih terlalu besar setelah dikecilkan. Coba gambar lain.', 'error');
            return;
          }
          setPhoto(resized);
        })
        .catch(() => {
          if (raw.length <= 2_000_000) setPhoto(raw);
          else pushToast('Foto tidak dapat diproses. Coba gambar lain.', 'error');
        });
    };
    reader.readAsDataURL(file);
  };

  return (
    <Modal
      isOpen={!!fixTargetId}
      onClose={closeFix}
      title={(item.rejects ? 'Kirim ulang foto perbaikan ' : 'Unggah foto perbaikan ') + (item.wo || item.id)}
      subtitle={`${item.lokCode || item.lok} · ${item.masalah} · ${user?.name || '-'}${item.rejects ? ' · ditolak sebelumnya: ' + item.rejectReason : ''}`}
      size="md"
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-sier-dark mb-1">Foto bukti perbaikan (wajib)</label>
          <div className="border-2 border-dashed border-sier-border rounded-lg p-4 text-center text-sier-gray">
            {photo ? (
              <img src={photo} alt="Pratinjau foto bukti" className="max-h-[220px] mx-auto rounded-lg" />
            ) : (
              <span className="text-sm">Belum ada foto</span>
            )}
            <input type="file" accept="image/*" capture="environment" onChange={handleFile} className="mt-3 block mx-auto text-xs" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-sier-dark mb-1">Catatan perbaikan</label>
          <Textarea
            rows={3}
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="Contoh: saluran dibersihkan, genangan surut, ruas aman dilalui"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-sier-dark cursor-pointer">
          <input type="checkbox" checked={safe} onChange={e => setSafe(e.target.checked)} />
          Lokasi aman dan ruas dapat dibuka kembali
        </label>

        <p className="text-xs text-sier-gray">
          Foto akan dikirim ke Command Center. Kendala baru dinyatakan selesai setelah operator menyetujui foto.
        </p>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={closeFix}>Batal</Button>
          <Button variant="primary" disabled={!photo} onClick={() => photo && (rawTask ? finishUtilityTask(item.id, photo, note.trim(), safe) : finishItem(item.id, photo, note.trim(), safe))}>
            Kirim ke Command Center
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function ReviewModal() {
  const reviewTargetId = useAppStore(s => s.reviewTargetId);
  const items = useAppStore(s => s.items);
  const utilityTasks = useAppStore(s => s.utilityTasks);
  const user = useAppStore(s => s.user);
  const time = useAppStore(s => s.time);
  const closeReview = useAppStore(s => s.closeReview);
  const approveItem = useAppStore(s => s.approveItem);
  const rejectItem = useAppStore(s => s.rejectItem);
  const approveUtilityTask = useAppStore(s => s.approveUtilityTask);
  const rejectUtilityTask = useAppStore(s => s.rejectUtilityTask);
  const rawTask = utilityTasks.find(t => t.id === reviewTargetId);
  const item = items.find(x => x.id === reviewTargetId) || (rawTask ? taskToItem(rawTask) : undefined);
  const [checked, setChecked] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!item) return null;

  const isOp = user?.role === 'op';
  const model = item.kind === 'inc' ? getIncidentModel(item, time) : null;

  const handleApprove = () => {
    if (!checked) {
      setError('Centang pengecekan foto, CCTV/sensor terlebih dahulu.');
      return;
    }
    if (rawTask) approveUtilityTask(item.id); else approveItem(item.id);
  };

  const handleReject = () => {
    const r = reason.trim();
    if (!r) {
      setError('Tulis alasan penolakan agar PIC tahu apa yang harus diperbaiki.');
      return;
    }
    if (rawTask) rejectUtilityTask(item.id, r); else rejectItem(item.id, r);
  };

  return (
    <Modal
      isOpen={!!reviewTargetId}
      onClose={closeReview}
      title={'Verifikasi perbaikan ' + (item.wo || item.id)}
      subtitle={`${item.lokCode || item.lok} · ${item.masalah} · foto dikirim ${item.by} pukul ${formatTime(item.submitAt || 0)} · PIC ${item.pic}`}
      size="lg"
    >
      <div className="space-y-4">
        {item.photo && (
          <img src={item.photo} alt="Foto bukti perbaikan dari PIC" className="w-full max-h-[320px] object-contain bg-sier-card rounded-lg" />
        )}

        <div className="grid grid-cols-3 gap-2">
          <div className="p-2 bg-sier-card rounded-lg">
            <b className="block text-sm">{item.safe ? 'Ya' : 'Belum'}</b>
            <span className="text-[11px] text-sier-gray">PIC menyatakan lokasi aman</span>
          </div>
          <div className="p-2 bg-sier-card rounded-lg">
            <b className="block text-sm">{model ? model.size[0][1] : item.kind === 'aset' ? item.status : '-'}</b>
            <span className="text-[11px] text-sier-gray">{model ? 'kondisi terkini (' + model.size[0][0].toLowerCase() + ')' : 'status aset'}</span>
          </div>
          <div className="p-2 bg-sier-card rounded-lg">
            <b className="block text-sm">{item.rejects || 0}×</b>
            <span className="text-[11px] text-sier-gray">pernah ditolak</span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-sier-dark mb-1">Catatan PIC</label>
          <div className="bg-sier-card rounded-lg px-3 py-2 text-sm text-sier-dark">{item.note || '(tanpa catatan)'}</div>
        </div>

        <label className="flex items-center gap-2 text-sm text-sier-dark cursor-pointer">
          <input type="checkbox" checked={checked} disabled={!isOp} onChange={e => setChecked(e.target.checked)} />
          Foto sesuai lokasi &amp; kendala, dan sudah dicek lewat CCTV/sensor
        </label>

        <div>
          <label className="block text-xs font-semibold text-sier-dark mb-1">Alasan bila ditolak</label>
          <Textarea
            rows={2}
            value={reason}
            disabled={!isOp}
            onChange={e => setReason(e.target.value)}
            placeholder="Contoh: foto kurang jelas, genangan masih terlihat di CCTV"
          />
        </div>

        {error && <p className="text-xs text-sier-red">{error}</p>}
        {!isOp && <p className="text-xs text-sier-amber">Hanya Operator Command Center yang dapat menyetujui atau menolak.</p>}

        <div className="flex justify-end gap-2 flex-wrap pt-2">
          <Button variant="secondary" onClick={closeReview}>Tutup</Button>
          {isOp && (
            <>
              <Button variant="danger" onClick={handleReject}>Tolak · perlu perbaikan ulang</Button>
              <Button variant="primary" onClick={handleApprove}>Setujui &amp; tutup kendala</Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

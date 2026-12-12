import { useAppStore } from '../../store/appStore';
import { Button } from '../ui';
import type { SIERItem } from '../../types';
import type { UtilityTask } from '../../data/utilities';

export function ActionButtons({ item, size = 'sm' }: { item: SIERItem; size?: 'sm' | 'md' }) {
  const { user, verifyItem, startItem, openFix, openReview } = useAppStore();
  const role = user?.role || '';

  if (item.flow === 'Terdeteksi') {
    return (
      <Button size={size} variant={role === 'op' ? 'primary' : 'secondary'} onClick={() => verifyItem(item.id)}>
        Verifikasi
      </Button>
    );
  }
  if (item.flow === 'Ditugaskan') {
    return (
      <Button size={size} variant={role === item.pic ? 'primary' : 'secondary'} onClick={() => startItem(item.id)}>
        Mulai penanganan
      </Button>
    );
  }
  if (item.flow === 'Dalam penanganan') {
    return (
      <Button size={size} variant="primary" onClick={() => openFix(item.id)}>
        {item.rejects ? 'Kirim ulang foto' : 'Unggah foto perbaikan'}
      </Button>
    );
  }
  if (item.flow === 'Menunggu verifikasi') {
    if (role === 'op') {
      return (
        <Button size={size} variant="primary" onClick={() => openReview(item.id)}>
          Tinjau foto &amp; verifikasi
        </Button>
      );
    }
    return (
      <span className="inline-flex items-center gap-2">
        <span className="text-xs text-sier-gray">Menunggu verifikasi Command Center</span>
        <Button size={size} variant="secondary" onClick={() => openReview(item.id)}>Tinjau</Button>
      </span>
    );
  }
  if (item.flow === 'Selesai' && item.photo) {
    return <span className="text-xs text-sier-green">✔ {item.approvedBy || 'Disetujui Command Center'}</span>;
  }
  return null;
}

// Adapter untuk task utilitas TSK-*: tombol & gating sama persis dengan alur kejadian.
export function TaskActionButtons({ task, size = 'sm' }: { task: UtilityTask; size?: 'sm' | 'md' }) {
  const { user, verifyUtilityTask, startUtilityTask, openFix, openReview } = useAppStore();
  const role = user?.role || '';

  if (task.status === 'Baru') {
    const can = role === 'op';
    return (
      <Button size={size} variant={can ? 'primary' : 'secondary'} disabled={!can} title={can ? undefined : 'Hanya Operator yang dapat memverifikasi'} onClick={() => verifyUtilityTask(task.id)}>
        Verifikasi
      </Button>
    );
  }
  if (task.status === 'Ditugaskan') {
    const can = role === task.pic;
    return (
      <Button size={size} variant={can ? 'primary' : 'secondary'} disabled={!can} title={can ? undefined : `Hanya PIC ${task.pic} yang dapat memulai`} onClick={() => startUtilityTask(task.id)}>
        Mulai penanganan
      </Button>
    );
  }
  if (task.status === 'Dalam penanganan') {
    const can = role === task.pic;
    return (
      <Button size={size} variant={can ? 'primary' : 'secondary'} disabled={!can} title={can ? undefined : `Hanya PIC ${task.pic} yang dapat mengirim foto`} onClick={() => openFix(task.id)}>
        {task.rejects ? 'Kirim ulang foto' : 'Unggah foto perbaikan'}
      </Button>
    );
  }
  if (task.status === 'Menunggu verifikasi') {
    if (role === 'op') {
      return (
        <Button size={size} variant="primary" onClick={() => openReview(task.id)}>
          Tinjau foto &amp; verifikasi
        </Button>
      );
    }
    return (
      <span className="inline-flex items-center gap-2">
        <span className="text-xs text-sier-gray">Menunggu verifikasi Command Center</span>
        <Button size={size} variant="secondary" onClick={() => openReview(task.id)}>Tinjau</Button>
      </span>
    );
  }
  if (task.status === 'Selesai' && task.photo) {
    return <span className="text-xs text-sier-green">✔ {task.approvedBy || 'Disetujui Command Center'}</span>;
  }
  return null;
}

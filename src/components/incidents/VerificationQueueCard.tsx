import { useAppStore } from '../../store/appStore';
import { Card, CardHeader, Badge } from '../ui';

export function VerificationQueueCard() {
  const { items, user, openReview } = useAppStore();
  const queue = items.filter(x => x.flow === 'Menunggu verifikasi');
  if (queue.length === 0) return null;

  const isOp = user?.role === 'op';

  return (
    <Card>
      <CardHeader title="Verifikasi perbaikan · Command Center" subtitle={`(${queue.length})`} />
      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {queue.map(it => (
          <button key={it.id} onClick={() => openReview(it.id)} className="k-item w-full">
            {it.photo ? (
              <img src={it.photo} alt={`Foto ${it.wo || it.id}`} className="w-14 h-11 object-cover rounded-md flex-shrink-0" />
            ) : (
              <div className="k-item-icon" style={{ background: '#F3F0FF' }}>📷</div>
            )}
            <div className="k-item-text">
              <strong>{it.wo || it.id} · {it.masalah}</strong>
              <span>{it.lokCode || it.lok} · dari {it.by} · menunggu</span>
            </div>
            <Badge variant="menunggu" size="sm">{isOp ? 'Tinjau' : 'Menunggu'}</Badge>
          </button>
        ))}
      </div>
    </Card>
  );
}

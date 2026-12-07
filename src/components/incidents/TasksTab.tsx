import { useAppStore } from '../../store/appStore';
import { Card, CardHeader, Badge, Button } from '../ui';
import { cn, formatTimeDisplay, getFlowBadgeClass, formatPercent, getSeverityColor } from '../../utils/helpers';
import { ageOf, getSeverity, getIncidentModel, formatTime } from '../../data/initialData';
import { useMemo } from 'react';
import type { IncidentItem } from '../../types';

export function TasksTab() {
  const { items, user, time, activeTab } = useAppStore();
  
  if (activeTab !== 't-tugas') return null;
  
  const incidents = items.filter((x): x is IncidentItem => x.kind === 'inc');
  const isPic = user && ['Teknik', 'Keamanan', 'Lingkungan', 'Bisnis'].includes(user.role);
  const wos = useMemo(() => incidents.filter(x => x.wo && (!isPic || x.pic === user.role)), [incidents, isPic, user?.role]);
  const done = useMemo(() => incidents.filter(x => x.flow === 'Selesai' && x.photo), [incidents]);
  const queue = useMemo(() => incidents.filter(x => x.flow === 'Menunggu verifikasi'), [incidents]);

  return (
    <div className="space-y-4">
      {/* Tasks Table */}
      <Card>
        <CardHeader title="Tugas PIC" />
        <div className="text-sm text-sier-gray mb-4">
          {isPic 
            ? `Masuk sebagai <b>${user?.name}</b>: menampilkan tugas unit ${user?.role}. Klik <b>Mulai penanganan</b> saat tiba, lalu <b>Unggah foto perbaikan</b>. Tugas selesai setelah Command Center menyetujui foto.`
            : 'Menampilkan semua tugas. Hanya PIC unit yang ditugaskan yang dapat menyelesaikan tugas.'
          }
        </div>
        
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>No. tugas</th>
                <th>Lokasi</th>
                <th>Kendala</th>
                <th>Keparahan</th>
                <th>Unit</th>
                <th>Status</th>
                <th>Ditugaskan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {wos.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-sier-gray">Belum ada tugas. Tugas dibuat otomatis setelah operator memverifikasi kendala.</td></tr>
              ) : (
                wos.map(it => (
                  <tr key={it.id}>
                    <td><strong>{it.wo}</strong></td>
                    <td>{it.lokCode || it.lok}</td>
                    <td>{it.masalah}</td>
                    <td><span className="px-2 py-1 rounded-full text-xs font-semibold" style={{ background: `${getSeverityColor(getSeverity(it, time))}20`, color: getSeverityColor(getSeverity(it, time)) }}>{getSeverity(it, time)}</span></td>
                    <td>{it.pic}</td>
                    <td><Badge variant={getFlowBadgeClass(it.flow) as any}>{it.flow}</Badge></td>
                    <td>{formatTimeDisplay(it.assignedAt || 0)}</td>
                    <td>
                      {it.flow === 'Ditugaskan' && <Button size="sm" variant="primary">Mulai penanganan</Button>}
                      {it.flow === 'Dalam penanganan' && <Button size="sm" variant="primary">{it.rejects ? 'Kirim ulang foto' : 'Unggah foto perbaikan'}</Button>}
                      {it.flow === 'Menunggu verifikasi' && <span className="text-sier-gray text-sm">Menunggu verifikasi Command Center</span>}
                      {it.flow === 'Selesai' && it.photo && <span className="text-sier-green text-sm">✔ Selesai</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Verification Queue */}
      <Card>
        <CardHeader title="Antrean verifikasi perbaikan (Command Center)" />
        {queue.length === 0 ? (
          <div className="text-center py-8 text-sier-gray">Tidak ada foto perbaikan yang menunggu verifikasi.</div>
        ) : (
          <div className="space-y-3">
            {queue.map(it => (
              <div key={it.id} className="border border-sier-border rounded-lg p-3">
                <div className="flex gap-3">
                  {it.photo && <img src={it.photo} alt="Foto bukti" className="w-20 h-14 object-cover rounded" />}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sier-dark">{it.wo} · {it.masalah} · {it.lokCode || it.lok}</p>
                    <p className="text-xs text-sier-gray">Dikirim {it.by} · {formatTimeDisplay(it.submitAt || 0)}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Badge variant="warning">Menunggu</Badge>
                    <Button size="sm" variant="primary">Tinjau &amp; verifikasi</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* History */}
      <Card>
        <CardHeader title="Riwayat perbaikan &amp; foto bukti" />
        {done.length === 0 ? (
          <div className="text-center py-8 text-sier-gray">Belum ada perbaikan yang disetujui Command Center.</div>
        ) : (
          <div className="space-y-3">
            {done.map(it => (
              <div key={it.id} className="grid grid-cols-[56px_1fr] gap-3 p-3 border border-sier-border rounded-lg bg-white">
                <img src={it.photo} alt={`Foto bukti ${it.wo}`} className="w-14 h-10 object-cover rounded" />
                <div>
                  <p className="font-medium text-sier-dark">{it.wo} · {it.lokCode || it.lok}</p>
                  <p className="text-xs text-sier-gray">{it.masalah}</p>
                  <p className="text-xs text-sier-gray">Foto oleh {it.by} · {formatTimeDisplay(it.submitAt || 0)}</p>
                  <p className="text-xs text-sier-green">Disetujui {it.approvedBy} · {formatTimeDisplay(it.closedAt || 0)}</p>
                  {it.rejects && <p className="text-xs text-sier-amber">Pernah ditolak {it.rejects}×</p>}
                  {it.note && <p className="text-xs text-sier-gray mt-1">{it.note}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
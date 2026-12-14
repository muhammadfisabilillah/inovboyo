import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ClipboardCheck, Clock3, FileCheck2, RotateCcw, ShieldCheck, Wrench } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { Badge, Button } from '../ui';
import { formatTimeDisplay, getFlowBadgeClass } from '../../utils/helpers';
import { getSeverity } from '../../data/initialData';
import { SLA_MINUTES, TASK_STATUS_COLOR, TASK_STATUS_ORDER, giliranHint, plainProblem, slaLabel, type TaskStatus, type UtilityTask } from '../../data/utilities';
import { ActionButtons, TaskActionButtons } from './ActionButtons';
import { EmergencyContacts } from './EmergencyContacts';

const displayStatus = (s: TaskStatus): string => (s === 'Baru' ? 'Terdeteksi' : s);

export function TasksTab() {
  const { items, user, time, activeTab, openReview, utilityTasks, resetUtilityTasks, setUtilityFocus, setActiveTab, focusedTaskId } = useAppStore();
  const [picFilter, setPicFilter] = useState<'Semua' | 'Teknik' | 'Keamanan'>(
    user?.role === 'Teknik' || user?.role === 'Keamanan' ? user.role : 'Semua',
  );
  const isPic = user && ['Teknik', 'Keamanan', 'Lingkungan', 'Bisnis'].includes(user.role);
  const wos = useMemo(() => items.filter(item => item.wo && (!isPic || item.pic === user?.role) && (picFilter === 'Semua' || item.pic === picFilter)), [items, isPic, user?.role, picFilter]);
  const queue = useMemo(() => items.filter(item => item.flow === 'Menunggu verifikasi' && (!isPic || item.pic === user?.role) && (picFilter === 'Semua' || item.pic === picFilter)), [items, isPic, user?.role, picFilter]);
  const done = useMemo(() => items.filter(item => item.flow === 'Selesai' && item.photo && (!isPic || item.pic === user?.role) && (picFilter === 'Semua' || item.pic === picFilter)), [items, isPic, user?.role, picFilter]);
  const activeCount = wos.filter(item => item.flow !== 'Selesai' && item.flow !== 'Menunggu verifikasi').length;

  // Tugas utilitas (Fase 4): satu alur Baru -> Ditugaskan -> Dikerjakan -> Selesai.
  const utilityFiltered = useMemo(
    () => utilityTasks.filter(t => picFilter === 'Semua' || t.pic === picFilter),
    [utilityTasks, picFilter],
  );
  const taskCounts = useMemo(() => Object.fromEntries(
    TASK_STATUS_ORDER.map(s => [s, utilityFiltered.filter(t => t.status === s).length]),
  ) as Record<TaskStatus, number>, [utilityFiltered]);

  useEffect(() => {
    if (!focusedTaskId) return;
    document.getElementById(`util-task-${focusedTaskId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusedTaskId, picFilter]);

  const lihatDiPeta = (t: UtilityTask) => {
    setUtilityFocus({ id: t.mapId, lat: t.lat, lon: t.lon, nonce: Date.now() });
    setActiveTab('t-peta');
  };

  if (activeTab !== 't-tugas') return null;

  return (
    <div className="mx-auto max-w-[1480px] space-y-5 pb-8">
      <section className="relative overflow-hidden rounded-2xl bg-[#102C35] px-6 py-5 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -right-14 -top-20 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-teal-100">
              <ClipboardCheck className="h-3.5 w-3.5" /> Pelaksanaan lapangan
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.7rem]">Tugas PIC</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              {isPic
                ? `Masuk sebagai ${user?.name}: tugas unit ${user?.role}. Mulai penanganan saat tiba, lalu kirim foto bukti untuk diverifikasi Command Center.`
                : 'Pantau tugas seluruh unit. Hanya PIC unit yang ditugaskan dapat memperbarui dan menyelesaikan tugas.'}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Summary value={wos.filter(i => i.flow === 'Ditugaskan').length + utilityFiltered.filter(t => t.status === 'Ditugaskan').length} label="Ditugaskan" />
            <Summary value={activeCount + utilityFiltered.filter(t => t.status === 'Dalam penanganan').length} label="Ditangani" />
            <Summary value={queue.length + utilityFiltered.filter(t => t.status === 'Menunggu verifikasi').length} label="Verifikasi" />
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-teal-700" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Daftar penugasan</h2>
              <p className="text-[11px] text-slate-500">Tugas dan status tindak lanjut</p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{wos.length + utilityFiltered.length} tugas</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
          <span className="text-[11px] font-semibold text-slate-500">PIC:</span>
          {(['Semua', 'Teknik', 'Keamanan'] as const).map(pic => (
            <button
              key={pic}
              type="button"
              aria-pressed={picFilter === pic}
              onClick={() => setPicFilter(pic)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${picFilter === pic ? 'bg-teal-700 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
            >
              {pic}
            </button>
          ))}
          <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden="true" />
          {TASK_STATUS_ORDER.map(s => (
            <span key={s} className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: `${TASK_STATUS_COLOR[s]}1A`, color: TASK_STATUS_COLOR[s] }}>
              {displayStatus(s)} · {taskCounts[s]}
            </span>
          ))}
          <Button size="sm" variant="ghost" className="ml-auto" onClick={resetUtilityTasks}>
            <RotateCcw className="mr-1.5 inline h-3.5 w-3.5" />Reset demo
          </Button>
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
                <th>Sisa SLA</th>
                <th>Waktu</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {wos.length === 0 && utilityFiltered.length === 0 ? (
                <tr><td colSpan={9} className="py-10 text-center text-sm text-slate-500">Belum ada tugas. Tugas dibuat otomatis setelah operator memverifikasi kendala.</td></tr>
              ) : (
                <>
                {wos.map(item => (
                  <tr key={item.id}>
                    <td><strong>{item.wo}</strong></td>
                    <td>{item.lokCode || item.lok}</td>
                    <td>{item.masalah}{item.kind === 'inc' && <EmergencyContacts type={item.type} />}</td>
                    <td>
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${getSeverity(item, time) === 'HIGH' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'}`}>
                        {getSeverity(item, time)}
                      </span>
                    </td>
                    <td>{item.pic}</td>
                    <td><Badge variant={getFlowBadgeClass(item.flow) as any}>{item.flow}</Badge></td>
                    <td className="whitespace-nowrap tabular-nums" style={{ color: item.assignedAt != null && SLA_MINUTES - (time - item.assignedAt) <= 0 ? '#C92A2A' : item.assignedAt != null && SLA_MINUTES - (time - item.assignedAt) <= 30 ? '#B45309' : undefined, fontWeight: 600 }}>{slaLabel(item.flow, item.assignedAt, time)}</td>
                    <td className="whitespace-nowrap">{formatTimeDisplay(item.assignedAt || 0)}</td>
                    <td><ActionButtons item={item} /></td>
                  </tr>
                ))}
                {utilityFiltered.map(task => (
                  <tr key={task.id} id={`util-task-${task.id}`} className={focusedTaskId === task.id ? 'bg-amber-50 shadow-[inset_0_0_0_1px_#F59F00]' : undefined}>
                    <td><strong>{task.id}</strong><br /><span className="text-xs text-slate-500">{task.type}</span></td>
                    <td>{task.sourceLabel}</td>
                    <td><span title={task.description}>{plainProblem(task)}</span><br /><span className="text-[11px] text-slate-400">{giliranHint(task)}</span></td>
                    <td>
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${task.severity === 'HIGH' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'}`}>
                        {task.severity}
                      </span>
                    </td>
                    <td>{task.pic}</td>
                    <td>
                      <span className="inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: TASK_STATUS_COLOR[task.status] }}>{displayStatus(task.status)}</span>
                    </td>
                    <td className="whitespace-nowrap tabular-nums" style={{ color: task.assignedAt != null && SLA_MINUTES - (time - task.assignedAt) <= 0 ? '#C92A2A' : task.assignedAt != null && SLA_MINUTES - (time - task.assignedAt) <= 30 ? '#B45309' : undefined, fontWeight: 600 }}>{slaLabel(task.status, task.assignedAt, time)}</td>
                    <td className="whitespace-nowrap tabular-nums">{formatTimeDisplay(task.createdAt)}</td>
                    <td>
                      <div className="flex flex-wrap items-center gap-1">
                        <TaskActionButtons task={task} />
                        <Button size="sm" variant="ghost" onClick={() => lihatDiPeta(task)}>
                          <ArrowUpRight className="mr-1 inline h-3.5 w-3.5" />Peta
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                </>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <article className="overflow-hidden rounded-xl border border-amber-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
          <div className="flex items-center justify-between gap-3 border-b border-amber-100 bg-amber-50/60 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-amber-700" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Antrean verifikasi</h2>
                <p className="text-[11px] text-slate-500">Foto bukti yang dikirim PIC</p>
              </div>
            </div>
            <Badge variant="warning">{queue.length} menunggu</Badge>
          </div>
          <div className="space-y-3 p-4">
            {queue.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">Tidak ada foto perbaikan yang menunggu verifikasi.</p>
            ) : (
              queue.map(item => (
                <div key={item.id} className="flex flex-col gap-3 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center">
                  {item.photo && <img src={item.photo} alt="Foto bukti" className="h-16 w-24 rounded-md object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{item.wo} · {item.masalah}</p>
                    <p className="text-xs text-slate-500">{item.lokCode || item.lok} · Dikirim {item.by} · {formatTimeDisplay(item.submitAt || 0)}</p>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => openReview(item.id)}>Tinjau &amp; verifikasi</Button>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
          <div className="flex items-center justify-between gap-3 border-b border-emerald-100 bg-emerald-50/60 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-emerald-700" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Riwayat perbaikan &amp; foto bukti</h2>
                <p className="text-[11px] text-slate-500">Disetujui Command Center</p>
              </div>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-emerald-700">{done.length} selesai</span>
          </div>
          <div className="max-h-[440px] space-y-3 overflow-auto p-4">
            {done.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">Belum ada perbaikan yang disetujui Command Center.</p>
            ) : (
              done.map(item => (
                <div key={item.id} className="grid grid-cols-[64px_1fr] gap-3 rounded-lg border border-slate-200 p-3">
                  <img src={item.photo} alt={`Foto bukti ${item.wo}`} className="h-12 w-16 rounded object-cover" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{item.wo} · {item.lokCode || item.lok}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{item.masalah}</p>
                    <p className="mt-1 text-[11px] text-slate-500">Foto oleh {item.by} · {formatTimeDisplay(item.submitAt || 0)}</p>
                    <p className="text-[11px] text-emerald-700"><ShieldCheck className="mr-1 inline h-3 w-3" />Disetujui {item.approvedBy} · {formatTimeDisplay(item.closedAt || 0)}</p>
                    {item.rejects && <p className="mt-1 text-[11px] text-amber-700">Pernah ditolak {item.rejects}×</p>}
                    {item.note && <p className="mt-1 text-xs text-slate-500">{item.note}</p>}
                  </div>
                </div>
              ))
            )}
          </div>
        </article>
      </section>
    </div>
  );
}

function Summary({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-[72px] rounded-xl border border-white/10 bg-white/5 px-3 py-2">
      <p className="text-lg font-semibold tabular-nums text-white">{value}</p>
      <p className="text-[10px] text-slate-400">{label}</p>
    </div>
  );
}

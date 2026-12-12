import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Download,
  FileBarChart2,
  FileText,
  Gauge,
  RotateCcw,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAppStore } from '../../store/appStore';
import { getEdgeStates, buildReport, formatTime } from '../../data/initialData';
import { ALL_MAP_POINTS, effectiveStatus, freshnessRecords } from '../../data/utilities';
import { ReportDownloadButtons } from './ReportDownloadButtons';
import { Input } from '../ui';

export function ReportsTab() {
  const { items, time, routeFrom, routeTo, activeTab, user, pushToast, utilityTasks } = useAppStore();
  const [manualInputs, setManualInputs] = useState<Record<string, string>>({});
  const [dashcamInputs, setDashcamInputs] = useState<Record<string, string>>({});
  const edgeStates = useMemo(() => getEdgeStates(items, time), [items, time]);
  // Fase 5: metrik membaca sumber yang sama dengan peta & tab Tugas.
  const effCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of ALL_MAP_POINTS) {
      const s = effectiveStatus(p, utilityTasks);
      counts[s] = (counts[s] ?? 0) + 1;
    }
    return counts;
  }, [utilityTasks]);
  const faultyCount = (effCounts.Gangguan ?? 0) + (effCounts.Padam ?? 0) + (effCounts.Offline ?? 0);
  const openTasks = utilityTasks.filter(t => t.status !== 'Selesai');
  const doneTasks = utilityTasks.filter(t => t.status === 'Selesai');
  const waitingTasks = utilityTasks.filter(t => t.status === 'Menunggu verifikasi');
  const fresh = freshnessRecords();
  const staleCount = fresh.filter(r => r.ageMin > 15).length;
  const oldestFresh = fresh.reduce((m, r) => (r.ageMin > m.ageMin ? r : m), fresh[0]);
  const closedRoadCount = Object.values(edgeStates).filter(status => status === 'tutup').length;

  const efficiency = useMemo(() => {
    const values = (inputs: Record<string, string>) => Object.values(inputs)
      .map(value => Number(value))
      .filter(value => Number.isFinite(value) && value >= 0);
    const manual = values(manualInputs);
    const dashcam = values(dashcamInputs);
    if (!manual.length || !dashcam.length) return null;
    const avgManual = manual.reduce((sum, value) => sum + value, 0) / manual.length;
    const avgDashcam = dashcam.reduce((sum, value) => sum + value, 0) / dashcam.length;
    const eff = avgManual === 0 ? null : ((avgManual - avgDashcam) / avgManual) * 100;
    return { avgManual, avgDashcam, eff };
  }, [manualInputs, dashcamInputs]);

  if (activeTab !== 't-lap') return null;

  const snapshot = { items, time, routeFrom, routeTo, edgeStates, generatedBy: user?.name || '-', utilityTasks };
  const report = buildReport(items, time, routeFrom, routeTo, edgeStates, user?.name || '-', utilityTasks);

  const setTrial = (kind: 'manual' | 'dashcam', index: number, value: string) => {
    const key = `${kind === 'manual' ? 'm' : 'd'}${index}`;
    const setter = kind === 'manual' ? setManualInputs : setDashcamInputs;
    setter(current => ({ ...current, [key]: value }));
  };

  const resetTrials = () => {
    setManualInputs({});
    setDashcamInputs({});
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(report);
      pushToast('Laporan disalin ke clipboard.', 'success');
    } catch {
      pushToast('Clipboard tidak tersedia. Coba unduh PDF, Excel, atau TXT.', 'error');
    }
  };

  const downloadTxt = () => {
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `Laporan_Kawasan_SIER_${formatTime(time).replace(':', '')}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
    pushToast('Berkas .txt mulai diunduh.', 'success');
  };

  const metrics = [
    { label: 'Titik bermasalah', value: `${faultyCount} dari ${ALL_MAP_POINTS.length} titik`, note: `${effCounts.Gangguan ?? 0} gangguan · ${effCounts.Padam ?? 0} padam · ${effCounts.Offline ?? 0} offline`, icon: AlertTriangle, tone: faultyCount ? 'amber' : 'green' },
    { label: 'Tugas aktif', value: `${openTasks.length}/${utilityTasks.length}`, note: `Teknik ${openTasks.filter(t => t.pic === 'Teknik').length} · Keamanan ${openTasks.filter(t => t.pic === 'Keamanan').length}`, icon: ClipboardCheck, tone: openTasks.length ? 'amber' : 'green' },
    { label: 'Tugas selesai', value: String(doneTasks.length), note: 'Foto bukti: placeholder dummy', icon: CheckCircle2, tone: 'green' },
    { label: 'Data diperbarui', value: `${staleCount}/${fresh.length}`, note: `lebih dari 15 mnt: ${staleCount}, terlama ${oldestFresh.id} ${oldestFresh.ageMin} mnt`, icon: Timer, tone: staleCount ? 'amber' : 'green' },
    { label: 'Ruas ditutup', value: String(closedRoadCount), note: 'Berdasarkan status lalu lintas aktif', icon: BarChart3, tone: closedRoadCount ? 'red' : 'green' },
  ] as const;

  return (
    <div className="mx-auto max-w-[1480px] space-y-6 pb-8">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0D2B34] via-[#102C35] to-[#115E6B] px-6 py-5 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-4 top-0 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-teal-100">
              <FileBarChart2 className="h-3.5 w-3.5" /> Pusat laporan
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.7rem]">Ringkasan kondisi kawasan</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">Pantau indikator utama, susun laporan, dan unduh data untuk ditindaklanjuti.</p>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <Clock3 className="h-5 w-5 text-teal-200" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Jam kawasan</p>
              <p className="font-mono text-lg font-semibold text-white">{formatTime(time)}</p>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Indikator kondisi kawasan">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Kondisi saat ini</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">Indikator utama</h2>
          </div>
          <p className="text-right text-[11px] text-slate-500">Memperbarui mengikuti simulasi</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {metrics.map(metric => {
            const Icon = metric.icon;
            const toneClass = metric.tone === 'red' ? 'bg-rose-50 text-rose-700' : metric.tone === 'amber' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700';
            return (
              <article key={metric.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(16,42,50,0.04)] transition-shadow hover:shadow-[0_10px_24px_-12px_rgba(11,47,54,0.25)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500">{metric.label}</p>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${toneClass}`}><Icon className="h-4 w-4" /></span>
                </div>
                <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">{metric.value}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{metric.note}</p>
              </article>
            );
          })}
        </div>
      </section>

      {(waitingTasks.length > 0 || doneTasks.length > 0) && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article className="overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
            <div className="border-b border-violet-100 bg-violet-50/60 px-5 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Menunggu verifikasi ({waitingTasks.length})</h2>
              <p className="text-[11px] text-slate-500">Foto bukti dari PIC, menunggu persetujuan operator</p>
            </div>
            <div className="space-y-2 p-4">
              {waitingTasks.length === 0 ? (
                <p className="py-3 text-center text-xs text-slate-500">Tidak ada foto yang menunggu.</p>
              ) : waitingTasks.map(t => (
                <div key={t.id} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2">
                  {t.photo
                    ? <img src={t.photo} alt={`Foto bukti ${t.id}`} className="h-12 w-16 rounded object-cover" />
                    : <span className="flex h-12 w-16 items-center justify-center rounded bg-slate-100 text-[9px] font-semibold text-slate-400">FOTO DUMMY</span>}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">{t.id} · {t.sourceLabel}</p>
                    <p className="text-[11px] text-slate-500">oleh {t.by || '-'} · {formatTime(t.submitAt ?? 0)} · PIC {t.pic}</p>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
            <div className="border-b border-emerald-100 bg-emerald-50/60 px-5 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Perbaikan disetujui ({doneTasks.length})</h2>
              <p className="text-[11px] text-slate-500">Selesai setelah operator menyetujui foto bukti</p>
            </div>
            <div className="space-y-2 p-4">
              {doneTasks.length === 0 ? (
                <p className="py-3 text-center text-xs text-slate-500">Belum ada perbaikan yang disetujui.</p>
              ) : doneTasks.map(t => (
                <div key={t.id} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2">
                  {t.photo
                    ? <img src={t.photo} alt={`Foto bukti ${t.id}`} className="h-12 w-16 rounded object-cover" />
                    : <span className="flex h-12 w-16 items-center justify-center rounded bg-slate-100 text-[9px] font-semibold text-slate-400">FOTO DUMMY</span>}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">{t.id} · {t.sourceLabel}</p>
                    <p className="text-[11px] text-slate-500">oleh {t.by || '-'} · disetujui {t.approvedBy || '-'} {formatTime(t.closedAt ?? t.doneAt ?? 0)}</p>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </section>
      )}

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(360px,0.8fr)]">
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><FileText className="h-5 w-5" /></span>
              <div>
                <h2 className="font-semibold text-slate-900">Laporan kondisi kawasan</h2>
                <p className="mt-0.5 text-xs text-slate-500">Disusun otomatis dari titik peta, tugas utilitas, dan status ruas.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <ReportDownloadButtons snapshot={snapshot} onExported={() => pushToast('Berkas laporan mulai diunduh.', 'success')} onError={message => pushToast(message, 'error')} />
              <button onClick={downloadTxt} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><Download className="h-4 w-4" /> Unduh TXT</button>
              <button onClick={copyReport} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><ArrowUpRight className="h-4 w-4" /> Salin</button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"><CheckCircle2 className="h-3 w-3 text-emerald-600" /> Data langsung</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"><Timer className="h-3 w-3 text-sky-600" /> Waktu kejadian lengkap</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"><FileBarChart2 className="h-3 w-3 text-teal-700" /> PDF & Excel</span>
          </div>
          <pre className="max-h-[520px] min-h-[340px] overflow-auto whitespace-pre-wrap bg-gradient-to-br from-[#0D2B34] via-[#102C35] to-[#115E6B] px-5 py-4 font-mono text-[11px] leading-relaxed text-teal-50">{report}</pre>
          <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">
            <ArrowDownToLine className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
            Data dummy/ilustrasi untuk demonstrasi, bukan kondisi operasional sebenarnya.
          </div>
        </article>

        <EfficiencyPanel
          manualInputs={manualInputs}
          dashcamInputs={dashcamInputs}
          efficiency={efficiency}
          onChange={setTrial}
          onReset={resetTrials}
        />
      </section>
    </div>
  );
}

function EfficiencyPanel({
  manualInputs,
  dashcamInputs,
  efficiency,
  onChange,
  onReset,
}: {
  manualInputs: Record<string, string>;
  dashcamInputs: Record<string, string>;
  efficiency: { avgManual: number; avgDashcam: number; eff: number | null } | null;
  onChange: (kind: 'manual' | 'dashcam', index: number, value: string) => void;
  onReset: () => void;
}) {
  const filled = [1, 2, 3].filter(index => (manualInputs[`m${index}`] ?? '') !== '' && (dashcamInputs[`d${index}`] ?? '') !== '').length;
  const targetMet = efficiency?.eff != null && efficiency.eff >= 50;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
      <div className="border-b border-slate-100 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><Gauge className="h-5 w-5" /></span>
            <div>
              <h2 className="font-semibold text-slate-900">Uji efisiensi laporan</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">Bandingkan durasi penyusunan laporan yang sama.</p>
            </div>
          </div>
          <button onClick={onReset} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Reset semua uji" aria-label="Reset semua uji"><RotateCcw className="h-4 w-4" /></button>
        </div>
        <div className="mt-3 flex items-center justify-between text-[10px] font-medium text-slate-500"><span>Uji berpasangan</span><span>{filled} dari 3 terisi</span></div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${(filled / 3) * 100}%` }} /></div>
      </div>

      <div className="p-5">
        <div className="grid grid-cols-[48px_1fr_1fr] items-center gap-2 pb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400"><span>Uji</span><span className="text-center">Manual (mnt)</span><span className="text-center">DASHCAM (mnt)</span></div>
        {[1, 2, 3].map(index => (
          <div key={index} className="grid grid-cols-[48px_1fr_1fr] items-center gap-2 border-t border-slate-100 py-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50 text-xs font-semibold text-slate-600">{index}</span>
            <Input type="number" step="0.1" min="0" className="text-center tabular-nums" aria-label={`Uji ${index}, waktu manual dalam menit`} value={manualInputs[`m${index}`] ?? ''} onChange={event => onChange('manual', index, event.target.value)} placeholder="0,0" />
            <Input type="number" step="0.1" min="0" className="text-center tabular-nums" aria-label={`Uji ${index}, waktu DASHCAM dalam menit`} value={dashcamInputs[`d${index}`] ?? ''} onChange={event => onChange('dashcam', index, event.target.value)} placeholder="0,0" />
          </div>
        ))}

        <div className={`mt-4 rounded-xl border p-4 ${efficiency ? targetMet ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
          {efficiency ? (
            <>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800"><Sparkles className="h-4 w-4 text-teal-700" />Hasil perbandingan</div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div><p className="text-[10px] font-medium text-slate-500">Rata-rata manual</p><p className="mt-0.5 text-lg font-semibold text-slate-900">{efficiency.avgManual.toFixed(2).replace('.', ',')} <span className="text-xs font-medium text-slate-500">mnt</span></p></div>
                <div><p className="text-[10px] font-medium text-slate-500">Rata-rata DASHCAM</p><p className="mt-0.5 text-lg font-semibold text-slate-900">{efficiency.avgDashcam.toFixed(2).replace('.', ',')} <span className="text-xs font-medium text-slate-500">mnt</span></p></div>
              </div>
              {efficiency.eff == null ? (
                <p className="mt-3 text-xs text-slate-600">Efisiensi tidak dapat dihitung karena rata-rata manual 0.</p>
              ) : (
                <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-3"><span className="text-xs font-medium text-slate-600">Efisiensi waktu</span><span className={`text-lg font-bold tabular-nums ${targetMet ? 'text-emerald-700' : 'text-amber-800'}`}>{efficiency.eff.toFixed(2).replace('.', ',')}%</span></div>
              )}
              {efficiency.eff != null && <p className={`mt-2 text-[11px] font-medium ${targetMet ? 'text-emerald-800' : 'text-amber-900'}`}>{targetMet ? 'Target efisiensi ≥ 50% tercapai.' : 'Target efisiensi ≥ 50% belum tercapai.'}</p>}
            </>
          ) : (
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-white text-slate-500"><Gauge className="h-4 w-4" /></div>
              <div>
                <p className="text-xs font-semibold text-slate-700">Hasil akan muncul di sini</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">Isi waktu manual dan DASHCAM untuk minimal satu uji. Gunakan tiga uji berpasangan untuk perbandingan yang lebih kuat.</p>
              </div>
            </div>
          )}
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-slate-400">Rumus: (rata-rata manual − rata-rata DASHCAM) ÷ rata-rata manual × 100%.</p>
      </div>
    </article>
  );
}

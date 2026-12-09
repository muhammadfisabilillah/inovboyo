import { useMemo } from 'react';
import { Activity, ClipboardList, Crosshair, MapPin, Route as RouteIcon } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { Badge, SeverityBadge } from '../ui';
import { cn, getStatusColor, getFlowBadgeClass, formatPercent } from '../../utils/helpers';
import { SCENARIOS } from '../../constants';
import { ageOf, getIncidentModel, formatTime } from '../../data/initialData';
import { ActionButtons } from '../incidents/ActionButtons';

export function AssetDetailPanel() {
  const { items, selectedId, time } = useAppStore();
  const item = useMemo(() => items.find(x => x.id === selectedId), [items, selectedId]);

  if (!item) {
    return (
      <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3"><Crosshair className="h-4 w-4 text-slate-400" /><h2 className="text-sm font-semibold text-slate-900">Detail</h2></div>
        <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
          <MapPin className="h-5 w-5 text-slate-300" />
          <p className="text-xs leading-relaxed text-slate-500">Klik ikon di peta atau kendala di daftar untuk melihat detail.</p>
        </div>
      </article>
    );
  }

  if (item.kind === 'aset') {
    return (
      <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-700">Detail aset</p>
            <h3 className="mt-0.5 truncate text-sm font-semibold text-slate-900">{item.jenis}{item.nama ? ' · ' + item.nama : ''}</h3>
            <p className="text-[11px] text-slate-500">Sumber: data dummy SIER09 · PIC {item.pic}</p>
          </div>
          <Badge variant={getFlowBadgeClass(item.flow) as any}>{item.flow}</Badge>
        </div>
        <div className="grid grid-cols-3 gap-2 p-4">
          <div className="rounded-lg bg-slate-50 px-2 py-2 text-center">
            <strong className="block text-lg font-semibold" style={{ color: getStatusColor(item.status) }}>{item.status}</strong>
            <p className="text-[10px] text-slate-500">status aset</p>
          </div>
          <div className="rounded-lg bg-slate-50 px-2 py-2 text-center">
            <strong className="block text-lg font-semibold tabular-nums" style={{ color: ageOf(item, time) > 15 ? '#C92A2A' : '#2F9E44' }}>{ageOf(item, time)} mnt</strong>
            <p className="text-[10px] text-slate-500">sejak pembaruan</p>
          </div>
          <div className="rounded-lg bg-slate-50 px-2 py-2 text-center">
            <SeverityBadge level={item.sev} />
            <p className="mt-1 text-[10px] text-slate-500">keparahan</p>
          </div>
        </div>
        <div className="border-t border-slate-100 px-4 py-3"><ActionButtons item={item} /></div>
        <LogList log={item.log} />
      </article>
    );
  }

  // Incident detail
  const config = SCENARIOS[item.type];
  const model = getIncidentModel(item, time);
  const age = ageOf(item, time);
  const isVerified = item.flow !== 'Terdeteksi';
  const roads = Object.entries(config.edges[model.lv] || {});

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,42,50,0.04)]">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-700">Detail kejadian</p>
          <h3 className="mt-0.5 truncate text-sm font-semibold text-slate-900">{config.ic} {config.judul}</h3>
          <p className="text-[11px] text-slate-500">{config.lok} · terdeteksi {formatTime(item.start)} · simulasi</p>
        </div>
        <Badge variant={getFlowBadgeClass(item.flow) as any}>{item.flow}</Badge>
      </div>

      <div className="grid grid-cols-3 gap-2 px-4 pt-4">
        <div className="rounded-lg bg-slate-50 px-2 py-2 text-center">
          <SeverityBadge level={model.lv} />
          <p className="mt-1 text-[10px] text-slate-500">keparahan</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-2 py-2 text-center">
          <strong className="block text-lg font-semibold tabular-nums text-slate-900">{formatPercent(item.conf)}</strong>
          <p className="text-[10px] text-slate-500">keyakinan YOLO</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-2 py-2 text-center">
          <strong className="block text-lg font-semibold tabular-nums" style={{ color: age <= 15 ? '#2F9E44' : '#C92A2A' }}>{age} mnt</strong>
          <p className="text-[10px] leading-tight text-slate-500">data terakhir ({config.sensor})</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 px-4 pt-2">
        {model.size.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-slate-100 px-2 py-2 text-center">
            <strong className="block text-xs font-semibold text-slate-800">{value}</strong>
            <p className="text-[10px] leading-tight text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <p className="px-4 pt-3 text-[11px] leading-relaxed text-slate-500">
        Ambang: {config.thr}{config.auto ? ' · status ruas diperbarui otomatis dari AI' : ' · ruas ditutup setelah verifikasi operator'}
      </p>

      <div className="px-4 pt-3">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><Activity className="h-3 w-3" /> Sampel sensor</div>
        <div className="mt-1.5 flex h-14 items-end gap-[3px] rounded-lg border border-slate-100 bg-slate-50/70 px-2 py-1.5">
          {item.samples.slice(-14).map((sample, index) => (
            <div
              key={index}
              className="flex-1 rounded-sm"
              style={{
                height: `${Math.max(4, (item.type === 'kemacetan' ? (30 - sample[1]) / 26 : sample[1] / ({ banjir: 42, kebakaran: 185, kecelakaan: 320 }[item.type] || 100)) * 100)}%`,
                background: isVerified ? '#74C0FC' : '#FFA94D',
              }}
            />
          ))}
        </div>
      </div>

      <div className="mx-4 mt-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><RouteIcon className="h-3 w-3" /> Dampak ruas</p>
        <p className="mt-1 text-xs text-slate-700">
          {roads.length > 0 ? (
            <>
              {roads.map(([road, status]) => (
                <span key={road} className="mr-2 whitespace-nowrap">{road} → {status === 'tutup' ? <strong className={cn('text-rose-700')}>ditutup</strong> : status}</span>
              ))}
              {(!isVerified && !config.auto) && <span className="text-slate-500">(menunggu verifikasi)</span>}
            </>
          ) : (
            <span className="text-slate-500">tidak ada</span>
          )}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 px-4 py-3"><ActionButtons item={item} /></div>
      <LogList log={item.log} />
      {item.photo && <img src={item.photo} alt="Foto bukti" className="mx-4 mb-4 max-w-[180px] rounded-lg" />}
    </article>
  );
}

function LogList({ log }: { log: [number, string][] }) {
  if (log.length === 0) return null;
  return (
    <div className="border-t border-slate-100 px-4 py-3">
      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><ClipboardList className="h-3 w-3" /> Log penanganan</div>
      <ul className="timeline">
        {log.map(([timestamp, status], index) => <li key={index}><strong>{formatTime(timestamp)}</strong> {status}</li>)}
      </ul>
    </div>
  );
}

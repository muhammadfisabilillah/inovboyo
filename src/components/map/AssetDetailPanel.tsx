import { useAppStore } from '../../store/appStore';
import { Card, CardHeader, Badge, Button, SeverityBadge } from '../ui';
import { cn, getStatusColor, getFlowBadgeClass, formatTimeDisplay, formatPercent, getSeverityColor } from '../../utils/helpers';
import { SCENARIOS } from '../../constants';
import { ageOf, getSeverity, getIncidentModel, formatTime } from '../../data/initialData';
import { useMemo } from 'react';

export function AssetDetailPanel() {
  const { items, selectedId, selectItem, time } = useAppStore();
  
  const item = useMemo(() => items.find(x => x.id === selectedId), [items, selectedId]);
  
  if (!item) {
    return (
      <Card>
        <CardHeader title="Detail" />
        <div className="text-center py-8 text-sier-gray">
          Klik ikon di peta atau kendala di daftar untuk melihat detail.
        </div>
      </Card>
    );
  }

  if (item.kind === 'aset') {
    return (
      <Card>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-sier-dark">{item.jenis}{item.nama ? ' · ' + item.nama : ''}</h3>
            <p className="text-xs text-sier-gray mt-1">Sumber: data dummy SIER09 · PIC {item.pic}</p>
          </div>
          <Badge variant={getFlowBadgeClass(item.flow) as any}>{item.flow}</Badge>
        </div>
        
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="p-3 bg-sier-gray/50 rounded-lg">
            <strong className="text-2xl" style={{ color: getStatusColor(item.status) }}>{item.status}</strong>
            <p className="text-xs text-sier-gray">status aset</p>
          </div>
          <div className="p-3 bg-sier-gray/50 rounded-lg">
            <strong className="text-2xl" style={{ color: ageOf(item, time) > 15 ? '#C92A2A' : '#2F9E44' }}>{ageOf(item, time)} mnt</strong>
            <p className="text-xs text-sier-gray">sejak pembaruan</p>
          </div>
          <div className="p-3 bg-sier-gray/50 rounded-lg">
            <SeverityBadge level={item.sev} />
            <p className="text-xs text-sier-gray mt-1">keparahan</p>
          </div>
        </div>
        
        <div className="space-y-2">
          {item.log.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-sier-dark mb-2">Log penanganan</h4>
              <ul className="timeline">
                {item.log.map(([t, s], i) => (
                  <li key={i}><strong>{formatTime(t)}</strong> {s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Card>
    );
  }

  // Incident detail
  const config = SCENARIOS[item.type];
  const model = getIncidentModel(item, time);
  const age = ageOf(item, time);
  const isVerified = item.flow !== 'Terdeteksi';
  
  const roads = Object.entries(config.edges[model.lv] || {});
  
  return (
    <Card>
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-lg font-bold text-sier-dark">{config.ic} {config.judul}</h3>
          <p className="text-xs text-sier-gray mt-1">{config.lok} · terdeteksi {formatTime(item.start)} · simulasi</p>
        </div>
        <Badge variant={getFlowBadgeClass(item.flow) as any}>{item.flow}</Badge>
      </div>
      
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="p-3 bg-sier-gray/50 rounded-lg">
          <SeverityBadge level={model.lv} />
          <p className="text-xs text-sier-gray mt-1">keparahan</p>
        </div>
        <div className="p-3 bg-sier-gray/50 rounded-lg">
          <strong className="text-2xl text-sier-dark">{formatPercent(item.conf)}</strong>
          <p className="text-xs text-sier-gray">keyakinan YOLO</p>
        </div>
        <div className="p-3 bg-sier-gray/50 rounded-lg">
          <strong className="text-2xl" style={{ color: age <= 15 ? '#2F9E44' : '#C92A2A' }}>{age} mnt</strong>
          <p className="text-xs text-sier-gray">data terakhir ({config.sensor})</p>
        </div>
      </div>
      
      <div className="grid grid-cols-3 gap-3 mb-4">
        {model.size.map(([label, value]) => (
          <div key={label} className="p-3 bg-sier-gray/50 rounded-lg">
            <strong className="text-sier-dark">{value}</strong>
            <p className="text-xs text-sier-gray">{label}</p>
          </div>
        ))}
      </div>
      
      <div className="text-xs text-sier-gray mb-4">
        Ambang: {config.thr}{config.auto ? ' · status ruas diperbarui otomatis dari AI' : ' · ruas ditutup setelah verifikasi operator'}
      </div>
      
      {/* Sensor bars */}
      <div className="sensor-bars mb-4">
        {item.samples.slice(-14).map((s, i) => (
          <div
            key={i}
            className="sensor-bar"
            style={{
              height: `${Math.max(4, (item.type === 'kemacetan' ? (30 - s[1]) / 26 : s[1] / ({ banjir: 42, kebakaran: 185, kecelakaan: 320 }[item.type] || 100)) * 100)}%`,
              background: isVerified ? '#74C0FC' : '#FFA94D',
            }}
          />
        ))}
      </div>
      
      {/* Road impact */}
      <div className="text-sm mb-4">
        <strong>Dampak ruas:</strong> {roads.length > 0 ? (
          <span className="ml-2">
            {roads.map(([k, s]) => (
              <span key={k} className="mr-2">
                {k} → {s === 'tutup' ? <strong className="text-sier-red">ditutup</strong> : s}
              </span>
            ))}
            {(!isVerified && !config.auto) && <span className="text-sier-gray ml-2">(menunggu verifikasi)</span>}
          </span>
        ) : (
          <span className="text-sier-gray ml-2">tidak ada</span>
        )}
      </div>
      
      {/* Actions */}
      <div className="flex gap-2 flex-wrap">
        {item.flow === 'Terdeteksi' && (
          <Button size="sm" variant="primary" onClick={() => {}}>Verifikasi</Button>
        )}
        {item.flow === 'Ditugaskan' && (
          <Button size="sm" variant="primary" onClick={() => {}}>Mulai penanganan</Button>
        )}
        {item.flow === 'Dalam penanganan' && (
          <Button size="sm" variant="primary" onClick={() => {}}>
            {item.rejects ? 'Kirim ulang foto' : 'Unggah foto perbaikan'}
          </Button>
        )}
        {item.flow === 'Menunggu verifikasi' && (
          <Button size="sm" variant="primary" onClick={() => {}}>Tinjau foto &amp; verifikasi</Button>
        )}
        <Button size="sm" variant="secondary" onClick={() => selectItem(item.id)}>Detail</Button>
      </div>
      
      {/* Log */}
      {item.log.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-semibold text-sier-dark mb-2">Log penanganan</h4>
          <ul className="timeline">
            {item.log.map(([t, s], i) => (
              <li key={i}><strong>{formatTime(t)}</strong> {s}</li>
            ))}
          </ul>
        </div>
      )}
      
      {item.photo && (
        <img src={item.photo} alt="Foto bukti" className="mt-4 max-w-[180px] rounded-lg" />
      )}
    </Card>
  );
}
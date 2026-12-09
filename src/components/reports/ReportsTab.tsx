import { useAppStore } from '../../store/appStore';
import { Card, CardHeader, KPICard, Button, Input } from '../ui';
import { formatTimeDisplay } from '../../utils/helpers';
import { getEdgeStates, buildReport, ageOf } from '../../data/initialData';
import { ReportDownloadButtons } from './ReportDownloadButtons';
import { useMemo, useState, useRef } from 'react';

export function ReportsTab() {
  const { items, time, routeFrom, routeTo, activeTab, user, pushToast } = useAppStore();
  const [report, setReport] = useState('');
  const [reportTime, setReportTime] = useState('');
  const [manualInputs, setManualInputs] = useState<Record<string, string>>({});
  const [dashcamInputs, setDashcamInputs] = useState<Record<string, string>>({});
  const reportRef = useRef<HTMLPreElement>(null);

  const edgeStates = useMemo(() => getEdgeStates(items, time), [items, time]);
  const assets = items.filter(x => x.kind === 'aset');
  const ages = assets.map(a => ageOf(a, time));
  const countAset = (status: string) => assets.filter(x => x.status === status).length;

  if (activeTab !== 't-lap') return null;

  const generateReport = () => {
    const start = performance.now();
    const r = buildReport(items, time, routeFrom, routeTo, edgeStates, user?.name || '-');
    setReport(r);
    setReportTime(`Disusun dalam ${((performance.now() - start) / 1000).toFixed(2).replace('.', ',')} detik dari log kejadian.`);
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(report);
      pushToast('Laporan disalin. Tempel ke Word/WhatsApp.', 'success');
    } catch {
      pushToast('Gagal menyalin. Blok teks laporan lalu salin manual.', 'error');
    }
  };

  const downloadReport = () => {
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Kawasan_SIER_${formatTimeDisplay(time).replace(':', '')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Hanya baris yang benar-benar diisi yang dihitung (sama dengan prototipe).
  const toValues = (inputs: Record<string, string>) =>
    Object.values(inputs)
      .map(v => parseFloat(v))
      .filter(v => !isNaN(v));

  const calculateEfficiency = () => {
    const manual = toValues(manualInputs);
    const dashcam = toValues(dashcamInputs);
    if (!manual.length || !dashcam.length) return null;
    const avgManual = manual.reduce((a, b) => a + b, 0) / manual.length;
    const avgDashcam = dashcam.reduce((a, b) => a + b, 0) / dashcam.length;
    // Rata-rata manual 0 membuat pembagian tidak terdefinisi; tampilkan sebagai tidak valid.
    if (avgManual === 0) return { avgManual, avgDashcam, eff: null as number | null };
    const eff = ((avgManual - avgDashcam) / avgManual) * 100;
    return { avgManual, avgDashcam, eff };
  };

  const efficiency = calculateEfficiency();
  const snapshot = { items, time, routeFrom, routeTo, edgeStates, generatedBy: user?.name || '-' };

  return (
    <div className="space-y-4">
      {/* KPIs — enam KPI sama dengan prototipe */}
      <div className="kpi-grid">
        <KPICard label="aset dengan insiden aktif" value={`${assets.filter(x => x.flow !== 'Normal' && x.flow !== 'Selesai').length}/${assets.length}`} />
        <KPICard label="Waspada / Gangguan / Padam" value={`${countAset('Waspada')} / ${countAset('Gangguan')} / ${countAset('Padam')}`} />
        <KPICard label="data usang (> 15 menit)" value={`${ages.filter(a => a > 15).length}/${assets.length}`} />
        <KPICard label="rata-rata sejak pembaruan" value={`${(ages.reduce((a, b) => a + b, 0) / (ages.length || 1)).toFixed(1).replace('.', ',')} mnt`} />
        <KPICard label="kejadian simulasi aktif" value={items.filter(x => x.kind === 'inc' && x.flow !== 'Selesai').length} />
        <KPICard label="ruas ditutup" value={Object.values(edgeStates).filter(s => s === 'tutup').length} />
      </div>

      {/* Report Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-4">
        <Card>
          <CardHeader title="Laporan kondisi kawasan (otomatis dari log kejadian)" />
          <div className="flex flex-wrap gap-2 mb-4">
            <Button onClick={generateReport} variant="primary">Susun laporan sekarang</Button>
            <Button onClick={downloadReport} variant="secondary" disabled={!report}>Unduh laporan (.txt)</Button>
            <Button onClick={copyReport} variant="secondary" disabled={!report}>Salin laporan</Button>
            <ReportDownloadButtons
              snapshot={snapshot}
              onExported={() => pushToast('Berkas laporan mulai diunduh.', 'success')}
              onError={message => pushToast(message, 'error')}
            />
            {reportTime && <span className="flex items-center text-xs text-sier-gray ml-auto">{reportTime}</span>}
          </div>
          <pre ref={reportRef} className="report-pre bg-sier-dark text-green-300 rounded-lg p-4 h-[400px] overflow-auto whitespace-pre-wrap font-mono text-xs">
            {report || 'Klik "Susun laporan sekarang".'}
          </pre>
        </Card>

        <Card>
          <CardHeader title="Uji efisiensi pelaporan" />
          <p className="text-xs text-sier-gray mb-4">
            Bandingkan waktu menyusun laporan yang sama secara manual dan dengan DASHCAM (≥ 3 uji berpasangan). 
            Efisiensi = (rata-rata manual − rata-rata DASHCAM) / rata-rata manual × 100%.
          </p>
          
          <table className="w-full mb-4">
            <thead>
              <tr className="text-left text-xs text-sier-gray">
                <th className="pb-2">Uji</th>
                <th className="pb-2">Manual (menit)</th>
                <th className="pb-2">DASHCAM (menit)</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3].map(i => (
                <tr key={i} className="border-t border-sier-border">
                  <td className="py-2 font-medium">{i}</td>
                  <td className="py-2">
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      className="w-24"
                      value={manualInputs[`m${i}`] ?? ''}
                      onChange={e => setManualInputs(m => ({ ...m, [`m${i}`]: e.target.value }))}
                      placeholder="0"
                    />
                  </td>
                  <td className="py-2">
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      className="w-24"
                      value={dashcamInputs[`d${i}`] ?? ''}
                      onChange={e => setDashcamInputs(d => ({ ...d, [`d${i}`]: e.target.value }))}
                      placeholder="0"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {efficiency && (
            <div className="p-3 rounded-lg" style={{ background: efficiency.eff == null ? '#F8F9FA' : efficiency.eff >= 50 ? '#EBFBEE' : '#FFF5F5' }}>
              <p className="font-medium">
                Rata-rata manual {efficiency.avgManual.toFixed(2).replace('.', ',')} mnt · 
                DASHCAM {efficiency.avgDashcam.toFixed(2).replace('.', ',')} mnt → 
                {efficiency.eff == null ? (
                  <span className="text-sier-gray"> efisiensi tidak dapat dihitung (rata-rata manual 0)</span>
                ) : (
                  <>
                    efisiensi <strong style={{ color: efficiency.eff >= 50 ? '#2F9E44' : '#C92A2A' }}>
                      {efficiency.eff.toFixed(2).replace('.', ',')}%
                    </strong>
                    {efficiency.eff >= 50 ? ' (target ≥ 50% tercapai)' : ' (target ≥ 50% belum tercapai)'}
                  </>
                )}
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
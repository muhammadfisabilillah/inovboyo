import { useAppStore } from '../../store/appStore';
import { Card, CardHeader, Button, Input } from '../ui';
import { cn, formatNumber, formatPercent, formatTimeDisplay } from '../../utils/helpers';
import { MAP_NODES, M_PER_PX } from '../../constants';
import { dijkstra, getEdgeStates, buildReport, formatTime } from '../../data/initialData';
import { useMemo, useState, useRef } from 'react';

export function ReportsTab() {
  const { items, time, routeFrom, routeTo, activeTab, user } = useAppStore();
  const [report, setReport] = useState('');
  const [reportTime, setReportTime] = useState('');
  const [manualInputs, setManualInputs] = useState<Record<string, number>>({});
  const [dashcamInputs, setDashcamInputs] = useState<Record<string, number>>({});
  const reportRef = useRef<HTMLPreElement>(null);
  
  if (activeTab !== 't-lap') return null;

  const edgeStates = useMemo(() => getEdgeStates(items), [items, time]);
  const normalRoute = useMemo(() => dijkstra(routeFrom, routeTo, {}), [routeFrom, routeTo]);
  const currentRoute = useMemo(() => dijkstra(routeFrom, routeTo, edgeStates), [routeFrom, routeTo, edgeStates]);

  const generateReport = () => {
    const start = performance.now();
    const r = buildReport(items, time, routeFrom, routeTo, edgeStates, user?.name || '-');
    setReport(r);
    setReportTime(`Disusun dalam ${((performance.now() - start) / 1000).toFixed(2).replace('.', ',')} detik dari log kejadian.`);
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(report);
      alert('Laporan disalin. Tempel ke Word/WhatsApp.');
    } catch {
      alert('Gagal menyalin. Blok teks laporan lalu salin manual.');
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

  const calculateEfficiency = () => {
    const manual = Object.values(manualInputs).filter(v => !isNaN(v));
    const dashcam = Object.values(dashcamInputs).filter(v => !isNaN(v));
    if (!manual.length || !dashcam.length) return null;
    const avgManual = manual.reduce((a, b) => a + b, 0) / manual.length;
    const avgDashcam = dashcam.reduce((a, b) => a + b, 0) / dashcam.length;
    const eff = ((avgManual - avgDashcam) / avgManual) * 100;
    return { avgManual, avgDashcam, eff };
  };

  const efficiency = calculateEfficiency();

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="kpi-grid">
        <Card padding="sm">
          <div className="text-2xl font-bold text-sier-dark">{items.filter(x => x.kind === 'aset').length}</div>
          <div className="text-xs text-sier-gray">Total Aset</div>
        </Card>
        <Card padding="sm">
          <div className="text-2xl font-bold text-sier-dark">{items.filter(x => x.kind === 'aset' && x.flow !== 'Normal' && x.flow !== 'Selesai').length}</div>
          <div className="text-xs text-sier-gray">Aset Bermasalah</div>
        </Card>
        <Card padding="sm">
          <div className="text-2xl font-bold text-sier-dark">{items.filter(x => x.kind === 'inc' && x.flow !== 'Selesai').length}</div>
          <div className="text-xs text-sier-gray">Kejadian Aktif</div>
        </Card>
        <Card padding="sm">
          <div className="text-2xl font-bold text-sier-dark">{Object.values(edgeStates).filter(s => s === 'tutup').length}</div>
          <div className="text-xs text-sier-gray">Ruas Ditutup</div>
        </Card>
      </div>

      {/* Report Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-4">
        <Card>
          <CardHeader title="Laporan kondisi kawasan (otomatis dari log kejadian)" />
          <div className="flex flex-wrap gap-2 mb-4">
            <Button onClick={generateReport} variant="primary">Susun laporan sekarang</Button>
            <Button onClick={downloadReport} variant="secondary" disabled={!report}>Unduh laporan (.txt)</Button>
            <Button onClick={copyReport} variant="secondary" disabled={!report}>Salin laporan</Button>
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
                      value={manualInputs[`m${i}`] || ''}
                      onChange={e => setManualInputs(m => ({ ...m, [`m${i}`]: parseFloat(e.target.value) || 0 }))}
                      placeholder="0"
                    />
                  </td>
                  <td className="py-2">
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      className="w-24"
                      value={dashcamInputs[`d${i}`] || ''}
                      onChange={e => setDashcamInputs(d => ({ ...d, [`d${i}`]: parseFloat(e.target.value) || 0 }))}
                      placeholder="0"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {efficiency && (
            <div className="p-3 rounded-lg" style={{ background: efficiency.eff >= 50 ? '#EBFBEE' : '#FFF5F5' }}>
              <p className="font-medium">
                Rata-rata manual {efficiency.avgManual.toFixed(2).replace('.', ',')} mnt · 
                DASHCAM {efficiency.avgDashcam.toFixed(2).replace('.', ',')} mnt → 
                efisiensi <strong style={{ color: efficiency.eff >= 50 ? '#2F9E44' : '#C92A2A' }}>
                  {efficiency.eff.toFixed(2).replace('.', ',')}%
                </strong>
                {efficiency.eff >= 50 ? ' (target ≥ 50% tercapai)' : ' (target ≥ 50% belum tercapai)'}
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
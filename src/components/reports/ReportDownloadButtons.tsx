import { downloadReportPdf, downloadReportExcel, type ReportSnapshot } from '../../utils/reportExport';
import { Button } from '../ui';
import { cn } from '../../utils/helpers';
import { useState } from 'react';

interface ReportDownloadButtonsProps {
  snapshot: ReportSnapshot;
  onExported?: () => void;
  onError?: (message: string) => void;
  className?: string;
}

// Dua tombol unduh laporan: PDF (layout landscape) dan Excel (tiga lembar).
// Pustaka PDF/Excel dimuat saat tombol diklik agar bundle awal tetap ringan.
export function ReportDownloadButtons({ snapshot, onExported, onError, className }: ReportDownloadButtonsProps) {
  const [busy, setBusy] = useState<'pdf' | 'excel' | null>(null);

  const run = async (kind: 'pdf' | 'excel') => {
    setBusy(kind);
    try {
      if (kind === 'pdf') await downloadReportPdf(snapshot);
      else await downloadReportExcel(snapshot);
      onExported?.();
    } catch (err) {
      onError?.('Gagal menyiapkan berkas laporan: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      <Button onClick={() => run('pdf')} variant="primary" loading={busy === 'pdf'} disabled={busy !== null}>Unduh PDF</Button>
      <Button onClick={() => run('excel')} variant="secondary" loading={busy === 'excel'} disabled={busy !== null}>Unduh Excel</Button>
    </div>
  );
}

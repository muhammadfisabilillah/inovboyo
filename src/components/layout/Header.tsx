import { Activity, Bell, CheckCheck, ClipboardCheck, FileBarChart2, Inbox, LayoutDashboard, ListChecks, MapPinned, ScanLine, TriangleAlert, CircleCheck, Info, CircleX, X, Building2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '../../utils/helpers';
import { useAppStore } from '../../store/appStore';
import { ROLE_LABELS } from '../../constants';
import { formatTimeDisplay, getInitials } from '../../utils/helpers';
import type { NotificationEntry } from '../../types';

const NOTIF_STYLE: Record<NotificationEntry['type'], { icon: typeof Info; ring: string; text: string }> = {
  warning: { icon: TriangleAlert, ring: 'bg-amber-100', text: 'text-amber-700' },
  error: { icon: CircleX, ring: 'bg-red-100', text: 'text-red-700' },
  success: { icon: CircleCheck, ring: 'bg-green-100', text: 'text-green-700' },
  info: { icon: Info, ring: 'bg-blue-100', text: 'text-blue-700' },
};

export function Header() {
  const { user, time, speed, setSpeed, unreadCount, notifications, markAllNotificationsRead, clearNotifications, activeTab, setActiveTab, logout } = useAppStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [simOpen, setSimOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<HTMLDivElement>(null);

  // Tutup panel notifikasi saat klik di luar atau tekan Escape.
  useEffect(() => {
    if (!notifOpen) return;
    const onDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setNotifOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [notifOpen]);

  // Dropdown Lainnya & Simulasi: tutup saat klik di luar atau Escape.
  useEffect(() => {
    if (!moreOpen && !simOpen) return;
    const onDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
      if (simRef.current && !simRef.current.contains(e.target as Node)) setSimOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMoreOpen(false); setSimOpen(false); }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreOpen, simOpen]);

  const toggleNotifications = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    // Membuka panel dianggap membaca semua notifikasi (lencana hilang).
    if (next && unreadCount > 0) markAllNotificationsRead();
  };

  const tabs = [
    { id: 't-peta', label: 'Peta & Kejadian', short: 'Peta', group: 'Operasional', icon: MapPinned },
    { id: 't-kendala', label: 'Daftar Kendala', short: 'Kendala', group: 'Operasional', icon: ListChecks },
    { id: 't-tugas', label: 'Tugas PIC', short: 'Tugas', group: 'Operasional', icon: ClipboardCheck },
    { id: 't-cctv', label: 'CCTV & Dashcam AI', short: 'CCTV', group: 'Operasional', icon: ScanLine },
    { id: 't-tenan', label: 'Industri & Kontrak', short: 'Industri', group: 'Operasional', icon: Building2 },
    { id: 't-lap', label: 'Ringkasan & Laporan', short: 'Laporan', group: 'Wawasan', icon: FileBarChart2 },
    { id: 't-gal', label: 'Contoh Deteksi AI', short: 'Deteksi', group: 'Wawasan', icon: Activity },
    { id: 't-arch', label: 'Arsitektur', short: 'Arsitektur', group: 'Wawasan', icon: LayoutDashboard },
  ];
  const activeTabMeta = tabs.find(tab => tab.id === activeTab);
  // 5 tab utama selalu terlihat di desktop; sisanya di dropdown "Lainnya".
  const PRIMARY_IDS = ['t-peta', 't-kendala', 't-tugas', 't-tenan', 't-lap'];
  const primaryTabs = PRIMARY_IDS.map(id => tabs.find(t => t.id === id)).filter((t): t is (typeof tabs)[number] => !!t);
  const moreTabs = tabs.filter(t => !PRIMARY_IDS.includes(t.id));
  const moreActive = moreTabs.some(t => t.id === activeTab);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#102C35] text-white shadow-[0_8px_24px_-20px_rgba(4,20,25,0.8)]">
      <div className="flex min-h-[64px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2 sm:px-6 xl:flex-nowrap">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-teal-200/20 bg-teal-100/10 text-teal-200">
            <Activity className="h-5 w-5" />
          </div>
          <div className="whitespace-nowrap">
            <div className="text-[15px] font-extrabold leading-tight tracking-[0.05em]">DASH<span className="text-teal-300">CAM</span></div>
            <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">Command Center · SIER</div>
          </div>
        </div>

        <nav className="hidden min-w-0 flex-1 items-center gap-1 xl:flex" role="tablist" aria-label="Navigasi dashboard">
          <div className="flex items-center gap-1">
            {primaryTabs.map(tab => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-semibold transition-colors whitespace-nowrap',
                    selected ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100',
                  )}
                >
                  {selected && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-teal-300" />}
                  <Icon className={cn('h-3.5 w-3.5', selected ? 'text-teal-200' : 'text-slate-500')} />
                  {tab.label}
                </button>
              );
            })}
            {/* Dropdown Lainnya */}
            <div className="relative" ref={moreRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={moreOpen}
                onClick={() => { setMoreOpen(v => !v); setSimOpen(false); }}
                className={cn(
                  'relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-semibold transition-colors whitespace-nowrap',
                  moreActive || moreOpen ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100',
                )}
              >
                {moreActive && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-teal-300" />}
                Lainnya
                <span aria-hidden="true" className={cn('text-[9px] transition-transform', moreOpen && 'rotate-180')}>▾</span>
              </button>
              {moreOpen && (
                <div role="menu" aria-label="Tab lainnya" className="absolute right-0 top-full z-50 mt-1.5 w-60 rounded-xl border border-sier-border bg-white p-1.5 text-sier-dark shadow-[0_18px_45px_-12px_rgba(11,47,54,0.45)]">
                  {moreTabs.map(tab => {
                    const Icon = tab.icon;
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="menuitem"
                        aria-current={selected ? 'page' : undefined}
                        onClick={() => { setActiveTab(tab.id); setMoreOpen(false); }}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors',
                          selected ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-50',
                        )}
                      >
                        <Icon className={cn('h-4 w-4', selected ? 'text-teal-700' : 'text-slate-400')} />
                        {tab.label}
                        {selected && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-teal-500" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </nav>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-2 py-1.5 xl:ml-0">
          <div className="relative" ref={simRef}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={simOpen}
              onClick={() => { setSimOpen(v => !v); setMoreOpen(false); }}
              className="hidden items-center gap-1.5 rounded-full border border-emerald-300/15 bg-emerald-300/10 px-2.5 py-1.5 sm:flex"
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              <span className="text-[10px] font-semibold text-emerald-100">Simulasi{simOpen ? ' ▴' : ' ▾'}</span>
            </button>
            {simOpen && (
              <div role="dialog" aria-label="Pengaturan simulasi" className="absolute right-0 top-full z-50 mt-1.5 w-60 rounded-xl border border-sier-border bg-white p-3.5 text-sier-dark shadow-[0_18px_45px_-12px_rgba(11,47,54,0.45)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Simulasi aktif</span>
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                </div>
                <p className="mt-1 text-[11px] text-sier-gray">Kecepatan jam kawasan (1× = 1 menit per detik)</p>
                <div className="mt-2 flex gap-1" role="group" aria-label="Kecepatan simulasi">
                  {([1, 5, 10] as const).map(s => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={speed === s}
                      onClick={() => setSpeed(s)}
                      className={cn(
                        'flex-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors',
                        speed === s ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                      )}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[10px] text-sier-gray">Reset demo mengembalikan ke 1×.</p>
              </div>
            )}
          </div>
          <span className="hidden h-6 w-px bg-white/10 sm:block" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setMobileNavOpen(open => !open)}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10 xl:hidden"
            aria-expanded={mobileNavOpen}
            aria-label="Buka navigasi"
          >
            {mobileNavOpen ? <X className="h-4 w-4" /> : activeTabMeta ? <activeTabMeta.icon className="h-4 w-4 text-teal-200" /> : null}
            <span>{mobileNavOpen ? 'Tutup' : activeTabMeta?.short ?? 'Menu'}</span>
          </button>
        {/* Clock */}
        <div className="hidden flex-col items-end text-right leading-tight md:flex">
          <span className="text-[10px] font-medium text-slate-400">Jam kawasan</span>
          <span className="font-mono text-sm font-bold tabular-nums text-teal-200">{formatTimeDisplay(time)}</span>
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={toggleNotifications}
            className={cn(
              'relative flex h-9 w-9 items-center justify-center rounded-lg border transition-colors',
              notifOpen
                ? 'border-teal-300/30 bg-teal-300/15 text-teal-100'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
            )}
            aria-label={unreadCount > 0 ? `Notifikasi (${unreadCount} belum dibaca)` : 'Notifikasi'}
            aria-expanded={notifOpen}
            aria-haspopup="dialog"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-[#FA5252] text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              role="dialog"
              aria-label="Pusat notifikasi"
              className="absolute right-0 top-full mt-2 w-[340px] sm:w-[380px] bg-white text-sier-dark rounded-xl border border-sier-border shadow-[0_18px_45px_-12px_rgba(11,47,54,0.45)] overflow-hidden z-50"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-sier-border">
                <div className="font-semibold text-sm">
                  Notifikasi
                  <span className="ml-1.5 text-xs font-normal text-sier-gray">({notifications.length})</span>
                </div>
                {notifications.length > 0 && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-sier-teal hover:text-sier-tealLight"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Tandai dibaca
                    </button>
                    <button
                      type="button"
                      onClick={clearNotifications}
                      className="text-[11px] font-medium text-sier-gray hover:text-sier-red"
                    >
                      Bersihkan
                    </button>
                  </div>
                )}
              </div>

              <div className="max-h-[340px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-10 px-6 text-center">
                    <Inbox className="w-8 h-8 text-sier-gray/60" />
                    <p className="text-sm font-medium text-sier-dark">Belum ada notifikasi</p>
                    <p className="text-xs text-sier-gray leading-snug">
                      Notifikasi muncul saat kejadian terdeteksi, tugas diverifikasi, foto dikirim, atau perbaikan disetujui.
                    </p>
                  </div>
                ) : (
                  notifications.map(n => {
                    const style = NOTIF_STYLE[n.type] || NOTIF_STYLE.info;
                    const Icon = style.icon;
                    return (
                      <div key={n.id} className={cn('flex items-start gap-3 px-4 py-3 border-b border-sier-border/60 last:border-0', !n.read && 'bg-[#F1FBFA]')}>
                        <span className={cn('mt-0.5 inline-flex items-center justify-center w-7 h-7 rounded-full flex-shrink-0', style.ring)}>
                          <Icon className={cn('w-4 h-4', style.text)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs leading-relaxed text-sier-dark">{n.message}</p>
                          <p className="mt-0.5 text-[10px] text-sier-gray font-mono">{formatTimeDisplay(n.t)}</p>
                        </div>
                        {!n.read && <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sier-teal flex-shrink-0" />}
                      </div>
                    );
                  })
                )}
              </div>

              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setNotifOpen(false); setActiveTab('t-peta'); }}
                  className="w-full px-4 py-2.5 text-xs font-semibold text-sier-teal bg-[#F4F6F8] hover:bg-[#E6FCF5] border-t border-sier-border transition-colors"
                >
                  Lihat peta & kejadian
                </button>
              )}
            </div>
          )}
        </div>

        {/* User */}
        <div className="flex items-center gap-2 text-xs">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-teal-200/20 bg-teal-100/10 text-xs font-bold text-teal-100">
            {getInitials(user?.name || 'User')}
          </div>
          <div className="hidden leading-tight lg:block">
            <p className="font-medium text-white">{user?.name}</p>
            <p className="text-[10px] text-slate-400">{ROLE_LABELS[user?.role || 'guest']}</p>
          </div>
          <button
            onClick={logout}
            className="min-h-[32px] rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            Keluar
          </button>
        </div>
        </div>
      </div>

      {mobileNavOpen && (
        <nav className="border-t border-white/10 bg-[#0D2630] px-4 py-3 xl:hidden" role="tablist" aria-label="Navigasi dashboard seluler">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {tabs.map(tab => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => { setActiveTab(tab.id); setMobileNavOpen(false); }}
                  className={cn(
                    'flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors',
                    selected ? 'border-teal-300/30 bg-teal-300/10 text-white' : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]',
                  )}
                >
                  <Icon className={cn('h-4 w-4 flex-shrink-0', selected ? 'text-teal-200' : 'text-slate-400')} />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
import { Bell, CheckCheck, Inbox, TriangleAlert, CircleCheck, Info, CircleX } from 'lucide-react';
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
  const notifRef = useRef<HTMLDivElement>(null);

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

  const toggleNotifications = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    // Membuka panel dianggap membaca semua notifikasi (lencana hilang).
    if (next && unreadCount > 0) markAllNotificationsRead();
  };

  const tabs = [
    { id: 't-peta', label: 'Peta & Kejadian' },
    { id: 't-kendala', label: 'Daftar Kendala' },
    { id: 't-tugas', label: 'Tugas PIC' },
    { id: 't-cctv', label: 'CCTV & Dashcam AI' },
    { id: 't-lap', label: 'Ringkasan & Laporan' },
    { id: 't-gal', label: 'Contoh Deteksi AI' },
    { id: 't-arch', label: 'Arsitektur' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-sier-dark text-white flex flex-wrap items-center gap-x-5 gap-y-1 px-5 min-h-[56px]">
      {/* Brand */}
      <div className="text-[15px] font-bold tracking-[0.02em] whitespace-nowrap">
        DASH<span className="text-sier-tealLight">CAM</span>{' '}
        <small className="font-normal text-sier-gray text-xs">· Kawasan SIER</small>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex items-center gap-0.5 flex-wrap" role="tablist">
        {tabs.map(tab => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'bg-transparent border-0 border-b-[3px] border-transparent font-semibold text-xs px-2.5 py-3 cursor-pointer transition-colors whitespace-nowrap',
              activeTab === tab.id
                ? 'text-white border-sier-tealLight'
                : 'text-sier-gray hover:text-white hover:border-sier-gray'
            )}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Right side */}
      <div className="ml-auto flex items-center gap-3 flex-wrap py-1.5">
        {/* Speed Control */}
        <div className="flex items-center gap-0.5 bg-[#1E2B38] border border-[#2F3E4D] rounded p-0.5">
          {([1, 5, 10] as const).map(s => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={cn(
                'px-2 py-1 rounded text-[11px] font-semibold transition-colors',
                speed === s
                  ? 'bg-sier-tealLight text-sier-dark'
                  : 'text-sier-gray hover:text-white hover:bg-[#2F3E4D]'
              )}
            >
              {s}×
            </button>
          ))}
        </div>

        {/* Clock */}
        <div className="hidden md:flex flex-col items-end text-right leading-tight">
          <span className="text-xs text-white">
            Jam kawasan <b className="font-mono font-bold text-sier-tealLight">{formatTimeDisplay(time)}</b>
          </span>
          <span className="text-[10px] text-sier-gray">1 detik = 1 menit</span>
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={toggleNotifications}
            className={cn(
              'relative w-9 h-9 rounded-md border transition-colors flex items-center justify-center',
              notifOpen
                ? 'bg-sier-teal text-white border-sier-teal'
                : 'bg-[#1E2B38] border-[#2F3E4D] text-sier-gray hover:text-white'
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
          <div className="w-7 h-7 rounded-full bg-sier-tealLight text-sier-dark font-bold flex items-center justify-center text-xs">
            {getInitials(user?.name || 'User')}
          </div>
          <div className="hidden lg:block leading-tight">
            <p className="text-white font-medium">{user?.name}</p>
            <p className="text-[10px] text-sier-gray">{ROLE_LABELS[user?.role || 'guest']}</p>
          </div>
          <button
            onClick={logout}
            className="border border-[#CED4DA] bg-white text-sier-dark rounded-md px-2.5 py-1 text-xs font-semibold hover:bg-gray-100 transition-colors min-h-[32px]"
          >
            Keluar
          </button>
        </div>
      </div>
    </header>
  );
}
import { Bell } from 'lucide-react';
import { cn } from '../../utils/helpers';
import { useAppStore } from '../../store/appStore';
import { ROLE_LABELS } from '../../constants';
import { formatTimeDisplay, getInitials } from '../../utils/helpers';

export function Header() {
  const { user, time, speed, setSpeed, unreadCount, clearNotifications, activeTab, setActiveTab, logout } = useAppStore();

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
        <button
          onClick={() => { clearNotifications(); setActiveTab('t-peta'); }}
          className="relative w-9 h-9 rounded-md bg-[#1E2B38] border border-[#2F3E4D] text-sier-gray hover:text-white transition-colors flex items-center justify-center"
          aria-label="Notifikasi"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-[#FA5252] text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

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
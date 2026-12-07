import { useState } from 'react';
import { Clock, Bell, LogOut, User, Menu, X } from 'lucide-react';
import { cn } from '../../utils/helpers';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useAppStore } from '../../store/appStore';
import { USERS, ROLE_LABELS } from '../../constants';
import { formatTimeDisplay, getInitials } from '../../utils/helpers';

export function Header() {
  const { user, time, speed, setSpeed, unreadCount, clearNotifications, activeTab, setActiveTab, logout } = useAppStore();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const tabs = [
    { id: 't-peta', label: 'Peta & Kejadian', icon: MapPin },
    { id: 't-kendala', label: 'Daftar Kendala', icon: List },
    { id: 't-tugas', label: 'Tugas PIC', icon: ClipboardList },
    { id: 't-cctv', label: 'CCTV & Dashcam AI', icon: Video },
    { id: 't-lap', label: 'Ringkasan & Laporan', icon: FileText },
    { id: 't-gal', label: 'Contoh Deteksi AI', icon: Eye },
    { id: 't-arch', label: 'Arsitektur', icon: Layers },
  ];

  return (
    <header className="sticky top-0 z-40 bg-sier-dark text-white border-b border-sier-border">
      <div className="max-w-full mx-auto px-4">
        <div className="flex items-center gap-4 min-h-[56px] flex-wrap">
          {/* Brand */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-sier-tealLight rounded-lg flex items-center justify-center">
              <span className="text-sier-dark font-bold text-sm">DC</span>
            </div>
            <div>
              <h1 className="font-bold text-base">DASH<span className="text-sier-tealLight">CAM</span></h1>
              <p className="text-[10px] text-sier-gray">Kawasan SIER</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex-1 flex items-center gap-1 overflow-x-auto pb-1 md:pb-0" role="tablist">
            {tabs.map(tab => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors',
                  'whitespace-nowrap',
                  activeTab === tab.id
                    ? 'bg-sier-card text-white'
                    : 'text-sier-gray hover:text-white hover:bg-sier-card/50'
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-3 ml-auto flex-wrap">
            {/* Speed Control */}
            <div className="flex items-center gap-1 bg-sier-card rounded-lg p-1">
              {([1, 5, 10] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={cn(
                    'px-2.5 py-1 rounded text-xs font-semibold transition-colors',
                    speed === s
                      ? 'bg-sier-tealLight text-sier-dark'
                      : 'text-sier-gray hover:text-white hover:bg-sier-border'
                  )}
                >
                  {s}×
                </button>
              ))}
            </div>

            {/* Clock */}
            <div className="hidden md:flex flex-col items-end text-right">
              <div className="flex items-center gap-1 text-sier-tealLight font-mono text-lg font-bold">
                <Clock className="w-4 h-4" />
                {formatTimeDisplay(time)}
              </div>
              <p className="text-[10px] text-sier-gray">1 detik = 1 menit</p>
            </div>

            {/* Notifications */}
            <button
              onClick={() => { clearNotifications(); setActiveTab('t-peta'); }}
              className="relative p-2 rounded-lg bg-sier-card text-sier-gray hover:text-white hover:bg-sier-border transition-colors"
              aria-label="Notifikasi"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-sier-red text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* User Menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1.5 rounded-lg bg-sier-card hover:bg-sier-border transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-sier-tealLight flex items-center justify-center text-sier-dark font-bold text-sm">
                  {getInitials(user?.name || 'User')}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-xs font-medium text-white">{user?.name}</p>
                  <p className="text-[10px] text-sier-gray">{ROLE_LABELS[user?.role || 'guest']}</p>
                </div>
                <Menu className="w-4 h-4 text-sier-gray" />
              </button>

              {showUserMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-sier-border py-2 z-50">
                    <div className="px-4 py-2 border-b border-sier-border">
                      <p className="text-sm font-medium text-sier-dark">{user?.name}</p>
                      <p className="text-xs text-sier-gray">{ROLE_LABELS[user?.role || 'guest']}</p>
                    </div>
                    <button
                      onClick={logout}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-sier-red hover:bg-sier-red/10 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Keluar
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

// Icon components
function MapPin({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
}
function List({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>;
}
function ClipboardList({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>;
}
function Video({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>;
}
function FileText({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
}
function Eye({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>;
}
function Layers({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>;
}
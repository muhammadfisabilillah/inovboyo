import { useState, FormEvent } from 'react';
import { MapPin, Cctv, Route, FileText, ShieldCheck, Eye, EyeOff, ArrowRight, ChevronRight } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useAppStore } from '../../store/appStore';
import { USERS } from '../../constants';

// Ringkasan fitur untuk panel kiri (ikon, judul, deskripsi).
const FEATURES = [
  { icon: MapPin, title: 'Peta GIS kawasan', desc: 'Lapisan aset, utilitas, CCTV & lalu lintas' },
  { icon: Cctv, title: 'Deteksi AI (YOLO)', desc: 'Kecelakaan, banjir, kemacetan dari CCTV edge' },
  { icon: Route, title: 'Rute alternatif', desc: 'Verifikasi operator, penugasan PIC, rute aman' },
  { icon: FileText, title: 'Laporan otomatis', desc: 'Disusun dari log kejadian, siap dikirim' },
] as const;

// Statistik dummy untuk memperkuat kesan command center.
const STATS = [
  { value: '12', label: 'Aset terpantau' },
  { value: '8', label: 'Kamera + dashcam' },
  { value: '24/7', label: 'Monitoring' },
] as const;

export function LoginPage() {
  const { login, loginAs } = useAppStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('Isi nama pengguna, mis. operator.');
      return;
    }

    if (!login(username, password)) {
      const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '');
      const u = norm(username);
      const known = USERS.some(x =>
        norm(x.u) === u ||
        norm(x.name) === u ||
        norm(x.u.replace('pic.', '')) === u ||
        ('pic' + norm(x.u).replace('pic.', '')) === u
      );
      // Pesan spesifik: pengguna tidak dikenal vs kata sandi salah (sama dengan prototipe).
      setError(known
        ? 'Kata sandi salah. Kata sandi demo: sier2026'
        : `Nama pengguna "${username.trim()}" tidak dikenal. Pilih dari daftar akun demo di bawah.`);
    }
  };

  // Dropdown "Akun demo" hanya mengisi form; pengguna tetap menekan Masuk.
  const fillDemoAccount = (user: (typeof USERS)[number]) => {
    setUsername(user.u);
    setPassword('sier2026');
    setError('');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] bg-[#0B2F36]">
      {/* ===== Panel kiri: hero command center (desktop) ===== */}
      <div className="hidden lg:flex flex-col justify-between p-12 xl:p-16 relative overflow-hidden bg-[#0B2F36]">
        {/* dekorasi latar: grid halus + glow teal */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.35]"
          style={{ backgroundImage: 'linear-gradient(rgba(32,201,151,.09) 1px, transparent 1px), linear-gradient(90deg, rgba(32,201,151,.09) 1px, transparent 1px)', backgroundSize: '44px 44px' }} />
        <div className="absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(32,201,151,.22), transparent 65%)' }} />
        <div className="absolute bottom-0 right-0 w-[380px] h-[380px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(11,110,120,.35), transparent 70%)' }} />

        <div className="relative max-w-xl w-full mx-auto lg:mx-0">
          {/* Logo & identitas */}
          <div className="flex items-center gap-3 mb-10">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-sier-tealLight to-sier-teal shadow-lg shadow-sier-teal/30">
              <Cctv className="w-6 h-6 text-white" />
            </span>
            <div className="leading-tight">
              <div className="text-2xl font-extrabold tracking-tight text-white">
                DASH<span className="text-sier-tealLight">CAM</span>
              </div>
              <div className="text-[11px] font-medium tracking-wider text-sier-tealLight/80 uppercase">Command Center · Kawasan SIER</div>
            </div>
          </div>

          <h1 className="text-[34px] xl:text-[40px] font-extrabold leading-[1.15] text-white tracking-tight">
            Pantau kawasan industri<br />
            <span className="text-sier-tealLight">dalam satu layar.</span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-[#B8D8DC] max-w-md">
            Dashboard monitoring kejadian, aset, dan utilitas Kawasan Industri SIER —
            dari deteksi AI di CCTV hingga laporan siap kirim.
          </p>

          {/* Daftar fitur */}
          <ul className="mt-9 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
            {FEATURES.map(f => (
              <li key={f.title} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.06] border border-white/10 text-sier-tealLight flex-shrink-0">
                  <f.icon className="w-[18px] h-[18px]" />
                </span>
                <span>
                  <b className="block text-sm font-semibold text-[#E9ECEF]">{f.title}</b>
                  <span className="text-xs text-[#8CA9B0] leading-snug">{f.desc}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Statistik bawah */}
        <div className="relative max-w-xl w-full mx-auto lg:mx-0 mt-10">
          <div className="grid grid-cols-3 gap-3">
            {STATS.map(s => (
              <div key={s.label} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <b className="block text-xl font-extrabold text-sier-tealLight">{s.value}</b>
                <span className="text-[11px] text-[#8CA9B0]">{s.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs text-[#7E98A0]">
            Surabaya Innovathon 2026 · SIER-09 · Tim Duta Telkom · Universitas Telkom Surabaya
          </p>
        </div>
      </div>

      {/* ===== Panel kanan: form login ===== */}
      <div className="flex items-center justify-center p-5 sm:p-8 bg-[#F4F6F8]">
        <div className="w-full max-w-[440px]">
          {/* Logo kecil untuk tampilan mobile */}
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-sier-tealLight to-sier-teal">
              <Cctv className="w-5 h-5 text-white" />
            </span>
            <div className="text-xl font-extrabold tracking-tight text-sier-dark">
              DASH<span className="text-sier-teal">CAM</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-sier-border/70 shadow-[0_18px_50px_-18px_rgba(11,47,54,0.28)]">
            <div className="px-7 pt-7 pb-5 border-b border-sier-border/70">
              <h2 className="text-xl font-bold text-sier-dark tracking-tight">Masuk ke DASHCAM</h2>
              <p className="text-sm text-sier-gray mt-1">
                Gunakan akun sesuai peran Anda. Hak akses mengikuti peran.
              </p>
            </div>

            <div className="px-7 py-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="lg-user" className="block text-xs font-semibold text-sier-dark mb-1.5">Nama pengguna</label>
                  <Input
                    id="lg-user"
                    type="text"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="mis. operator"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>

                <div>
                  <label htmlFor="lg-pass" className="block text-xs font-semibold text-sier-dark mb-1.5">Kata sandi</label>
                  <div className="relative">
                    <Input
                      id="lg-pass"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="sier2026"
                      autoComplete="current-password"
                      autoCapitalize="none"
                      autoCorrect="off"
                      className="pr-16"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-xs font-medium text-sier-teal hover:text-sier-tealLight"
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {showPassword ? 'Sembunyi' : 'Lihat'}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2 text-sm text-sier-red bg-red-50 border border-red-100 rounded-lg px-3 py-2" role="alert">
                    <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Button type="submit" className="w-full" size="lg">
                  Masuk <ArrowRight className="w-4 h-4 ml-1" />
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => loginAs({ role: 'guest', name: 'Tamu', u: 'tamu', ket: 'Akses baca saja' })}
                >
                  Masuk sebagai tamu (hanya melihat)
                </Button>
              </form>
            </div>

            {/* Akun demo */}
            <div className="px-7 pb-6">
              <div className="bg-[#F4F6F8] border border-sier-border/60 rounded-xl p-3.5 text-xs">
                <div className="font-semibold mb-2.5 flex items-center flex-wrap gap-1.5 text-sier-dark">
                  <span className="w-1.5 h-1.5 rounded-full bg-sier-teal animate-pulse" />
                  Akun demo
                  <span className="font-normal text-sier-gray">· sandi semua:</span>
                  <code className="px-1.5 py-0.5 bg-sier-dark text-sier-tealLight rounded font-mono text-[11px]">sier2026</code>
                </div>
                <div className="mb-3">
                  <label htmlFor="lg-demo-account" className="block text-[11px] font-semibold text-sier-dark mb-1">
                    Akun demo — pilih untuk mengisi otomatis, lalu tekan <b>Masuk</b>
                  </label>
                  <select
                    id="lg-demo-account"
                    defaultValue=""
                    onChange={e => {
                      const user = USERS.find(u => u.u === e.target.value);
                      if (user) fillDemoAccount(user);
                    }}
                    className="w-full rounded-lg border border-sier-border bg-white px-2.5 py-2 text-xs text-sier-dark outline-none focus:border-sier-teal"
                  >
                    <option value="" disabled>Pilih akun demo…</option>
                    {USERS.map(user => (
                      <option key={user.u} value={user.u}>{user.name} ({user.u}) — {user.ket}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  {USERS.map(user => (
                    <div
                      key={user.u}
                      className="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white hover:shadow-sm cursor-pointer transition-colors"
                      onClick={() => fillDemoAccount(user)}
                      title={`Klik untuk mengisi form · ${user.ket}`}
                    >
                      <code className="font-mono text-[11px] text-sier-teal font-semibold w-[84px] sm:w-[96px] flex-shrink-0">{user.u}</code>
                      <span className="text-sier-dark font-medium flex-1 min-w-0 truncate hidden sm:block">{user.name}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-sier-gray/50 group-hover:text-sier-teal transition-colors hidden sm:block flex-shrink-0" />
                    </div>
                  ))}
                </div>
                <p className="mt-2.5 text-[11px] text-sier-gray text-center">
                  Klik baris atau pilih dari dropdown untuk mengisi otomatis, lalu tekan <b>Masuk</b>.
                </p>
              </div>

              <p className="mt-4 text-center text-[11px] text-sier-gray">
                Prototipe · DATA DUMMY/ILUSTRASI · login belum terhubung ke server.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

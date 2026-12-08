import { useState, FormEvent } from 'react';
import { CheckCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useAppStore } from '../../store/appStore';
import { USERS } from '../../constants';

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

  // Tombol "Masuk cepat" langsung masuk; klik baris lain mengisi field akun demo.
  const handleQuickLogin = (userId: string) => {
    const user = USERS.find(u => u.u === userId);
    if (user) {
      loginAs({ role: user.role, name: user.name, u: user.u, ket: user.ket });
    }
  };

  const fillDemoAccount = (user: (typeof USERS)[number]) => {
    setUsername(user.u);
    setPassword('sier2026');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F1F3F5] grid grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Left Panel */}
      <div className="hidden lg:flex flex-col justify-center gap-5 p-14 bg-gradient-to-br from-[#0F1A24] to-[#123544] text-[#E9ECEF]">
        <div className="max-w-xl">
          <div className="flex items-baseline gap-2 mb-6">
            <span className="text-[56px] font-extrabold tracking-tight">DASH</span>
            <span className="text-[56px] font-extrabold tracking-tight text-sier-tealLight">CAM</span>
          </div>
          <p className="text-[20px] leading-snug text-[#C3FAE8] mb-8">
            Dashboard Command Center Monitoring<br />Kawasan Industri SIER
          </p>
          <ul className="space-y-3 text-sm text-[#CED4DA] leading-relaxed max-w-xl">
            <li className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-sier-tealLight flex-shrink-0" />
              Peta GIS 2D kawasan dengan lapisan aset, utilitas, CCTV dan lalu lintas
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-sier-tealLight flex-shrink-0" />
              Deteksi kecelakaan, banjir/genangan dan kemacetan berbasis AI CCTV (YOLO)
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-sier-tealLight flex-shrink-0" />
              Verifikasi operator, penugasan PIC, rute alternatif dan laporan otomatis
            </li>
          </ul>
          <p className="mt-6 text-xs text-[#8CA0B3] leading-relaxed">
            Surabaya Innovathon 2026 · SIER-09 · Tim Duta Telkom<br />
            Universitas Telkom Surabaya
          </p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-[440px] bg-white rounded-2xl p-7 shadow-[0_10px_30px_rgba(15,26,36,.1)]">
          <h1 className="text-[22px] font-semibold text-sier-dark">Masuk ke DASHCAM</h1>
          <p className="text-sm text-sier-gray mt-1">Gunakan akun sesuai peran Anda. Hak akses mengikuti peran.</p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-sier-dark mb-1">Nama pengguna</label>
              <Input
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
              <label className="block text-xs font-semibold text-sier-dark mb-1">Kata sandi</label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="sier2026"
                  autoComplete="current-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-sier-teal hover:text-sier-tealLight"
                >
                  {showPassword ? 'Sembunyikan' : 'Lihat'}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-sm text-sier-red min-h-5" role="alert">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" size="md">
              Masuk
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

          {/* Demo Accounts */}
          <div className="mt-4 bg-[#F8F9FA] rounded-xl p-3 text-xs">
            <div className="font-semibold mb-2 flex items-center gap-2">
              <span className="text-sier-teal">●</span>
              Akun demo · kata sandi semua: <code className="px-1.5 py-0.5 bg-sier-dark text-sier-tealLight rounded text-[11px] font-mono">sier2026</code>
            </div>
            <table className="w-full">
              <tbody>
                {USERS.map(user => (
                  <tr key={user.u} className="hover:bg-[#E6FCF5] cursor-pointer" onClick={() => fillDemoAccount(user)}>
                    <td className="py-1.5 px-2 font-mono text-xs">{user.u}</td>
                    <td className="py-1.5 px-2 text-sier-dark">{user.name}</td>
                    <td className="py-1.5 px-2 text-right">
                      <Button size="sm" variant="primary" onClick={e => { e.stopPropagation(); handleQuickLogin(user.u); }}>
                        Masuk cepat
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] text-sier-gray text-center">
              Atau klik baris akun untuk mengisi otomatis, lalu tekan <b>Masuk</b>.
            </p>
          </div>

          <p className="mt-3 text-center text-xs text-sier-gray">
            Prototipe · DATA DUMMY/ILUSTRASI · login belum terhubung ke server.
          </p>
        </div>
      </div>
    </div>
  );
}
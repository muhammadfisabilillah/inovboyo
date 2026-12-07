import { useState, FormEvent } from 'react';
import { Eye, EyeOff, CheckCircle } from 'lucide-react';
import { cn } from '../../utils/helpers';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { useAppStore } from '../../store/appStore';
import { USERS, DEMO_PASSWORD } from '../../constants';
import { getInitials } from '../../utils/helpers';

export function LoginPage() {
  const { login, loginAs } = useAppStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [quickLoginUser, setQuickLoginUser] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!username.trim()) {
      setError('Isi nama pengguna, mis. operator');
      return;
    }

    const success = login(username, password);
    if (!success) {
      setError('Nama pengguna atau kata sandi salah. Kata sandi demo: sier2026');
    }
  };

  const handleQuickLogin = (userId: string) => {
    const user = USERS.find(u => u.u === userId);
    if (user) {
      setQuickLoginUser(userId);
      loginAs({ role: user.role, name: user.name, u: user.u, ket: user.ket });
    }
  };

  return (
    <div className="min-h-screen bg-sier-gray/10 flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-sier-dark text-white p-12 flex-col justify-center">
        <div className="max-w-xl">
          <div className="flex items-baseline gap-2 mb-6">
            <span className="text-5xl font-extrabold tracking-tight">DASH</span>
            <span className="text-5xl font-extrabold tracking-tight text-sier-tealLight">CAM</span>
          </div>
          <p className="text-xl text-sier-tealLight/80 leading-relaxed mb-8">
            Dashboard Command Center Monitoring<br />Kawasan Industri SIER
          </p>
          <ul className="space-y-3 text-sier-gray text-base max-w-xl">
            <li className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-sier-tealLight flex-shrink-0" />
              Peta GIS 2D kawasan dengan lapisan aset, utilitas, CCTV dan lalu lintas
            </li>
            <li className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-sier-tealLight flex-shrink-0" />
              Deteksi kecelakaan, banjir/genangan dan kemacetan berbasis AI CCTV (YOLO)
            </li>
            <li className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-sier-tealLight flex-shrink-0" />
              Verifikasi operator, penugasan PIC, rute alternatif dan laporan otomatis
            </li>
          </ul>
          <p className="mt-8 text-xs text-sier-gray">
            Surabaya Innovathon 2026 · SIER-09 · Tim Duta Telkom<br />
            Universitas Telkom Surabaya
          </p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
          <Card className="w-full max-w-md shadow-xl">
            <CardHeader title="Masuk ke DASHCAM" subtitle="Gunakan akun sesuai peran Anda. Hak akses mengikuti peran." />

          <form onSubmit={handleSubmit} className="space-y-4">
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

            <Button type="submit" className="w-full" size="lg">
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
          <div className="mt-6 p-4 bg-sier-gray/5 rounded-lg border border-sier-border">
            <div className="font-semibold text-sm mb-3 flex items-center gap-2">
              <span className="text-sier-teal">●</span>
              Akun demo · kata sandi semua: <code className="px-1.5 py-0.5 bg-sier-dark text-sier-tealLight rounded text-xs font-mono">sier2026</code>
            </div>
            <table className="w-full text-sm">
              <tbody>
                {USERS.map(user => (
                  <tr key={user.u} className="hover:bg-sier-card/50 cursor-pointer" onClick={() => handleQuickLogin(user.u)}>
                    <td className="py-2 px-2 font-mono text-xs bg-sier-card rounded">{user.u}</td>
                    <td className="py-2 px-2 text-sier-dark">{user.name}</td>
                    <td className="py-2 px-2 text-right">
                      <Button size="sm" variant="primary" onClick={e => { e.stopPropagation(); handleQuickLogin(user.u); }}>
                        Masuk cepat
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-sier-gray text-center">
              Atau klik tombol <b>Masuk cepat</b> di baris akun.
            </p>
          </div>

          <p className="mt-4 text-center text-xs text-sier-gray">
            Prototipe · DATA DUMMY/ILUSTRASI · login belum terhubung ke server.
          </p>
        </Card>
      </div>
    </div>
  );
}
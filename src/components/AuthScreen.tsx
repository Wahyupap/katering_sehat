import { useState } from 'react';
import { Eye, EyeOff, Leaf, Moon, Sun, UserCheck } from 'lucide-react';
import { usePos } from '../context/PosContext';

export function AuthScreen() {
  const { login, register, theme, toggleTheme } = usePos();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('steven');
  const [password, setPassword] = useState('123');
  const [showPass, setShowPass] = useState(false);

  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');

  const [error, setError] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(username, password);
    if (!res.ok) {
      setError(res.message || 'Gagal masuk.');
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = register({
      user: regUsername,
      password: regPassword,
      name: regName,
      phone: regPhone,
      address: regAddress,
    });
    if (!res.ok) {
      setError(res.message || 'Gagal mendaftar.');
    }
  };

  const fillAndLogin = (u: string, p: string) => {
    setMode('login');
    setUsername(u);
    setPassword(p);
    setError('');
    login(u, p);
  };

  return (
    <div className="min-h-screen bg-[#F6F9F7] dark:bg-[#0D1310] flex flex-col justify-between px-4 py-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF7EE] text-[#1B7A43] dark:bg-[#142A1E] dark:text-[#4ADE80]">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-[#111815] dark:text-[#EDF2EE]">
            Nourish
          </span>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE5DF] bg-white text-[#4A5A51] hover:bg-[#F1F5F2] dark:border-[#26352C] dark:bg-[#141E18] dark:text-[#9CB0A3] dark:hover:bg-[#1C2A22]"
          aria-label="Ubah tema"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <main className="mx-auto my-8 grid w-full max-w-5xl items-stretch gap-8 lg:grid-cols-12">
        <section className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-[#DCE5DF] bg-[#EAF7EE] p-8 dark:border-[#22392B] dark:bg-[#122219]">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#1B7A43] dark:text-[#4ADE80]">
              Sistem POS Katering Sehat
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight text-[#111815] dark:text-[#EDF2EE] text-balance">
              Kelola pesanan, langganan, dan info nutrisi dalam satu tempat.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#42554A] dark:text-[#A9BCB0]">
              Pelanggan dapat memilih menu bernutrisi lengkap, berlangganan paket harian hingga
              tahunan dengan diskon otomatis, memilih jadwal antar/ambil anti-bentrok, dan menerima
              struk digital secara instan.
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-[#CBE4D3] pt-6 dark:border-[#233D2E]">
            <p className="text-xs font-semibold text-[#2E4638] dark:text-[#B9CFC1]">
              Akun Demo (users.json) — Klik untuk masuk langsung:
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillAndLogin('steven', '123')}
                className="flex flex-col items-start rounded-xl border border-[#C3DFCC] bg-white/90 p-3.5 text-left transition-colors hover:bg-white dark:border-[#294635] dark:bg-[#172C20] dark:hover:bg-[#1C3526]"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1B7A43] dark:text-[#4ADE80]">
                  <UserCheck className="h-4 w-4" />
                  <span>Pelanggan</span>
                </div>
                <p className="mt-1.5 font-mono text-xs text-[#111815] dark:text-[#EDF2EE]">
                  user: steven · pass: 123
                </p>
                <p className="mt-0.5 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                  Katalog, langganan & checkout
                </p>
              </button>

              <button
                type="button"
                onClick={() => fillAndLogin('admin', '123')}
                className="flex flex-col items-start rounded-xl border border-[#C3DFCC] bg-white/90 p-3.5 text-left transition-colors hover:bg-white dark:border-[#294635] dark:bg-[#172C20] dark:hover:bg-[#1C3526]"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1D5FBD] dark:text-[#60A5FA]">
                  <UserCheck className="h-4 w-4" />
                  <span>Admin Katering</span>
                </div>
                <p className="mt-1.5 font-mono text-xs text-[#111815] dark:text-[#EDF2EE]">
                  user: admin · pass: 123
                </p>
                <p className="mt-0.5 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                  Dashboard, produk, paket & order
                </p>
              </button>
            </div>
          </div>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-[#DCE5DF] bg-white p-8 dark:border-[#26352C] dark:bg-[#131C17]">
          <div className="inline-flex rounded-xl bg-[#F1F5F2] p-1 dark:bg-[#1B2720]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'login'
                  ? 'bg-white text-[#111815] shadow-xs dark:bg-[#25362C] dark:text-[#EDF2EE]'
                  : 'text-[#5C6B62] hover:text-[#111815] dark:text-[#9CB0A3] dark:hover:text-[#EDF2EE]'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'register'
                  ? 'bg-white text-[#111815] shadow-xs dark:bg-[#25362C] dark:text-[#EDF2EE]'
                  : 'text-[#5C6B62] hover:text-[#111815] dark:text-[#9CB0A3] dark:hover:text-[#EDF2EE]'
              }`}
            >
              Daftar Pelanggan
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-[#F2C6C6] bg-[#FCEEEE] px-4 py-3 text-xs font-medium text-[#A62828] dark:border-[#5C2626] dark:bg-[#2F1819] dark:text-[#F87171]">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <div>
                <h2 className="text-xl font-bold text-[#111815] dark:text-[#EDF2EE]">
                  Selamat datang kembali
                </h2>
                <p className="mt-1 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                  Masuk menggunakan akun pelanggan atau admin yang terdaftar.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: steven atau admin"
                  className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3.5 py-2.5 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE] dark:focus:border-[#4ADE80]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3.5 py-2.5 pr-10 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE] dark:focus:border-[#4ADE80]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C6B62] hover:text-[#111815] dark:text-[#9CB0A3]"
                    aria-label="Tampilkan kata sandi"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#1B7A43] px-4 py-3 text-sm font-semibold text-white hover:bg-[#156235] transition-colors"
              >
                Masuk ke Nourish
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-3.5">
              <div>
                <h2 className="text-xl font-bold text-[#111815] dark:text-[#EDF2EE]">
                  Buat akun pelanggan baru
                </h2>
                <p className="mt-1 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                  Akun baru langsung aktif untuk pemesanan dan berlangganan katering.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Nama Anda"
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3.5 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                    No. Telepon
                  </label>
                  <input
                    type="text"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3.5 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="username"
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3.5 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                    Kata Sandi
                  </label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimal 3 karakter"
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3.5 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                  Alamat Pengantaran Utama
                </label>
                <input
                  type="text"
                  value={regAddress}
                  onChange={(e) => setRegAddress(e.target.value)}
                  placeholder="Jl. Contoh No. 10, Jakarta"
                  className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3.5 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#1B7A43] px-4 py-3 text-sm font-semibold text-white hover:bg-[#156235] transition-colors"
              >
                Daftar & Mulai Pesan
              </button>
            </form>
          )}
        </section>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-[#6B7A71] dark:text-[#899C90]">
        Nourish · Sistem POS Katering Sehat · Data statis interaktif berbasis React Context
      </footer>
    </div>
  );
}

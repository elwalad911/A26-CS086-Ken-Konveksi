import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Btn, Doodle, Eyebrow, Heading, Logo, Notice } from "../components/ui";
import { useAuth } from "../lib/auth";
import { navigate } from "../lib/router";
import { CONFIG } from "../lib/config";

export default function LoginPage({ next = "/" }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email))
      return setError("Masukkan alamat email yang valid.");
    if (!password) return setError("Password belum diisi.");
    setBusy(true);
    try {
      await login(email, password);
      navigate(next);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Panel kiri — section gelap ala website */}
      <section className="relative hidden flex-col overflow-hidden border-r border-ink bg-night p-12 text-surface lg:flex">
        <div className="flex items-center gap-3">
          <Logo size={48} />
          <div>
            <b className="block font-serif text-2xl font-normal leading-none">
              Ken Konveksi
            </b>
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/70">
              Admin Panel
            </span>
          </div>
        </div>

        <div className="relative z-10 mt-auto max-w-[32rem]">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/70">Khusus Owner &amp; admin</p>
          <Heading
            as="h1"
            size="text-[clamp(44px,4.6vw,68px)]"
            className="mt-3"
          >
            Kelola pesanan, <em>katalog</em>, dan hasil produksi.
          </Heading>
          <p className="mt-5 max-w-[44ch] text-[14px] text-rule">
            Pengunjung website tetap bisa melihat katalog, menghitung estimasi,
            dan memesan tanpa login.
          </p>
        </div>

        <Doodle dark size={150} className="right-16 top-24 rotate-[-8deg]" />
        <Doodle dark size={96} className="right-52 top-56 rotate-[10deg]" />
        <Doodle
          dark
          size={72}
          className="right-12 top-[22rem] rotate-[-4deg]"
        />
      </section>

      {/* Form */}
      <section className="flex items-center justify-center bg-paper px-5 py-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <Logo size={44} />
            <b className="font-serif text-2xl font-normal">Ken Konveksi</b>
          </div>

          <Eyebrow>Admin Panel</Eyebrow>
          <Heading as="h2" size="text-5xl" className="mt-2">
            Masuk
          </Heading>
          <p className="mt-3 text-[14px] text-muted">
            Gunakan email dan password admin.
          </p>

          <form
            onSubmit={submit}
            noValidate
            className="mt-8 grid gap-5 border border-ink bg-surface p-6"
          >
            <label className="grid gap-2">
              <span className="mono-label">Email</span>
              <span className="relative">
                <Mail
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="field pl-10"
                  aria-invalid={!!error}
                />
              </span>
            </label>

            <label className="grid gap-2">
              <span className="flex items-center justify-between">
                <span className="mono-label">Password</span>
                <button
                  type="button"
                  onClick={() => setForgot((v) => !v)}
                  className="cursor-pointer text-[12px] text-muted underline-offset-4 hover:text-ink hover:underline"
                >
                  Lupa password?
                </button>
              </span>
              <span className="relative">
                <Lock
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="field px-10"
                  aria-invalid={!!error}
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={
                    show ? "Sembunyikan password" : "Tampilkan password"
                  }
                  className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center text-muted hover:text-ink"
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>

            {forgot && (
              <Notice>
                Password admin dikelola di database backend. Hubungi developer
                untuk melakukan reset akun.
              </Notice>
            )}

            {error && (
              <Notice tone="bad">
                <span role="alert">{error}</span>
              </Notice>
            )}

            <Btn type="submit" disabled={busy} className="w-full">
              {busy ? "Memeriksa…" : "Masuk ke Admin Panel"}
            </Btn>
          </form>

          {CONFIG.websiteUrl ? (
            <a
              href={CONFIG.websiteUrl}
              className="mt-8 inline-flex items-center gap-2 text-[13px] text-muted hover:text-ink"
            >
              <ArrowLeft size={15} /> Kembali ke website
            </a>
          ) : (
            <span
              aria-disabled="true"
              title="Tautan website belum diatur. Isi VITE_WEBSITE_URL saat build admin."
              className="mt-8 inline-flex cursor-not-allowed items-center gap-2 text-[13px] text-muted"
            >
              <ArrowLeft size={15} /> Kembali ke website
            </span>
          )}
        </div>
      </section>
    </div>
  );
}

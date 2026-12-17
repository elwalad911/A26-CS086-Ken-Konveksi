import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Shirt,
} from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@dashboard/components/ui/alert";
import { Button } from "@dashboard/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@dashboard/components/ui/card";
import { Separator } from "@dashboard/components/ui/separator";
import { FormInput } from "@dashboard/components/form/FormInput";
import { FormPasswordInput } from "@dashboard/components/form/FormPasswordInput";
import { loginDashboard } from "@dashboard/lib/auth";
import { createJoiResolver } from "@dashboard/lib/validation";
import { loginSchema } from "@dashboard/schemas/loginSchema";

const MODULE_HIGHLIGHTS = [
  {
    code: "01",
    title: "Katalog & Bahan",
    text: "Kelola daftar produk, MOQ, dan kompatibilitas kain kanonik.",
  },
  {
    code: "02",
    title: "Aturan Harga",
    text: "Atur tarif sablon, bordir, dan tier potongan jumlah.",
  },
  {
    code: "03",
    title: "Operasional Pesanan",
    text: "Pantau estimasi pesanan dan ringkasan konsultasi pelanggan.",
  },
];

export default function LoginPage({ onSuccess }) {
  const [serverError, setServerError] = useState("");

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: createJoiResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onTouched",
  });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const session = await loginDashboard(values);
      onSuccess?.(session);
    } catch (error) {
      setServerError(
        error?.message || "Gagal masuk ke dashboard. Silakan coba lagi.",
      );
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Top utility bar */}
      <header className="border-b border-ink bg-surface">
        <div className="mx-auto flex h-[72px] max-w-page items-center justify-between px-6 lg:px-12">
          <div className="flex items-center gap-4">
            <a href="/" aria-label="Beranda Ken Konveksi" className="shrink-0">
              <img
                src="/logo.svg"
                alt="KEN"
                width={44}
                height={44}
                className="h-11 w-11"
              />
            </a>
            <div className="hidden border-l border-rule pl-4 sm:block">
              <p className="mono-label">Ken Konveksi</p>
            </div>
          </div>

          <a
            href="/"
            className="inline-flex items-center gap-2 border border-ink bg-transparent px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink transition hover:bg-ink hover:text-surface"
          >
            <ArrowLeft size={13} /> Kembali ke Katalog
          </a>
        </div>
      </header>

      {/* Main editorial split layout */}
      <main className="mx-auto flex min-h-[calc(100vh-72px)] max-w-page items-center px-6 py-10 lg:px-12 lg:py-16">
        <div className="grid w-full border border-ink lg:grid-cols-[1.1fr_0.9fr]">
          {/* Left editorial dark panel */}
          <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-night to-night-2 p-8 text-white sm:p-12">
            <Shirt
              aria-hidden="true"
              strokeWidth={0.8}
              size={112}
              className="pointer-events-none absolute -right-4 top-8 text-white opacity-10"
            />

            <div>
              <h1 className="mt-8 font-serif text-[44px] leading-[1.0] tracking-tight sm:text-[56px]">
                Kelola produksi <em>konveksi</em> dalam satu meja kerja.
              </h1>

              <p className="mt-5 max-w-[440px] text-[13px] leading-relaxed text-white/70">
                Masuk untuk memperbarui katalog produk, menyesuaikan tarif
                bahan, dan memantau estimasi pesanan pelanggan Ken Konveksi.
              </p>
            </div>
          </section>

          {/* Right login card */}
          <Card className="flex flex-col justify-between border-0 border-t border-ink lg:border-l lg:border-t-0">
            <div>
              <CardHeader className="p-8 pb-0 sm:p-12 sm:pb-0">
                <CardTitle className="mt-2">Masuk ke Dashboard.</CardTitle>
                <CardDescription>
                  Masukkan email dan kata sandi akun admin Ken Konveksi Anda.
                </CardDescription>
              </CardHeader>

              <CardContent className="p-8 sm:p-12">
                <form
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                  className="space-y-6"
                >
                  {serverError && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Gagal Masuk</AlertTitle>
                      <AlertDescription>{serverError}</AlertDescription>
                    </Alert>
                  )}

                  <FormInput
                    control={control}
                    name="email"
                    label="Email Admin"
                    type="email"
                    placeholder="admin@kenkonveksi.id"
                    autoComplete="email"
                    required
                  />

                  <FormPasswordInput
                    control={control}
                    name="password"
                    label="Kata Sandi"
                    placeholder="Minimal 6 karakter"
                    autoComplete="current-password"
                    required
                  />

                  <Separator />

                  <Button
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    className="w-full"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        Memverifikasi...
                      </>
                    ) : (
                      <>
                        Masuk ke Dashboard <ArrowRight size={14} />
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}

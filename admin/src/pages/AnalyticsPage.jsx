import { useEffect, useState } from 'react'
import { ExternalLink, RefreshCw } from 'lucide-react'
import { Btn, Heading, Notice, PageHeader, Spinner } from '../components/ui'
import { CONFIG } from '../lib/config'

export default function AnalyticsPage() {
  const [key, setKey] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [slow, setSlow] = useState(false)
  const publicUrl = CONFIG.streamlitUrl.replace(/[?&]embed=true/, '')

  useEffect(() => {
    setLoaded(false)
    setSlow(false)
    const timer = setTimeout(() => setSlow(true), 20000)
    return () => clearTimeout(timer)
  }, [key])

  return (
    <>
      <PageHeader
        eyebrow="Analitik · Streamlit"
        title={<>Analisis <em>usaha</em></>}
        desc="Dashboard analitik KenKonveksi dari tim Data Science, disematkan langsung dari Streamlit."
      >
        <Btn variant="outline" onClick={() => setKey((k) => k + 1)}><RefreshCw size={14} /> Muat ulang</Btn>
        <Btn as="a" href={publicUrl} target="_blank" rel="noopener"><ExternalLink size={14} /> Buka di tab baru</Btn>
      </PageHeader>

      <div className="card relative overflow-hidden bg-white">
        {!loaded && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-surface">
            <div className="grid justify-items-center gap-3 p-5 text-center">
              <Spinner />
              <Heading size="text-2xl">Memuat dashboard analitik…</Heading>
              <p className="max-w-[46ch] text-[12px] text-muted">
                {slow
                  ? 'Masih memuat… Kalau terlalu lama, klik "Buka di tab baru".'
                  : 'Aplikasi Streamlit gratis bisa "tidur" kalau lama tidak dibuka. Pemuatan pertama bisa sampai ±30 detik.'}
              </p>
            </div>
          </div>
        )}
        <iframe
          key={key}
          src={CONFIG.streamlitUrl}
          title="Dashboard Analitik KenKonveksi"
          width="100%"
          height="900"
          style={{ border: 'none' }}
          onLoad={() => setLoaded(true)}
          className="block"
        />
      </div>

      <Notice className="mt-4">
        Jika muncul tulisan <b className="text-ink">"This app has gone to sleep"</b>, klik <b className="text-ink">"Yes, get this app back up!"</b> di dalam dashboard, lalu tunggu sebentar.
      </Notice>
    </>
  )
}

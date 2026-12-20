import { useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { Btn, Empty, Notice, PageHeader } from '../components/ui'
import { useCatalog } from '../context/CatalogContext'
import { CATEGORY_LABELS } from '../data/fallbackCatalog'

export default function FabricsPage() {
  const { fabrics, products, status, error, reload } = useCatalog()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('semua')

  const usedBy = (code) => products.filter((p) => p.compatible_fabrics.includes(code))
  const s = q.trim().toLowerCase()
  const rows = fabrics.filter((f) =>
    (cat === 'semua' || (f.category_suitability || []).includes(cat)) &&
    (!s || [f.name, f.code, f.characteristics].join(' ').toLowerCase().includes(s)))

  return (
    <>
      <PageHeader
        title="Bahan"
        desc="Daftar bahan dari GET /fabrics. Untuk mengubah bahan atau harga, edit backend/src/data/catalog.js lalu jalankan npm test."
      >
        <Btn variant="outline" onClick={reload}><RefreshCw size={14} /> Muat ulang</Btn>
      </PageHeader>

      {status === 'offline' && <Notice tone="warn" className="mb-5">Backend offline ({error}). Menampilkan snapshot bahan offline.</Notice>}

      <div className="mb-5 flex flex-wrap gap-3">
        <label className="relative flex-[1_1_260px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" className="field pl-10" placeholder="Cari bahan…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari bahan" />
        </label>
        <select className="field w-auto min-w-[190px]" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Cocok untuk">
          <option value="semua">Semua kategori</option>
          {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>Cocok untuk {v}</option>)}
        </select>
      </div>

      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse">
            <thead>
              <tr className="border-b border-ink text-left">
                {['Bahan', 'Ketebalan', 'Karakteristik', 'Cocok untuk', 'Dipakai produk'].map((h) => (
                  <th key={h} className="mono-label px-4 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule align-top">
              {rows.map((f) => (
                <tr key={f.code} className="hover:bg-paper">
                  <td className="px-4 py-3.5"><b className="text-[13px]">{f.name}</b><div className="font-mono text-[11px] text-muted">{f.code}</div></td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-[12px]">{f.thickness || '-'}</td>
                  <td className="max-w-[34ch] px-4 py-3.5 text-[12px] text-muted">{f.characteristics || '-'}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {(f.category_suitability || []).map((c) => (
                        <span key={c} className="border border-ink px-1.5 py-0.5 font-mono text-[11px] uppercase">{CATEGORY_LABELS[c] ?? c}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[12px]">{usedBy(f.code).map((p) => p.name).join(', ') || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card"><Empty title="Tidak ada bahan" text="Ubah kata kunci atau kategori." /></div>
      )}
    </>
  )
}

import { useMemo, useState } from 'react'
import { Code2, X } from 'lucide-react'
import { Btn, DropZone, Field, Heading, Notice, PageHeader, SafeImage, useToast } from '../components/ui'
import { Link, navigate } from '../lib/router'
import { store } from '../lib/store'
import { useCatalog } from '../context/CatalogContext'
import { CATEGORY_LABELS, resolveCategoryImage } from '../data/fallbackCatalog'
import { fileToDataURL, rupiah, slugify, uid } from '../lib/format'
import { draftToCatalogSnippet } from '../lib/catalogExport'

const EMPTY = {
  name: '',
  slug: '',
  category: 'kaos',
  description: '',
  compatible_fabrics: [],
  fabric_prices: {},
  default_print_method: 'sablon-dtf',
  min_order: 12,
  estimated_days_min: 7,
  estimated_days_max: 14,
  highlights: [],
  supports_long_sleeve: false,
  long_sleeve_surcharge: 10000,
  supports_zipper: false,
  is_featured: false,
  image: '',
  gallery: [],
}

const Section = ({ title, children }) => (
  <section className="grid gap-4 border-t border-ink pt-5 first:border-0 first:pt-0">
    <Heading size="text-xl">{title}</Heading>
    {children}
  </section>
)

export default function ProductFormPage({ params }) {
  const toast = useToast()
  const { fabrics, products, printMethods } = useCatalog()
  const id = params.get('id')
  const existing = id ? store.get('drafts', id) : null
  const [f, setF] = useState(() => {
    const base = { ...EMPTY, ...(existing || {}) }
    return {
      ...base,
      compatible_fabrics: Array.isArray(base.compatible_fabrics) ? base.compatible_fabrics : [],
      fabric_prices: base.fabric_prices && typeof base.fabric_prices === 'object' ? base.fabric_prices : {},
      highlights: Array.isArray(base.highlights) ? base.highlights : [],
      gallery: Array.isArray(base.gallery) ? base.gallery : [],
    }
  })
  const [slugTouched, setSlugTouched] = useState(Boolean(existing))
  const [showCode, setShowCode] = useState(false)
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const highlights = (f.highlightsText ?? f.highlights.join('\n')).split('\n').map((t) => t.trim()).filter(Boolean)

  // Bahan yang cocok untuk kategori tampil lebih dulu.
  const fabricOptions = useMemo(
    () => [...fabrics].sort((a, b) =>
      Number((b.category_suitability || []).includes(f.category)) - Number((a.category_suitability || []).includes(f.category))),
    [fabrics, f.category],
  )

  const toggleFabric = (code) =>
    setF((s) => {
      const on = s.compatible_fabrics.includes(code)
      return { ...s, compatible_fabrics: on ? s.compatible_fabrics.filter((c) => c !== code) : [...s.compatible_fabrics, code] }
    })

  const setMain = async (files) => {
    try { set('image', await fileToDataURL(files[0])) } catch { toast('File harus berupa gambar') }
  }
  const addGallery = async (files) => {
    const room = 10 - f.gallery.length
    if (room <= 0) return toast('Maksimal 10 foto')
    const list = [...files].filter((x) => x.type.startsWith('image/'))
    if (list.length > room) toast(`Hanya ${room} foto pertama yang ditambahkan (maks 10)`)
    const out = []
    for (const file of list.slice(0, room)) out.push(await fileToDataURL(file, 800, 0.75))
    setF((s) => ({ ...s, gallery: [...s.gallery, ...out] }))
  }

  const validate = () => {
    const err = []
    if (!f.name.trim()) err.push('nama produk')
    if (!f.slug) err.push('slug')
    else if (products.some((p) => p.slug === f.slug)) err.push(`slug "${f.slug}" sudah dipakai katalog server`)
    if (!f.compatible_fabrics.length) err.push('minimal 1 bahan')
    if (f.compatible_fabrics.some((c) => !(Number(f.fabric_prices[c]) > 0))) err.push('harga untuk setiap bahan')
    if (Number(f.estimated_days_min) > Number(f.estimated_days_max)) err.push('lama pengerjaan (min ≤ maks)')
    return err
  }

  const submit = (e) => {
    e.preventDefault()
    const err = validate()
    if (err.length) return toast('Periksa: ' + err.join(', '))
    try {
      store.save('drafts', {
        ...f,
        highlights,
        highlightsText: undefined,
        name: f.name.trim(),
        description: f.description.trim(),
        id: existing?.id || uid('draft'),
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      toast(existing ? 'Draft diperbarui' : 'Draft produk disimpan')
      navigate('/products')
    } catch (er) {
      toast(er.message)
    }
  }

  const label = CATEGORY_LABELS[f.category] ?? f.category
  const prices = f.compatible_fabrics.map((c) => Number(f.fabric_prices[c] || 0)).filter((n) => n > 0)
  const previewImg = f.image || resolveCategoryImage(label)
  const code = draftToCatalogSnippet({ ...f, highlights })

  return (
    <>
      <PageHeader
        eyebrow={existing ? `Produk / Draft / ${existing.name}` : 'Produk / Draft baru'}
        title={existing ? 'Edit draft produk' : 'Tambah produk'}
        desc="Isian mengikuti format katalog backend. Draft tersimpan di admin; setelah dicek Owner, salin kodenya ke backend/src/data/catalog.js."
      />

      <Notice className="mb-5">
        <b className="text-ink">Penyimpanan lokal:</b> draft dan foto produk tersimpan di localStorage browser admin ini (foto sebagai data URL), belum masuk ke katalog backend maupun website.
      </Notice>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <form onSubmit={submit} noValidate className="card grid gap-6 p-6">
          <Section title="Informasi produk">
            <Field label="Nama produk">
              <input
                className="field"
                maxLength={80}
                placeholder="Contoh: Kemeja PDH Instansi"
                value={f.name}
                onChange={(e) => setF((s) => ({ ...s, name: e.target.value, slug: slugTouched ? s.slug : slugify(e.target.value) }))}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Slug (URL)" hint={`Tampil di ${'/produk/'}${f.slug || '…'}`}>
                <input className="field font-mono" value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)) }} />
              </Field>
              <Field label="Kategori">
                <select className="field" value={f.category} onChange={(e) => set('category', e.target.value)}>
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Deskripsi">
              <textarea className="field min-h-[96px]" placeholder="Jahitan, model, kegunaan…" value={f.description} onChange={(e) => set('description', e.target.value)} />
            </Field>
            <Field label="Keunggulan (satu per baris)">
              <textarea
                className="field min-h-[90px]"
                placeholder={'Jahitan rantai kuat\nBisa bordir logo instansi'}
                value={f.highlightsText ?? f.highlights.join('\n')}
                onChange={(e) => set('highlightsText', e.target.value)}
              />
            </Field>
          </Section>

          <Section title="Bahan & harga per pcs">
            <p className="text-[12px] text-muted">Centang bahan yang tersedia, lalu isi harga per pcs untuk masing-masing (sama seperti <code>fabricPrices</code> di backend).</p>
            <div className="grid gap-2">
              {fabricOptions.map((fb) => {
                const on = f.compatible_fabrics.includes(fb.code)
                const fits = (fb.category_suitability || []).includes(f.category)
                return (
                  <div key={fb.code} className={`grid items-center gap-3 border border-ink px-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_11rem] ${on ? 'bg-white' : 'bg-surface'}`}>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" className="mt-1 size-4 accent-ink" checked={on} onChange={() => toggleFabric(fb.code)} />
                      <span>
                        <b className="text-[13px]">{fb.name}</b>
                        {fits && <span className="ml-2 bg-ink px-1.5 py-0.5 font-mono text-[11px] uppercase text-surface">cocok</span>}
                        <span className="block text-[11px] text-muted">{fb.thickness}</span>
                      </span>
                    </label>
                    {on && (
                      <input
                        type="number"
                        min="0"
                        step="500"
                        className="field py-2 font-mono"
                        placeholder="Harga / pcs"
                        aria-label={`Harga ${fb.name}`}
                        value={f.fabric_prices[fb.code] ?? ''}
                        onChange={(e) => set('fabric_prices', { ...f.fabric_prices, [fb.code]: e.target.value })}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </Section>

          <Section title="Produksi">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Metode cetak default">
                <select className="field" value={f.default_print_method} onChange={(e) => set('default_print_method', e.target.value)}>
                  {Object.values(printMethods).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}{m.pricePerUnit ? ` (+${rupiah(m.pricePerUnit)})` : ''}</option>
                  ))}
                </select>
              </Field>
              <Field label="Minimal order (MOQ, pcs)">
                <input type="number" min="1" className="field" value={f.min_order} onChange={(e) => set('min_order', e.target.value)} />
              </Field>
              <Field label="Lama pengerjaan min (hari)">
                <input type="number" min="1" className="field" value={f.estimated_days_min} onChange={(e) => set('estimated_days_min', e.target.value)} />
              </Field>
              <Field label="Lama pengerjaan maks (hari)">
                <input type="number" min="1" className="field" value={f.estimated_days_max} onChange={(e) => set('estimated_days_max', e.target.value)} />
              </Field>
            </div>
            <div className="grid gap-3">
              <label className="flex cursor-pointer items-center gap-3 text-[13px]">
                <input type="checkbox" className="size-4 accent-ink" checked={f.supports_long_sleeve} onChange={(e) => set('supports_long_sleeve', e.target.checked)} />
                Tersedia lengan panjang
              </label>
              {f.supports_long_sleeve && (
                <Field label="Tambahan lengan panjang (Rp / pcs)" className="max-w-xs">
                  <input type="number" min="0" step="500" className="field" value={f.long_sleeve_surcharge} onChange={(e) => set('long_sleeve_surcharge', e.target.value)} />
                </Field>
              )}
              <label className="flex cursor-pointer items-center gap-3 text-[13px]">
                <input type="checkbox" className="size-4 accent-ink" checked={f.supports_zipper} onChange={(e) => set('supports_zipper', e.target.checked)} />
                Tersedia opsi resleting
              </label>
              <label className="flex cursor-pointer items-center gap-3 text-[13px]">
                <input type="checkbox" className="size-4 accent-ink" checked={f.is_featured} onChange={(e) => set('is_featured', e.target.checked)} />
                Jadikan produk unggulan
              </label>
            </div>
          </Section>

          <Section title="Foto">
            <div className="grid items-start gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
              <div className="relative aspect-[3/4] overflow-hidden border border-ink bg-rule">
                <SafeImage src={previewImg} alt="" className="h-full w-full object-cover" />
                <span className="absolute left-2 top-2 bg-surface/90 px-1.5 py-0.5 font-mono text-[11px] uppercase text-muted">{f.image ? 'Foto utama' : previewImg ? 'Gambar kategori' : 'Belum ada foto'}</span>
              </div>
              <div className="grid content-start gap-2.5">
                <DropZone onFiles={setMain} title="Foto produk utama" hint="Kalau kosong, dipakai gambar kategori bila tersedia" />
                {f.image && <Btn type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => set('image', '')}>Hapus foto utama</Btn>}
              </div>
            </div>
            <DropZone multiple onFiles={addGallery} title="Foto outfit / dipakai" hint={f.gallery.length ? `${f.gallery.length} / 10 foto` : 'Maksimal 10 foto'} />
            {f.gallery.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2">
                {f.gallery.map((g, i) => (
                  <div key={i} className="relative aspect-square overflow-hidden border border-ink">
                    <img src={g} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                    <button type="button" aria-label={`Hapus foto ${i + 1}`} onClick={() => set('gallery', f.gallery.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid size-6 cursor-pointer place-items-center bg-ink text-surface">
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[11px] text-muted">Foto disimpan di browser admin. Untuk tampil di website, kirim file aslinya ke tim frontend (folder <code>frontend/public/images/</code>).</p>
          </Section>

          <div className="flex flex-wrap justify-end gap-3 border-t border-ink pt-5">
            <Btn as={Link} to="/products" variant="outline">Batal</Btn>
            <Btn type="submit">{existing ? 'Simpan draft' : 'Simpan sebagai draft'}</Btn>
          </div>
        </form>

        <aside className="grid gap-4 xl:sticky xl:top-6">
          <div className="card">
            <p className="mono-label border-b border-ink px-4 py-3">Pratinjau di katalog</p>
            <div className="relative aspect-[4/3] overflow-hidden bg-rule">
              <SafeImage src={previewImg} alt="" className="h-full w-full object-cover" />
              <span className="absolute left-2 top-2 bg-surface/90 px-1.5 py-0.5 font-mono text-[11px] uppercase text-muted">{label}</span>
            </div>
            <div className="grid gap-1 border-t border-ink p-4">
              <h3 className="text-[14px] font-bold">{f.name.trim() || 'Nama produk'}</h3>
              <p className="font-mono text-[12px]">
                {prices.length ? (Math.min(...prices) === Math.max(...prices) ? rupiah(prices[0]) : `${rupiah(Math.min(...prices))} – ${rupiah(Math.max(...prices))}`) : 'Harga belum diisi'}
              </p>
              <p className="text-[11px] text-muted">MOQ {f.min_order} pcs · {f.estimated_days_min}–{f.estimated_days_max} hari kerja</p>
            </div>
          </div>

          <div className="card">
            <button type="button" onClick={() => setShowCode((v) => !v)} className="flex w-full cursor-pointer items-center gap-2 px-4 py-3 text-left">
              <Code2 size={15} /> <span className="mono-label text-ink">Kode untuk catalog.js</span>
              <span className="ml-auto font-mono text-[11px] text-muted">{showCode ? 'Tutup' : 'Lihat'}</span>
            </button>
            {showCode && (
              <pre className="max-h-80 overflow-auto border-t border-ink bg-night p-4 font-mono text-[11px] leading-relaxed text-rule">{code}</pre>
            )}
          </div>
          <Notice>Slug harus unik. Setelah ditempel ke backend, tambahkan <code>id</code> berikutnya dan jalankan <code>npm test</code> di folder backend.</Notice>
        </aside>
      </div>
    </>
  )
}

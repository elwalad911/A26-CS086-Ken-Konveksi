import { useEffect, useMemo, useState } from 'react'
import { Loader2, Trash2, X } from 'lucide-react'
import { Btn, DropZone, Field, Heading, Notice, PageHeader, useToast } from '../components/ui'
import { Link, navigate } from '../lib/router'
import { createProduct, deleteProduct, fetchProductBySlug, updateProduct, uploadImage } from '../lib/api'
import { useCatalog } from '../context/CatalogContext'
import { CATEGORY_LABELS, categoryImage } from '../data/fallbackCatalog'
import { fileToDataURL, rupiah, slugify } from '../lib/format'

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
  image_url: '',
  gallery: [],
}

const Section = ({ title, children }) => (
  <section className="grid gap-4 border-t border-ink pt-5 first:border-0 first:pt-0">
    <Heading size="text-xl">{title}</Heading>
    {children}
  </section>
)

function toFormState(product) {
  return {
    name: product.name ?? '',
    slug: product.slug ?? '',
    category: product.category ?? 'kaos',
    description: product.description ?? '',
    compatible_fabrics: Array.isArray(product.compatible_fabrics) ? product.compatible_fabrics : [],
    fabric_prices: product.fabric_prices ? { ...product.fabric_prices } : {},
    default_print_method: product.default_print_method ?? 'polos',
    min_order: Number(product.min_order ?? product.moq ?? 12),
    estimated_days_min: Number(product.estimated_days_min ?? 7),
    estimated_days_max: Number(product.estimated_days_max ?? 14),
    highlights: Array.isArray(product.highlights) ? product.highlights : [],
    supports_long_sleeve: Boolean(product.supports_long_sleeve),
    long_sleeve_surcharge: Number(product.long_sleeve_surcharge ?? 0),
    supports_zipper: Boolean(product.supports_zipper),
    is_featured: Boolean(product.is_featured),
    image_url: typeof product.image_url === 'string' ? product.image_url : '',
    gallery: Array.isArray(product.gallery) ? product.gallery : [],
  }
}

export default function ProductFormPage({ params }) {
  const toast = useToast()
  const { fabrics, products, printMethods, status, reload } = useCatalog()
  const slugParam = params.get('slug') || params.get('id')
  const isEditMode = Boolean(slugParam)

  const cachedExisting = useMemo(() => {
    if (!slugParam) return null
    return products.find((p) => p.slug === slugParam || String(p.id) === slugParam) || null
  }, [products, slugParam])

  const [existing, setExisting] = useState(cachedExisting)
  const [loadingExisting, setLoadingExisting] = useState(isEditMode && !cachedExisting)
  const [f, setF] = useState(() => (cachedExisting ? toFormState(cachedExisting) : EMPTY))
  const [slugTouched, setSlugTouched] = useState(isEditMode)
  const [saving, setSaving] = useState(false)
  const [uploadingMain, setUploadingMain] = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (!isEditMode) return
    if (cachedExisting) {
      setExisting(cachedExisting)
      setF(toFormState(cachedExisting))
      setLoadingExisting(false)
      return
    }
    let cancelled = false
    setLoadingExisting(true)
    fetchProductBySlug(slugParam)
      .then((data) => {
        if (cancelled) return
        if (!data) {
          setFormError('Produk tidak ditemukan di server.')
          return
        }
        setExisting(data)
        setF(toFormState(data))
      })
      .catch((err) => {
        if (!cancelled) setFormError(err.message || 'Gagal memuat data produk.')
      })
      .finally(() => {
        if (!cancelled) setLoadingExisting(false)
      })
    return () => {
      cancelled = true
    }
  }, [isEditMode, slugParam, cachedExisting])

  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const highlights = (f.highlightsText ?? f.highlights.join('\n'))
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean)

  // Bahan yang cocok untuk kategori tampil lebih dulu.
  const fabricOptions = useMemo(
    () =>
      [...fabrics].sort(
        (a, b) =>
          Number((b.category_suitability || []).includes(f.category)) -
          Number((a.category_suitability || []).includes(f.category)),
      ),
    [fabrics, f.category],
  )

  const toggleFabric = (code) =>
    setF((s) => {
      const on = s.compatible_fabrics.includes(code)
      return {
        ...s,
        compatible_fabrics: on
          ? s.compatible_fabrics.filter((c) => c !== code)
          : [...s.compatible_fabrics, code],
      }
    })

  const setMain = async (files) => {
    const file = files?.[0]
    if (!file) return
    setFormError('')
    setUploadingMain(true)
    try {
      const dataUrl = await fileToDataURL(file, 1200, 0.85)
      const uploaded = await uploadImage(dataUrl)
      if (!uploaded?.url) throw new Error('URL gambar tidak diterima dari server.')
      set('image_url', uploaded.url)
      toast('Foto utama berhasil diunggah ke Cloudinary')
    } catch (err) {
      const msg = err.message || 'Gagal mengunggah foto utama.'
      setFormError(msg)
      toast(msg)
    } finally {
      setUploadingMain(false)
    }
  }

  const addGallery = async (files) => {
    const list = [...(files || [])].filter((x) => x.type.startsWith('image/'))
    if (!list.length) return toast('File harus berupa gambar')
    const room = 10 - f.gallery.length
    if (room <= 0) return toast('Maksimal 10 foto galeri')
    if (list.length > room) toast(`Hanya ${room} foto pertama yang diunggah (maks 10)`)

    setFormError('')
    setUploadingGallery(true)
    try {
      const uploadedUrls = []
      for (const file of list.slice(0, room)) {
        const dataUrl = await fileToDataURL(file, 1000, 0.8)
        const uploaded = await uploadImage(dataUrl)
        if (uploaded?.url) uploadedUrls.push(uploaded.url)
      }
      if (uploadedUrls.length > 0) {
        setF((s) => ({ ...s, gallery: [...s.gallery, ...uploadedUrls] }))
        toast(`${uploadedUrls.length} foto berhasil diunggah ke Cloudinary`)
      }
    } catch (err) {
      const msg = err.message || 'Gagal mengunggah foto galeri.'
      setFormError(msg)
      toast(msg)
    } finally {
      setUploadingGallery(false)
    }
  }

  const validate = () => {
    const err = []
    if (!f.name.trim()) err.push('nama produk')
    if (!f.slug) err.push('slug')
    else if (
      products.some(
        (p) => p.slug === f.slug && (!isEditMode || p.slug !== existing?.slug),
      )
    ) {
      err.push(`slug "${f.slug}" sudah dipakai produk lain`)
    }
    if (!f.compatible_fabrics.length) err.push('minimal 1 bahan')
    if (f.compatible_fabrics.some((c) => !(Number(f.fabric_prices[c]) > 0))) {
      err.push('harga untuk setiap bahan')
    }
    if (Number(f.min_order) < 1) err.push('MOQ minimal 1 pcs')
    if (Number(f.estimated_days_min) > Number(f.estimated_days_max)) {
      err.push('lama pengerjaan (min ≤ maks)')
    }
    return err
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    const err = validate()
    if (err.length) {
      const msg = 'Periksa: ' + err.join(', ')
      setFormError(msg)
      return toast(msg)
    }

    const fabricPrices = {}
    for (const code of f.compatible_fabrics) {
      fabricPrices[code] = Number(f.fabric_prices[code])
    }

    const payload = {
      name: f.name.trim(),
      slug: f.slug.trim().toLowerCase(),
      category: f.category,
      description: f.description.trim(),
      compatible_fabrics: f.compatible_fabrics,
      fabric_prices: fabricPrices,
      default_print_method: f.default_print_method,
      min_order: Number(f.min_order),
      estimated_days_min: Number(f.estimated_days_min),
      estimated_days_max: Number(f.estimated_days_max),
      highlights,
      supports_long_sleeve: Boolean(f.supports_long_sleeve),
      long_sleeve_surcharge: Number(f.supports_long_sleeve ? f.long_sleeve_surcharge : 0),
      supports_zipper: Boolean(f.supports_zipper),
      is_featured: Boolean(f.is_featured),
      image_url: f.image_url.trim(),
      gallery: f.gallery.map((u) => String(u).trim()).filter(Boolean),
    }

    setSaving(true)
    try {
      if (isEditMode) {
        const target = existing?.id ?? slugParam
        await updateProduct(target, payload)
        await reload()
        toast('Produk berhasil diperbarui')
      } else {
        await createProduct(payload)
        await reload()
        toast('Produk berhasil ditambahkan')
      }
      navigate('/products')
    } catch (err) {
      const msg = err.message || 'Gagal menyimpan produk ke server.'
      setFormError(msg)
      toast(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!existing) return
    const target = existing.id ?? existing.slug
    if (!confirm(`Hapus produk "${existing.name}" dari katalog server?`)) return
    setSaving(true)
    try {
      await deleteProduct(target)
      await reload()
      toast(`Produk "${existing.name}" dihapus`)
      navigate('/products')
    } catch (err) {
      const msg = err.message || 'Gagal menghapus produk.'
      setFormError(msg)
      toast(msg)
    } finally {
      setSaving(false)
    }
  }

  const label = CATEGORY_LABELS[f.category] ?? f.category
  const prices = f.compatible_fabrics
    .map((c) => Number(f.fabric_prices[c] || 0))
    .filter((n) => n > 0)
  const previewImg =
    f.image_url.trim() || import.meta.env.BASE_URL + 'images/' + categoryImage(label)

  if (loadingExisting) {
    return (
      <div className="grid min-h-[40vh] place-items-center font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
        <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Memuat produk…</span>
      </div>
    )
  }

  return (
    <>
      <PageHeader
        eyebrow={isEditMode ? `Produk / Edit / ${existing?.name || slugParam}` : 'Produk / Baru'}
        title={isEditMode ? 'Edit produk' : 'Tambah produk'}
        desc="Perubahan disimpan langsung ke database backend Ken Konveksi melalui REST API terautentikasi."
      >
        {isEditMode && existing && (
          <Btn
            type="button"
            variant="outline"
            disabled={saving || status === 'offline'}
            onClick={handleDelete}
            className="hover:!bg-bad hover:!text-white hover:!border-bad"
          >
            <Trash2 size={14} /> Hapus produk
          </Btn>
        )}
      </PageHeader>

      {status === 'offline' && (
        <Notice tone="warn" className="mb-5">
          Backend offline. Nyalakan server backend terlebih dahulu untuk menyimpan perubahan produk.
        </Notice>
      )}

      {formError && (
        <Notice tone="warn" className="mb-5">
          {formError}
        </Notice>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <form onSubmit={submit} noValidate className="card grid gap-6 p-6">
          <Section title="Informasi produk">
            <Field label="Nama produk">
              <input
                className="field"
                maxLength={150}
                placeholder="Contoh: Kemeja PDH Instansi"
                value={f.name}
                onChange={(e) =>
                  setF((s) => ({
                    ...s,
                    name: e.target.value,
                    slug: slugTouched ? s.slug : slugify(e.target.value),
                  }))
                }
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Slug (URL)" hint={`Tampil di /produk/${f.slug || '…'}`}>
                <input
                  className="field font-mono"
                  value={f.slug}
                  onChange={(e) => {
                    setSlugTouched(true)
                    set('slug', slugify(e.target.value))
                  }}
                />
              </Field>
              <Field label="Kategori">
                <select className="field" value={f.category} onChange={(e) => set('category', e.target.value)}>
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Deskripsi">
              <textarea
                className="field min-h-[96px]"
                placeholder="Jahitan, model, kegunaan…"
                value={f.description}
                onChange={(e) => set('description', e.target.value)}
              />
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
            <p className="text-[12px] text-muted">
              Centang bahan yang tersedia, lalu isi harga per pcs untuk masing-masing bahan.
            </p>
            <div className="grid gap-2">
              {fabricOptions.map((fb) => {
                const on = f.compatible_fabrics.includes(fb.code)
                const fits = (fb.category_suitability || []).includes(f.category)
                return (
                  <div
                    key={fb.code}
                    className={`grid items-center gap-3 border border-ink px-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_11rem] ${on ? 'bg-white' : 'bg-surface'}`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        className="mt-1 size-4 accent-ink"
                        checked={on}
                        onChange={() => toggleFabric(fb.code)}
                      />
                      <span>
                        <b className="text-[13px]">{fb.name}</b>
                        {fits && (
                          <span className="ml-2 bg-ink px-1.5 py-0.5 font-mono text-[9px] uppercase text-surface">
                            cocok
                          </span>
                        )}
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
                        onChange={(e) =>
                          set('fabric_prices', { ...f.fabric_prices, [fb.code]: e.target.value })
                        }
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
                <select
                  className="field"
                  value={f.default_print_method}
                  onChange={(e) => set('default_print_method', e.target.value)}
                >
                  {Object.values(printMethods).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}{m.pricePerUnit ? ` (+${rupiah(m.pricePerUnit)})` : ''}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Minimal order (MOQ, pcs)">
                <input
                  type="number"
                  min="1"
                  className="field"
                  value={f.min_order}
                  onChange={(e) => set('min_order', e.target.value)}
                />
              </Field>
              <Field label="Lama pengerjaan min (hari)">
                <input
                  type="number"
                  min="1"
                  className="field"
                  value={f.estimated_days_min}
                  onChange={(e) => set('estimated_days_min', e.target.value)}
                />
              </Field>
              <Field label="Lama pengerjaan maks (hari)">
                <input
                  type="number"
                  min="1"
                  className="field"
                  value={f.estimated_days_max}
                  onChange={(e) => set('estimated_days_max', e.target.value)}
                />
              </Field>
            </div>
            <div className="grid gap-3">
              <label className="flex cursor-pointer items-center gap-3 text-[13px]">
                <input
                  type="checkbox"
                  className="size-4 accent-ink"
                  checked={f.supports_long_sleeve}
                  onChange={(e) => set('supports_long_sleeve', e.target.checked)}
                />
                Tersedia lengan panjang
              </label>
              {f.supports_long_sleeve && (
                <Field label="Tambahan lengan panjang (Rp / pcs)" className="max-w-xs">
                  <input
                    type="number"
                    min="0"
                    step="500"
                    className="field"
                    value={f.long_sleeve_surcharge}
                    onChange={(e) => set('long_sleeve_surcharge', e.target.value)}
                  />
                </Field>
              )}
              <label className="flex cursor-pointer items-center gap-3 text-[13px]">
                <input
                  type="checkbox"
                  className="size-4 accent-ink"
                  checked={f.supports_zipper}
                  onChange={(e) => set('supports_zipper', e.target.checked)}
                />
                Tersedia opsi resleting
              </label>
              <label className="flex cursor-pointer items-center gap-3 text-[13px]">
                <input
                  type="checkbox"
                  className="size-4 accent-ink"
                  checked={f.is_featured}
                  onChange={(e) => set('is_featured', e.target.checked)}
                />
                Jadikan produk unggulan
              </label>
            </div>
          </Section>

          <Section title="Foto produk">
            <div className="grid items-start gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
              <div className="relative aspect-[3/4] overflow-hidden border border-ink bg-rule">
                <img src={previewImg} alt="" className="h-full w-full object-cover" />
                <span className="absolute left-2 top-2 bg-surface/90 px-1.5 py-0.5 font-mono text-[9px] uppercase text-muted">
                  {f.image_url ? 'Foto utama' : 'Gambar kategori'}
                </span>
                {uploadingMain && (
                  <div className="absolute inset-0 grid place-items-center bg-ink/50 text-surface">
                    <Loader2 size={20} className="animate-spin" />
                  </div>
                )}
              </div>
              <div className="grid content-start gap-2.5">
                <DropZone
                  onFiles={setMain}
                  title={uploadingMain ? 'Mengunggah ke Cloudinary…' : 'Foto produk utama'}
                  hint="JPG/PNG/WebP. Otomatis diunggah ke Cloudinary."
                />
                {f.image_url && (
                  <Btn
                    type="button"
                    variant="outline"
                    size="sm"
                    className="justify-self-start"
                    onClick={() => set('image_url', '')}
                  >
                    Hapus foto utama
                  </Btn>
                )}
                <Field
                  label="Atau isi URL foto utama"
                  hint="Kosongkan untuk memakai gambar kategori"
                >
                  <input
                    type="text"
                    className="field font-mono text-[12px]"
                    placeholder="https://res.cloudinary.com/..."
                    value={f.image_url}
                    onChange={(e) => set('image_url', e.target.value)}
                  />
                </Field>
              </div>
            </div>

            <DropZone
              multiple
              onFiles={addGallery}
              title={uploadingGallery ? 'Mengunggah foto galeri…' : 'Foto lainnya / dipakai'}
              hint={f.gallery.length ? `${f.gallery.length} / 10 foto` : 'Maksimal 10 foto tambahan'}
            />
            {f.gallery.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2">
                {f.gallery.map((g, i) => (
                  <div key={`${g}-${i}`} className="relative aspect-square overflow-hidden border border-ink bg-rule">
                    <img src={g} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      aria-label={`Hapus foto ${i + 1}`}
                      onClick={() => set('gallery', f.gallery.filter((_, j) => j !== i))}
                      className="absolute right-1 top-1 grid size-6 cursor-pointer place-items-center bg-ink text-surface"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[11px] text-muted">
              Gambar diunggah ke Cloudinary dan URL-nya disimpan otomatis di tabel <code>public.product_images</code>.
            </p>
          </Section>

          <div className="flex flex-wrap justify-end gap-3 border-t border-ink pt-5">
            <Btn as={Link} to="/products" variant="outline">Batal</Btn>
            <Btn type="submit" disabled={saving || uploadingMain || uploadingGallery || status === 'offline'}>
              {saving && <Loader2 size={14} className="animate-spin" />}
              {saving ? 'Menyimpan…' : isEditMode ? 'Simpan perubahan' : 'Tambahkan produk'}
            </Btn>
          </div>
        </form>

        <aside className="grid gap-4 xl:sticky xl:top-6">
          <div className="card">
            <p className="mono-label border-b border-ink px-4 py-3">Pratinjau di katalog</p>
            <div className="relative aspect-[4/3] overflow-hidden bg-rule">
              <img src={previewImg} alt="" className="h-full w-full object-cover" />
              <span className="absolute left-2 top-2 bg-surface/90 px-1.5 py-0.5 font-mono text-[9px] uppercase text-muted">
                {label}
              </span>
              {f.is_featured && (
                <span className="absolute right-2 top-2 bg-ink px-1.5 py-0.5 font-mono text-[9px] uppercase text-surface">
                  Unggulan
                </span>
              )}
            </div>
            <div className="grid gap-1 border-t border-ink p-4">
              <h3 className="text-[14px] font-bold">{f.name.trim() || 'Nama produk'}</h3>
              <p className="font-mono text-[12px]">
                {prices.length
                  ? Math.min(...prices) === Math.max(...prices)
                    ? rupiah(prices[0])
                    : `${rupiah(Math.min(...prices))} – ${rupiah(Math.max(...prices))}`
                  : 'Harga belum diisi'}
              </p>
              <p className="text-[11px] text-muted">
                MOQ {f.min_order} pcs · {f.estimated_days_min}–{f.estimated_days_max} hari kerja
              </p>
            </div>
          </div>
          <Notice>
            Slug harus unik. Setelah disimpan, produk langsung tersedia di API dan halaman katalog website.
          </Notice>
        </aside>
      </div>
    </>
  )
}

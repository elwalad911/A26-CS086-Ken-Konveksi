import { useCallback, useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { Btn, DropZone, Empty, Eyebrow, Field, Heading, IconBtn, Notice, PageHeader, SafeImage, Spinner, useToast } from '../components/ui'
import {
  createPortfolioItem,
  deletePortfolioItem,
  fetchAdminPortfolio,
  updatePortfolioItem,
  uploadPortfolioImage,
} from '../lib/api'
import { slugify } from '../lib/format'

const CATEGORY_OPTIONS = ['Celana', 'Jaket', 'Kemeja']
const CUSTOM_CATEGORY = '__custom__'

const EMPTY = {
  title: '',
  slug: '',
  category: 'Celana',
  customCategory: '',
  client_name: '',
  description: '',
  quantity_pcs: '',
  material_name: '',
  image_url: '',
  is_published: true,
  sort_order: 0,
}

function formFromItem(item) {
  const isPreset = CATEGORY_OPTIONS.includes(item.category)
  return {
    ...EMPTY,
    title: item.title ?? '',
    slug: item.slug ?? '',
    category: isPreset ? item.category : CUSTOM_CATEGORY,
    customCategory: isPreset ? '' : item.category ?? '',
    client_name: item.client_name ?? '',
    description: item.description ?? '',
    quantity_pcs: item.quantity_pcs ?? '',
    material_name: item.material_name ?? '',
    image_url: item.image_url ?? '',
    is_published: item.is_published !== false,
    sort_order: item.sort_order ?? 0,
  }
}

export default function PortfolioPage() {
  const toast = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [formError, setFormError] = useState('')
  const [f, setF] = useState(EMPTY)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const formRef = useRef()

  const set = (key, value) => setF((state) => ({ ...state, [key]: value }))
  const reset = () => {
    setF(EMPTY)
    setEditing(null)
    setFormError('')
  }

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const rows = await fetchAdminPortfolio()
      setItems(rows)
    } catch (error) {
      setItems([])
      setLoadError(error?.message || 'Gagal memuat portofolio dari server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const edit = (item) => {
    setEditing(item)
    setF(formFromItem(item))
    setFormError('')
    setActionError('')
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const title = f.title.trim()
    const category = f.category === CUSTOM_CATEGORY ? f.customCategory.trim() : f.category
    if (!title) return setFormError('Judul project wajib diisi.')
    if (!category) return setFormError('Kategori wajib dipilih atau diisi.')

    const quantity = f.quantity_pcs === '' ? null : Number(f.quantity_pcs)
    if (quantity !== null && (!Number.isInteger(quantity) || quantity < 1)) {
      return setFormError('Jumlah pcs harus bilangan bulat minimal 1 atau dikosongkan.')
    }
    const sortOrder = Number(f.sort_order)
    if (!Number.isInteger(sortOrder)) {
      return setFormError('Urutan harus berupa bilangan bulat.')
    }

    const payload = {
      title,
      slug: f.slug.trim() || slugify(title) || 'portofolio',
      category,
      client_name: f.client_name.trim(),
      description: f.description.trim(),
      quantity_pcs: quantity,
      material_name: f.material_name.trim(),
      image_url: f.image_url.trim(),
      is_published: Boolean(f.is_published),
      sort_order: sortOrder,
    }

    setSaving(true)
    try {
      if (editing) {
        await updatePortfolioItem(editing.id, payload)
        toast('Project portofolio diperbarui')
      } else {
        await createPortfolioItem(payload)
        toast('Project portofolio ditambahkan')
      }
      reset()
      await load()
    } catch (error) {
      const message = error?.message || 'Gagal menyimpan project portofolio.'
      setFormError(message)
      toast(message)
    } finally {
      setSaving(false)
    }
  }

  const togglePublished = async (item) => {
    setBusyId(item.id)
    setActionError('')
    try {
      const updated = await updatePortfolioItem(item.id, {
        is_published: !item.is_published,
      })
      setItems((rows) => rows.map((row) => (row.id === item.id ? updated : row)))
      if (editing?.id === item.id) {
        setF((state) => ({ ...state, is_published: updated.is_published }))
      }
      toast(updated.is_published ? 'Project ditayangkan' : 'Project disimpan sebagai draft')
    } catch (error) {
      const message = error?.message || 'Gagal mengubah status tayang.'
      setActionError(message)
      toast(message)
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (item) => {
    if (!confirm(`Hapus "${item.title}"?`)) return
    setBusyId(item.id)
    setActionError('')
    try {
      await deletePortfolioItem(item.id)
      if (editing?.id === item.id) reset()
      setItems((rows) => rows.filter((row) => row.id !== item.id))
      toast('Project portofolio dihapus')
    } catch (error) {
      const message = error?.message || 'Gagal menghapus project portofolio.'
      setActionError(message)
      toast(message)
    } finally {
      setBusyId(null)
    }
  }

  const uploadPhoto = async (files) => {
    const file = files?.[0]
    if (!file) return
    setUploading(true)
    setFormError('')
    try {
      const result = await uploadPortfolioImage(file)
      if (!result?.image_url) throw new Error('Server tidak mengembalikan URL foto.')
      set('image_url', result.image_url)
      toast('Foto portofolio berhasil diunggah')
    } catch (error) {
      const message = error?.message || 'Upload foto gagal. Periksa konfigurasi Supabase Storage.'
      setFormError(`Upload foto gagal: ${message}`)
      toast(message)
    } finally {
      setUploading(false)
    }
  }

  const publishedCount = items.filter((item) => item.is_published).length

  return (
    <>
      <PageHeader
        title="Portofolio"
        desc="Kelola foto hasil produksi Ken Konveksi. Data dan foto tersimpan di database & Supabase Storage melalui API backend."
      >
        <Btn variant="outline" onClick={load} disabled={loading}>
          <RefreshCw size={14} /> Muat ulang
        </Btn>
      </PageHeader>

      {loadError && (
        <Notice tone="bad" className="mb-5">
          <b className="text-ink">Gagal memuat data:</b> {loadError}
        </Notice>
      )}
      {actionError && (
        <Notice tone="bad" className="mb-5">
          <b className="text-ink">Aksi gagal:</b> {actionError}
        </Notice>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section>
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <Heading size="text-2xl">Semua project</Heading>
            <span className="font-mono text-[11px] text-muted">
              {items.length} project · {publishedCount} tayang
            </span>
          </div>

          {loading ? (
            <div className="card flex items-center justify-center gap-3 px-5 py-14 text-[13px] text-muted">
              <Spinner size={20} /> Memuat portofolio dari server...
            </div>
          ) : items.length ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {items.map((item) => (
                <article key={item.id} className="flex flex-col border border-ink bg-surface">
                  <div className="relative aspect-[3/4] overflow-hidden bg-rule">
                    <SafeImage
                      src={item.image_url}
                      alt={item.title}
                      fallbackLabel="Foto belum diunggah"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-2 top-2 bg-surface/95 px-1.5 py-0.5 font-mono text-[11px] uppercase text-ink">
                      {item.category}
                    </span>
                    {!item.is_published && (
                      <span className="absolute right-2 top-2 bg-ink px-1.5 py-0.5 font-mono text-[11px] uppercase text-surface">
                        Draft
                      </span>
                    )}
                  </div>
                  <div className="grid flex-1 content-start gap-1 border-t border-ink p-3">
                    <h3 className="text-[13px] font-bold leading-snug">{item.title}</h3>
                    <p className="text-[11px] text-muted">
                      {[item.client_name, item.quantity_pcs ? `${item.quantity_pcs} pcs` : '', item.material_name]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </p>
                  </div>
                  <div className="flex gap-2 border-t border-ink p-3">
                    <Btn
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => edit(item)}
                      disabled={busyId === item.id || saving}
                    >
                      <Pencil size={12} /> Edit
                    </Btn>
                    <IconBtn
                      onClick={() => togglePublished(item)}
                      disabled={busyId === item.id}
                      aria-label={item.is_published ? 'Ubah menjadi draft' : 'Tayangkan'}
                      title={item.is_published ? 'Ubah menjadi draft' : 'Tayangkan'}
                    >
                      {item.is_published ? <Eye size={15} /> : <EyeOff size={15} />}
                    </IconBtn>
                    <IconBtn
                      className="hover:bg-bad! hover:text-white!"
                      aria-label="Hapus"
                      title="Hapus"
                      disabled={busyId === item.id}
                      onClick={() => remove(item)}
                    >
                      <Trash2 size={15} />
                    </IconBtn>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="card">
              <Empty
                title={loadError ? 'Portofolio belum bisa dimuat' : 'Belum ada project'}
                text={
                  loadError
                    ? 'Periksa koneksi backend lalu klik Muat ulang.'
                    : 'Tambahkan foto hasil produksi pertama lewat form di samping.'
                }
              />
            </div>
          )}
        </section>

        <form ref={formRef} onSubmit={submit} className="card grid gap-4 p-6 xl:sticky xl:top-6">
          <div className="border-b border-ink pb-4">
            <Eyebrow>{editing ? 'Edit project' : 'Project baru'}</Eyebrow>
            <Heading size="text-2xl" className="mt-1">
              {editing ? 'Ubah project portofolio' : 'Tambah hasil produksi'}
            </Heading>
          </div>

          {formError && (
            <Notice tone="bad" role="alert">
              {formError}
            </Notice>
          )}

          <Field label="Judul project">
            <input
              className="field"
              maxLength={200}
              placeholder="Contoh: Kemeja PDH Komunitas"
              value={f.title}
              onChange={(e) => set('title', e.target.value)}
              required
            />
          </Field>

          <Field label="Slug (URL)" hint="Kosongkan untuk dibuat otomatis dari judul.">
            <input
              className="field font-mono"
              maxLength={180}
              placeholder="kemeja-pdh-komunitas"
              value={f.slug}
              onChange={(e) => set('slug', e.target.value)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kategori">
              <select
                className="field"
                value={f.category}
                onChange={(e) => set('category', e.target.value)}
              >
                {CATEGORY_OPTIONS.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
                <option value={CUSTOM_CATEGORY}>Kategori lain (custom)</option>
              </select>
            </Field>
            <Field label="Jumlah (pcs)">
              <input
                type="number"
                min="1"
                step="1"
                className="field"
                value={f.quantity_pcs}
                onChange={(e) => set('quantity_pcs', e.target.value)}
                placeholder="Opsional"
              />
            </Field>
          </div>

          {f.category === CUSTOM_CATEGORY && (
            <Field label="Nama kategori custom">
              <input
                className="field"
                maxLength={100}
                placeholder="Contoh: Seragam Sekolah"
                value={f.customCategory}
                onChange={(e) => set('customCategory', e.target.value)}
              />
            </Field>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Klien">
              <input
                className="field"
                maxLength={150}
                value={f.client_name}
                onChange={(e) => set('client_name', e.target.value)}
                placeholder="Opsional, dengan izin klien"
              />
            </Field>
            <Field label="Bahan">
              <input
                className="field"
                maxLength={150}
                value={f.material_name}
                onChange={(e) => set('material_name', e.target.value)}
                placeholder="Contoh: American drill"
              />
            </Field>
          </div>

          <Field label="Deskripsi">
            <textarea
              className="field min-h-[90px]"
              maxLength={3000}
              placeholder="Bahan, teknik bordir/sablon, untuk acara apa..."
              value={f.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </Field>

          <Field label="Urutan tampil (sort_order)" hint="Angka lebih kecil tampil lebih dulu.">
            <input
              type="number"
              step="1"
              className="field"
              value={f.sort_order}
              onChange={(e) => set('sort_order', e.target.value)}
            />
          </Field>

          <Field label="Foto project" hint="JPEG, PNG, atau WebP, maksimal 5 MB.">
            <div className="grid gap-3">
              <DropZone
                onFiles={uploadPhoto}
                title={uploading ? 'Mengunggah foto...' : f.image_url ? 'Ganti foto project' : 'Pilih foto project'}
                hint={uploading ? 'Mohon tunggu, foto sedang dikirim ke Supabase Storage.' : 'Foto diunggah langsung ke Supabase Storage'}
              />
              {uploading && (
                <p className="flex items-center gap-2 text-[12px] text-muted">
                  <Spinner size={14} /> Mengunggah foto...
                </p>
              )}
              {f.image_url && (
                <div className="grid gap-2">
                  <SafeImage
                    src={f.image_url}
                    alt={f.title || 'Preview foto portofolio'}
                    fallbackLabel="Preview gagal dimuat"
                    className="aspect-[4/3] w-full border border-ink object-cover"
                  />
                  <Btn
                    type="button"
                    variant="outline"
                    size="sm"
                    className="justify-self-start"
                    onClick={() => set('image_url', '')}
                    disabled={uploading}
                  >
                    Hapus foto
                  </Btn>
                </div>
              )}
            </div>
          </Field>

          <Field label="Status">
            <select
              className="field"
              value={f.is_published ? '1' : '0'}
              onChange={(e) => set('is_published', e.target.value === '1')}
            >
              <option value="1">Tayang di website</option>
              <option value="0">Draft (belum tampil)</option>
            </select>
          </Field>

          <div className="flex flex-wrap gap-2.5 border-t border-ink pt-4">
            <Btn type="submit" disabled={saving || uploading}>
              {saving ? 'Menyimpan...' : editing ? 'Simpan perubahan' : 'Simpan project'}
            </Btn>
            <Btn type="button" variant="outline" onClick={reset} disabled={saving || uploading}>
              Reset
            </Btn>
          </div>
        </form>
      </div>
    </>
  )
}

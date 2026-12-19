import { useRef, useState } from 'react'
import { Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { Btn, DropZone, Empty, Eyebrow, Field, Heading, IconBtn, Notice, PageHeader, SafeImage, useToast } from '../components/ui'
import { useCollection, store } from '../lib/store'
import { CATEGORY_LABELS, resolveCategoryImage } from '../data/fallbackCatalog'
import { fileToDataURL, fmtDate, uid } from '../lib/format'

const EMPTY = { title: '', category: 'kaos', client: '', qty: '', description: '', image: '', visible: true }
const imgFor = (w) => w.image || resolveCategoryImage(CATEGORY_LABELS[w.category] ?? w.category)

export default function OurWorkPage() {
  const works = useCollection('works')
  const toast = useToast()
  const [f, setF] = useState(EMPTY)
  const [editing, setEditing] = useState(null)
  const formRef = useRef()
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const reset = () => { setF(EMPTY); setEditing(null) }

  const submit = (e) => {
    e.preventDefault()
    if (!f.title.trim()) return toast('Judul project belum diisi')
    try {
      store.save('works', {
        ...(editing || {}),
        ...f,
        title: f.title.trim(),
        description: f.description.trim(),
        id: editing?.id || uid('work'),
        createdAt: editing?.createdAt || new Date().toISOString(),
      })
      toast(editing ? 'Project diperbarui' : 'Project ditambahkan')
      reset()
    } catch (er) {
      toast(er.message)
    }
  }

  const edit = (w) => {
    setEditing(w)
    setF({ ...EMPTY, ...w })
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <PageHeader title="Our Work" desc="Foto hasil produksi untuk bagian portofolio website. Tersimpan di admin sampai backend menyediakan endpoint portofolio." />

      <Notice className="mb-5">
        <b className="text-ink">Penyimpanan lokal:</b> project dan foto Our Work tersimpan di localStorage browser admin ini (foto sebagai data URL) sampai backend menyediakan endpoint portofolio.
      </Notice>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section>
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <Heading size="text-2xl">Semua project</Heading>
            <span className="font-mono text-[11px] text-muted">{works.length} project · {works.filter((w) => w.visible).length} tampil</span>
          </div>
          {works.length ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {works.map((w) => (
                <article key={w.id} className="flex flex-col border border-ink bg-surface">
                  <div className="relative aspect-[3/4] overflow-hidden bg-rule">
                    <SafeImage src={imgFor(w)} alt={w.title} className="h-full w-full object-cover" />
                    <span className="absolute left-2 top-2 bg-surface/90 px-1.5 py-0.5 font-mono text-[11px] uppercase text-muted">{CATEGORY_LABELS[w.category]}</span>
                    {!w.visible && <span className="absolute right-2 top-2 bg-ink px-1.5 py-0.5 font-mono text-[11px] uppercase text-surface">Draft</span>}
                  </div>
                  <div className="grid flex-1 content-start gap-1 border-t border-ink p-3">
                    <h3 className="text-[13px] font-bold leading-snug">{w.title}</h3>
                    <p className="text-[11px] text-muted">{[w.client, w.qty && `${w.qty} pcs`].filter(Boolean).join(' · ') || fmtDate(w.createdAt)}</p>
                  </div>
                  <div className="flex gap-2 border-t border-ink p-3">
                    <Btn variant="outline" size="sm" className="flex-1" onClick={() => edit(w)}><Pencil size={12} /> Edit</Btn>
                    <IconBtn onClick={() => store.save('works', { ...w, visible: !w.visible })} aria-label={w.visible ? 'Sembunyikan' : 'Tampilkan'} title={w.visible ? 'Sembunyikan' : 'Tampilkan'}>
                      {w.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                    </IconBtn>
                    <IconBtn
                      className="hover:bg-bad! hover:text-white!"
                      aria-label="Hapus"
                      title="Hapus"
                      onClick={() => {
                        if (confirm(`Hapus "${w.title}"?`)) {
                          store.remove('works', w.id)
                          if (editing?.id === w.id) reset()
                          toast('Project dihapus')
                        }
                      }}
                    >
                      <Trash2 size={15} />
                    </IconBtn>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="card"><Empty title="Belum ada project" text="Tambahkan foto hasil produksi pertama lewat form di samping." /></div>
          )}
        </section>

        <form ref={formRef} onSubmit={submit} className="card grid gap-4 p-6 xl:sticky xl:top-6">
          <div className="border-b border-ink pb-4">
            <Eyebrow>{editing ? 'Edit project' : 'Project baru'}</Eyebrow>
            <Heading size="text-2xl" className="mt-1">Tambah hasil produksi</Heading>
          </div>
          <Field label="Judul project"><input className="field" maxLength={80} placeholder="Contoh: Seragam PDH Kantor Desa" value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kategori">
              <select className="field" value={f.category} onChange={(e) => set('category', e.target.value)}>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field label="Jumlah (pcs)"><input type="number" min="0" className="field" value={f.qty} onChange={(e) => set('qty', e.target.value)} placeholder="Opsional" /></Field>
          </div>
          <Field label="Klien"><input className="field" value={f.client} onChange={(e) => set('client', e.target.value)} placeholder="Opsional, dengan izin klien" /></Field>
          <Field label="Deskripsi"><textarea className="field min-h-[90px]" placeholder="Bahan, teknik sablon/bordir, untuk acara apa…" value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
          <DropZone
            onFiles={async (files) => { try { set('image', await fileToDataURL(files[0], 1000)) } catch { toast('File harus berupa gambar') } }}
            title={f.image ? 'Ganti foto project' : 'Pilih foto project'}
            hint="Otomatis dikecilkan"
          />
          {f.image && <img src={f.image} alt="" className="aspect-[4/3] w-full border border-ink object-cover" />}
          <Field label="Status">
            <select className="field" value={f.visible ? '1' : '0'} onChange={(e) => set('visible', e.target.value === '1')}>
              <option value="1">Tampilkan di website</option>
              <option value="0">Sembunyikan (draft)</option>
            </select>
          </Field>
          <div className="flex flex-wrap gap-2.5 border-t border-ink pt-4">
            <Btn type="submit">{editing ? 'Simpan perubahan' : 'Simpan project'}</Btn>
            <Btn type="button" variant="outline" onClick={reset}>Reset</Btn>
          </div>
        </form>
      </div>
    </>
  )
}

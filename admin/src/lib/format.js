export const rupiah = (n) =>
  n == null || n === '' || Number.isNaN(Number(n)) ? '—' : 'Rp ' + Number(n).toLocaleString('id-ID')

export const fmtDate = (iso) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '-'
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export const fmtDateTime = (iso) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '-'
    : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export const uid = (prefix) =>
  prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

// Slug mengikuti gaya backend: huruf kecil, dipisah tanda hubung (mis. "kemeja-pdl").
export const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

// Link WhatsApp ke nomor pelanggan (08xx → 628xx).
export const waLink = (phone, text) => {
  let p = String(phone || '').replace(/\D/g, '')
  if (p.startsWith('0')) p = '62' + p.slice(1)
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`
}

// Kompres gambar ke dataURL agar muat di localStorage.
export function fileToDataURL(file, max = 900, quality = 0.8) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('Bukan file gambar'))
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * s)
        canvas.height = Math.round(img.height * s)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.onerror = reject
      img.src = reader.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export function downloadText(filename, text, type = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

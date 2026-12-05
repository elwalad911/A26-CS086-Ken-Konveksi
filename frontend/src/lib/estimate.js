import { DISCOUNTS, LEAD_TIMES, OWNER } from '../data'

export const rupiah = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID')
export const juta = (n) => 'Rp ' + (n / 1e6).toFixed(2).replace('.', ',') + ' jt'

export function priceLabel(p) {
  if (!p.price) return 'Hubungi konveksi /pcs'
  const [lo, hi] = p.price
  return `Rp ${lo / 1000}${hi !== lo ? `–${hi / 1000}` : ''} rb /pcs`
}

const round500 = (n) => Math.round(n / 500) * 500

export function estimate(product, print, qty) {
  const total = Object.values(qty).reduce((a, b) => a + b, 0)
  const lead = LEAD_TIMES.find((l) => total <= l.max).text
  if (!product.price) return { total, lead, contact: true }

  const tier = DISCOUNTS.find((d) => total >= d.min && total <= d.max)
  const pct = tier ? tier.pct : 0
  const [lo, hi] = product.price
  const perMin = round500((lo + print.extra) * (1 - pct / 100))
  const perMax = round500((hi + print.extra) * (1 - pct / 100))
  return { total, lead, pct, tier, perMin, perMax, totalMin: perMin * total, totalMax: perMax * total }
}

export function waLink(text) {
  return `https://wa.me/${OWNER.whatsapp}?text=${encodeURIComponent(text)}`
}

export const jutaRange = (lo, hi) =>
  'Rp ' + (lo / 1e6).toFixed(2).replace('.', ',') + ' – ' + (hi / 1e6).toFixed(2).replace('.', ',') + ' jt'

// "A – B", atau cukup "A" kalau keduanya sama (produk dengan harga tetap).
export const span = (a, b, fmt = rupiah) => (a === b ? fmt(a) : `${fmt(a)} – ${fmt(b)}`)

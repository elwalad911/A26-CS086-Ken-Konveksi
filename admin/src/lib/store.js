/* =========================================================
   Penyimpanan data khusus admin (localStorage):
   - orders  : pesanan yang dicatat admin (backend belum punya endpoint pesanan)
   - drafts  : usulan produk baru sebelum dimasukkan ke backend/src/data/catalog.js
   Portofolio TIDAK disimpan di sini — selalu lewat API /admin/portfolio.
   Katalog & bahan TIDAK disimpan di sini — selalu dari API backend.
   Bila nanti backend menyediakan endpoint, cukup ubah read/write di file ini.
   ========================================================= */
import { useSyncExternalStore } from 'react'
import { CONFIG } from './config'

const COLLECTIONS = ['orders', 'drafts']
const key = (n) => CONFIG.storagePrefix + n
const listeners = new Set()
const cache = {}

function read(n) {
  if (cache[n]) return cache[n]
  try {
    cache[n] = JSON.parse(localStorage.getItem(key(n)) || '[]')
  } catch {
    cache[n] = []
  }
  return cache[n]
}

function write(n, value) {
  try {
    localStorage.setItem(key(n), JSON.stringify(value))
  } catch {
    throw new Error('Penyimpanan browser penuh. Kurangi ukuran atau jumlah foto.')
  }
  cache[n] = value
  listeners.forEach((l) => l())
}

export const store = {
  list: (n) => read(n),
  get: (n, id) => read(n).find((x) => x.id === id) || null,
  save(n, item) {
    const all = [...read(n)]
    const i = all.findIndex((x) => x.id === item.id)
    if (i >= 0) all[i] = item
    else all.unshift(item)
    write(n, all)
  },
  remove: (n, id) => write(n, read(n).filter((x) => x.id !== id)),
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    const n = COLLECTIONS.find((c) => key(c) === e.key)
    if (n) {
      delete cache[n]
      listeners.forEach((l) => l())
    }
  })
}

const subscribe = (l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** const orders = useCollection('orders') */
export function useCollection(n) {
  return useSyncExternalStore(subscribe, () => read(n), () => [])
}

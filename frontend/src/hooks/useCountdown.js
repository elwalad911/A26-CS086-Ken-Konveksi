import { useEffect, useState } from 'react'

export function useCountdown(target) {
  const calc = () => Math.max(0, new Date(target) - Date.now())
  const [ms, setMs] = useState(calc)

  useEffect(() => {
    const t = setInterval(() => setMs(calc()), 1000)
    return () => clearInterval(t)
  }, [target])

  const s = Math.floor(ms / 1000)
  return {
    Hari: Math.floor(s / 86400),
    Jam: Math.floor((s % 86400) / 3600),
    Menit: Math.floor((s % 3600) / 60),
    Detik: s % 60,
  }
}

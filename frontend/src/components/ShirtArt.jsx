// Ilustrasi flat produk (SVG inline) — satu komponen untuk semua jenis produk.
const SHORT = 'M38 24 52 18Q60 30 68 18L82 24 100 44 88 54 82 48V100H38V48L32 54 20 44Z'
const LONG = 'M40 22 52 16Q60 28 68 16L80 22 100 50 94 96 82 94 82 54V100H38V54L38 94 26 96 20 50Z'
const SHADE = 'rgba(0,0,0,.2)'

export default function ShirtArt({ kind = 'tee', color = '#C8441A', className = '', children }) {
  const long = ['shirt', 'jacket', 'hoodie'].includes(kind)
  return (
    <svg viewBox="0 0 120 116" className={className} aria-hidden="true">
      {kind === 'bag' ? (
        <>
          <path d="M46 44V34a14 14 0 0 1 28 0v10" fill="none" stroke="#9A9A9A" strokeWidth="4" strokeLinecap="round" />
          <rect x="30" y="44" width="60" height="58" rx="3" fill={color} />
        </>
      ) : kind === 'cap' ? (
        <>
          <path d="M30 80Q30 40 62 40T94 80Z" fill={color} />
          <path d="M26 82H104Q100 92 70 90L28 86Z" fill="#B8B8B8" />
          <circle cx="62" cy="40" r="3" fill={SHADE} />
        </>
      ) : (
        <>
          <path d={long ? LONG : SHORT} fill={color} />
          {kind === 'tee' && <path d="M50 19Q60 34 70 19 60 25 50 19Z" fill={SHADE} />}
          {kind === 'polo' && <path d="M50 19 60 36 70 19 64 16 60 23 56 16Z M60 36V56" fill={SHADE} stroke={SHADE} />}
          {kind === 'jersey' && (
            <>
              <path d="M50 19 60 34 70 19Z" fill={SHADE} />
              <rect x="38" y="64" width="44" height="10" fill="#fff" opacity=".35" />
            </>
          )}
          {kind === 'shirt' && (
            <>
              <path d="M50 17 60 36 70 17 64 15 60 22 56 15Z" fill={SHADE} />
              {[44, 58, 72, 86].map((y) => <circle key={y} cx="60" cy={y} r="1.6" fill="rgba(0,0,0,.35)" />)}
            </>
          )}
          {kind === 'jacket' && (
            <>
              <rect x="38" y="90" width="44" height="10" fill={SHADE} />
              <path d="M60 24V90" stroke={SHADE} strokeWidth="1.5" />
            </>
          )}
          {kind === 'hoodie' && (
            <>
              <path d="M44 20Q60 0 76 20 60 36 44 20Z" fill={SHADE} />
              <rect x="48" y="68" width="24" height="16" rx="4" fill={SHADE} />
            </>
          )}
        </>
      )}
      {children}
    </svg>
  )
}

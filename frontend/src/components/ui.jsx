import { useState } from 'react'
import { ImageOff, Shirt } from 'lucide-react'

export const Container = ({ className = '', ...p }) => (
  <div className={`mx-auto w-full max-w-page px-6 lg:px-12 ${className}`} {...p} />
)

export const Eyebrow = ({ children, className = '' }) => (
  <p className={`mono-label ${className}`}>{children}</p>
)

export const Heading = ({ as: Tag = 'h2', size = 'text-4xl sm:text-5xl', className = '', children }) => (
  <Tag className={`font-serif leading-[1.05] tracking-tight ${size} ${className}`}>{children}</Tag>
)

const VARIANTS = {
  dark: 'bg-ink text-surface hover:bg-black',
  light: 'bg-surface text-ink hover:bg-white',
  outline: 'border border-ink text-ink hover:bg-ink hover:text-surface',
  ghost: 'border border-white/70 text-white hover:bg-white hover:text-ink',
}

// Tombol bergaya label mono (huruf kapital), dipakai di hero & CTA.
export const Btn = ({ variant = 'dark', as: Tag = 'button', className = '', children, ...p }) => (
  <Tag
    className={`inline-flex cursor-pointer items-center justify-center gap-2 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] transition ${VARIANTS[variant]} ${className}`}
    {...p}
  >
    {children}
  </Tag>
)

export const SafeImage = ({
  src,
  alt = '',
  className = '',
  fallbackLabel = 'Foto sampel menyusul',
  fallbackClassName = 'bg-paper text-ink',
  loading,
  decoding,
  ...rest
}) => {
  const [failedSrc, setFailedSrc] = useState(null)
  const isBroken = !src || failedSrc === src

  if (isBroken) {
    return (
      <div
        role="img"
        aria-label={alt ? `${alt} — ${fallbackLabel}` : fallbackLabel}
        className={`flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center ${fallbackClassName} ${className}`}
      >
        <ImageOff size={26} strokeWidth={1.35} aria-hidden="true" />
        <span className="text-[11px] font-semibold uppercase tracking-wide">{fallbackLabel}</span>
      </div>
    )
  }

  return (
    <img
      {...rest}
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      onError={() => setFailedSrc(src)}
      className={className}
    />
  )
}

export const Logo = ({ size = 54, className = '' }) => (
  <img src="/logo.svg" alt="KEN" width={size} height={size} className={className} style={{ width: size, height: size }} />
)

// Ilustrasi garis pakaian tipis sebagai dekorasi latar, seperti di desain.
export const Doodle = ({ className = '', size = 64, dark = false }) => (
  <Shirt aria-hidden="true" strokeWidth={0.8} size={size} className={`pointer-events-none absolute ${dark ? 'text-white opacity-15' : 'opacity-40'} ${className}`} />
)

export const openKen = (detail) => window.dispatchEvent(new CustomEvent('ken:open', { detail }))
export const scrollToId = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

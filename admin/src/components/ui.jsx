import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { ImageOff, ImagePlus, Loader2, Shirt, Upload, X } from 'lucide-react'
import { statusLabel } from '../lib/config'

/* ---------- Primitif (mengikuti frontend/src/components/ui.jsx) ---------- */
export const Eyebrow = ({ children, className = '' }) => (
  <p className={`mono-label ${className}`}>{children}</p>
)

export const Heading = ({ as: Tag = 'h2', size = 'text-3xl', className = '', children }) => (
  <Tag className={`font-serif leading-[1.05] tracking-tight ${size} ${className}`}>{children}</Tag>
)

const VARIANTS = {
  dark: 'bg-ink text-surface hover:bg-black',
  light: 'bg-surface text-ink hover:bg-white',
  outline: 'border border-ink text-ink hover:bg-ink hover:text-surface',
  ghost: 'border border-white/50 text-white hover:bg-white hover:text-ink',
  danger: 'border border-bad text-bad hover:bg-bad hover:text-white',
}

// Tombol bergaya label mono (huruf kapital), sama seperti di website.
export const Btn = ({ variant = 'dark', as: Tag = 'button', size = 'md', className = '', children, ...p }) => (
  <Tag
    className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-semibold uppercase tracking-[0.08em] transition disabled:cursor-not-allowed disabled:opacity-50 ${
      size === 'sm' ? 'px-3 py-2 text-[10px]' : 'px-5 py-3 text-[11px]'
    } ${VARIANTS[variant]} ${className}`}
    {...p}
  >
    {children}
  </Tag>
)

export const IconBtn = ({ className = '', children, ...p }) => (
  <button
    className={`grid size-9 cursor-pointer place-items-center border border-ink bg-surface transition hover:bg-ink hover:text-surface ${className}`}
    {...p}
  >
    {children}
  </button>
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

export const Logo = ({ size = 44, className = '' }) => (
  <img
    src={import.meta.env.BASE_URL + 'logo.svg'}
    alt="KEN"
    width={size}
    height={size}
    className={className}
    style={{ width: size, height: size }}
  />
)

// Ilustrasi garis pakaian tipis sebagai dekorasi, seperti di website.
export const Doodle = ({ className = '', size = 64, dark = false }) => (
  <Shirt
    aria-hidden="true"
    strokeWidth={0.8}
    size={size}
    className={`pointer-events-none absolute ${dark ? 'text-white opacity-15' : 'opacity-40'} ${className}`}
  />
)

export function PageHeader({ eyebrow = 'Admin Panel', title, desc, children }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-5 border-b border-ink pb-6 lg:flex-row lg:items-end">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <Heading as="h1" size="text-[clamp(40px,4.4vw,60px)]" className="mt-2">{title}</Heading>
        {desc && <p className="mt-3 max-w-[62ch] text-[14px] text-muted">{desc}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2.5">{children}</div>}
    </div>
  )
}

export const Notice = ({ tone = 'default', className = '', children }) => (
  <div
    className={`border px-4 py-3 text-[12px] ${
      tone === 'bad'
        ? 'border-bad bg-[#f6e6e3] text-bad'
        : tone === 'warn'
          ? 'border-warn bg-[#f7eedd] text-warn'
          : 'border-ink bg-paper text-muted'
    } ${className}`}
  >
    {children}
  </div>
)

/* ---------- Status pesanan ---------- */
const STATUS_STYLE = {
  menunggu: 'border-warn text-warn',
  diproses: 'border-info text-info',
  dikirim: 'border-ship text-ship',
  selesai: 'border-ok text-ok',
  dibatalkan: 'border-bad text-bad',
}
export const statusClass = (k) => STATUS_STYLE[k] || 'border-ink'

export const StatusPill = ({ status }) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap border bg-surface px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] ${statusClass(status)}`}>
    <span className="size-1.5 bg-current" />
    {statusLabel(status)}
  </span>
)

/* ---------- Kosong / memuat ---------- */
export function Empty({ title, text, children }) {
  return (
    <div className="relative grid justify-items-center gap-2 overflow-hidden px-5 py-14 text-center">
      <Shirt aria-hidden="true" strokeWidth={0.8} size={56} className="text-subtle" />
      <Heading size="text-2xl" className="mt-1">{title}</Heading>
      {text && <p className="max-w-[46ch] text-[13px] text-muted">{text}</p>}
      {children}
    </div>
  )
}

export const Spinner = ({ size = 22, className = '' }) => (
  <Loader2 size={size} className={`animate-spin ${className}`} aria-label="Memuat" />
)

/* ---------- Form ---------- */
export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`grid gap-2 ${className}`}>
      <span className="mono-label">{label}</span>
      {children}
      {hint && <small className="text-[12px] text-muted">{hint}</small>}
    </label>
  )
}

export function DropZone({ onFiles, multiple = false, title, hint }) {
  const [over, setOver] = useState(false)
  const Icon = multiple ? ImagePlus : Upload
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files)
      }}
      className={`grid cursor-pointer justify-items-center gap-1.5 border border-dashed border-ink p-6 text-center transition ${over ? 'bg-rule' : 'bg-paper hover:bg-rule/60'}`}
    >
      <Icon size={22} strokeWidth={1.5} />
      <b className="text-[13px]">{title}</b>
      {hint && <span className="text-[12px] text-muted">{hint}</span>}
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          if (e.target.files.length) onFiles(e.target.files)
          e.target.value = ''
        }}
      />
    </label>
  )
}

/* ---------- Toast ---------- */
const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState('')
  const timer = useRef()
  const toast = useCallback((m) => {
    setMsg(m)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMsg(''), 2600)
  }, [])
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        role="status"
        className={`pointer-events-none fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 border border-ink bg-night px-5 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-surface transition ${msg ? 'opacity-100' : 'translate-y-4 opacity-0'}`}
      >
        {msg}
      </div>
    </ToastContext.Provider>
  )
}
export const useToast = () => useContext(ToastContext)

/* ---------- Drawer ---------- */
export function Drawer({ open, onClose, eyebrow, title, children }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-night/50" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="absolute inset-y-0 right-0 grid w-full max-w-[480px] content-start gap-5 overflow-y-auto border-l border-ink bg-surface p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink pb-4">
          <div>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            <Heading size="text-3xl" className="mt-1">{title}</Heading>
          </div>
          <IconBtn onClick={onClose} aria-label="Tutup"><X size={16} /></IconBtn>
        </div>
        {children}
      </div>
    </div>
  )
}

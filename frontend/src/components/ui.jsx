export const Container = ({ className = '', ...p }) => (
  <div className={`mx-auto w-full max-w-page px-6 ${className}`} {...p} />
)

export const Eyebrow = ({ children, center = false, className = '' }) => (
  <div className={`flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand ${center ? 'justify-center' : ''} ${className}`}>
    <span className="h-0.5 w-6 rounded bg-brand" />
    {children}
  </div>
)

export const SectionTitle = ({ children, className = '' }) => (
  <h2 className={`text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-4xl lg:text-[44px] ${className}`}>
    {children}
  </h2>
)

const VARIANTS = {
  primary: 'bg-brand text-white shadow-lg shadow-brand/30 hover:bg-brand-light',
  dark: 'bg-navy text-white hover:bg-ink',
  light: 'bg-white text-ink border border-line hover:bg-sand',
}

export const Btn = ({ variant = 'primary', className = '', children, ...p }) => (
  <button
    className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition ${VARIANTS[variant]} ${className}`}
    {...p}
  >
    {children}
  </button>
)

export const Logo = ({ dark = false }) => (
  <a href="#beranda" className="flex items-center gap-3">
    <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-light to-[#ff4d6d] text-lg font-extrabold text-white">
      K
    </span>
    <span className="leading-tight">
      <span className={`block text-[17px] font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>KEN_KONVEKSI</span>
      <span className={`block text-[10px] font-medium ${dark ? 'text-subtle' : 'text-muted'}`}>Custom Apparel Studio</span>
    </span>
  </a>
)

import { useEffect, useRef, useState } from 'react'
import { Loader2, Send, X } from 'lucide-react'
import { Logo } from './ui'
import { FAQS } from '../data'
import { useCatalog } from '../context/CatalogContext'
import { sendChatMessage } from '../lib/api'

const SESSION_KEY = 'ken-chat-session'

function getSessionId() {
  try {
    let id = window.localStorage.getItem(SESSION_KEY)
    if (!id) {
      id =
        window.crypto?.randomUUID?.() ??
        `ken-${Date.now()}-${Math.random().toString(36).slice(2)}`
      window.localStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return `ken-${Date.now()}-${Math.random().toString(36).slice(2)}`
  }
}

const plainText = (text) => String(text ?? '').replace(/\*\*(.+?)\*\*/g, '$1')

export default function KenChat() {
  const { getProduct } = useCatalog()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState([
    {
      from: 'ken',
      text: 'Halo, aku Ken. Tanya apa saja soal bahan, ukuran, minimal order, atau estimasi harga. Aku terhubung ke katalog backend.',
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const end = useRef(null)
  const sendingRef = useRef(false)
  const memoryRef = useRef(null)
  const sendRef = useRef(null)

  const send = async (raw) => {
    const text = String(raw ?? '').trim()
    if (!text || sendingRef.current) return

    sendingRef.current = true
    setSending(true)
    setMsgs((current) => [...current, { from: 'me', text }])
    setInput('')

    try {
      const response = await sendChatMessage({
        message: text,
        session_id: getSessionId(),
        stream: false,
        memoryState: memoryRef.current,
      })

      const reply =
        response?.data?.reply ??
        'Maaf, Ken belum bisa menjawab saat ini. Silakan hubungi Owner via WhatsApp.'
      memoryRef.current = response?.data?.memory_state ?? memoryRef.current

      const badge = response?.guardrail_rejected
        ? 'Di luar topik konveksi'
        : response?.is_fallback
          ? 'Mode panduan (AI belum aktif)'
          : null

      setMsgs((current) => [
        ...current,
        {
          from: 'ken',
          text: reply,
          badge,
          sources: response?.data?.sources ?? [],
        },
      ])
    } catch (error) {
      setMsgs((current) => [
        ...current,
        {
          from: 'ken',
          text: error?.message || 'Gagal menghubungi server Ken Konveksi.',
          error: true,
        },
      ])
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  sendRef.current = send

  useEffect(() => {
    const show = (event) => {
      setOpen(true)
      const product = event.detail?.productId
        ? getProduct(event.detail.productId)
        : null

      const question = product
        ? `Saya ingin tahu tentang ${product.name} (${product.slug}). Bahan apa yang cocok dan berapa estimasi harganya?`
        : 'Saya ingin bertanya soal produk Ken Konveksi.'

      // Tunggu satu tick agar panel terbuka sebelum request dikirim.
      window.setTimeout(() => sendRef.current?.(question), 50)
    }

    window.addEventListener('ken:open', show)
    return () => window.removeEventListener('ken:open', show)
  }, [getProduct])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' })
  }, [msgs, open, sending])

  const topics = FAQS.slice(0, 4)

  return (
    <>
      {open && (
        <section aria-label="Tanya Ken" className="fixed bottom-20 left-3 right-3 z-50 flex max-h-[calc(100vh-7rem)] w-auto flex-col border border-ink bg-surface shadow-[6px_6px_0_0_#222] sm:bottom-24 sm:left-auto sm:right-6 sm:max-h-[70vh] sm:w-[360px] sm:max-w-[calc(100vw-3rem)]">
          <header className="flex items-center justify-between bg-night px-4 py-3 text-white">
            <span className="flex items-center gap-2 text-[12px] font-bold"><Logo size={26} /> Tanya Ken</span>
            <button aria-label="Tutup" onClick={() => setOpen(false)} className="grid h-8 w-8 cursor-pointer place-items-center rounded-full hover:bg-white/15"><X size={15} /></button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {msgs.map((message, index) => (
              <div key={index} className={`w-fit max-w-[85%] ${message.from === 'me' ? 'ml-auto' : ''}`}>
                <p className={`whitespace-pre-wrap px-3 py-2 text-[12px] leading-relaxed ${message.from === 'me' ? 'bg-ink text-surface' : message.error ? 'border border-ink bg-paper text-ink' : 'bg-paper'}`}>
                  {plainText(message.text)}
                </p>
                {message.badge && (
                  <p className="mt-1 border border-ink px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-muted">{message.badge}</p>
                )}
                {message.sources?.length > 0 && !message.badge && (
                  <p className="mt-1 font-mono text-[8px] text-subtle">{message.sources.length} sumber katalog</p>
                )}
              </div>
            ))}
            {sending && (
              <p className="flex w-fit items-center gap-2 bg-paper px-3 py-2 text-[11px] text-muted">
                <Loader2 size={12} className="animate-spin" /> Ken sedang mengetik...
              </p>
            )}
            <div ref={end} />
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              send(input)
            }}
            className="flex items-center gap-2 border-t border-rule p-3"
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Tulis pertanyaan..."
              aria-label="Tulis pertanyaan untuk Ken"
              maxLength={2000}
              className="min-w-0 flex-1 border border-ink bg-transparent px-2.5 py-2 text-[12px] outline-none placeholder:text-subtle"
            />
            <button
              type="submit"
              aria-label="Kirim"
              disabled={sending || !input.trim()}
              className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center bg-ink text-surface transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={13} />
            </button>
          </form>

          <div className="flex flex-wrap gap-2 border-t border-rule p-3">
            {topics.map((topic) => (
              <button key={topic.q} onClick={() => send(topic.q)} disabled={sending} className="flex cursor-pointer items-center gap-1.5 border border-ink px-2.5 py-1.5 text-[11px] transition hover:bg-ink hover:text-surface disabled:opacity-40">
                <Send size={10} /> {topic.q}
              </button>
            ))}
          </div>
        </section>
      )}

      <button
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'Tutup Tanya Ken' : 'Buka Tanya Ken'}
        className="fixed bottom-4 right-4 z-50 flex cursor-pointer items-center gap-3 rounded-full bg-night p-1.5 text-[12px] font-semibold text-white shadow-2xl transition hover:-translate-y-0.5 sm:bottom-6 sm:right-6 sm:pr-5"
      >
        <Logo size={36} />
        <span className="hidden sm:inline">Tanya Ken</span>
      </button>
    </>
  )
}

import { Bot } from 'lucide-react'

export default function ChatWidget() {
  return (
    <button className="fixed bottom-6 right-6 z-50 flex cursor-pointer items-center gap-3 rounded-full bg-navy py-2.5 pl-2.5 pr-5 text-left text-white shadow-2xl shadow-navy/40 transition hover:-translate-y-0.5">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-brand"><Bot size={16} /></span>
      <span>
        <span className="block text-[11px] font-bold">Tanya Ken AI</span>
        <span className="block text-[9px] text-subtle">Balas dalam hitungan detik</span>
      </span>
    </button>
  )
}

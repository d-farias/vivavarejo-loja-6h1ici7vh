import React, { useEffect, useRef, useState } from 'react'
import { MessageCircle, X, Send, Bot, Loader2 } from 'lucide-react'
import { pb } from '@/lib/pocketbase/client'
import { useI18n } from '@/lib/i18n/context'
import { cn } from '@/lib/utils'

const SAUDACAO_PT = 'Estou aqui para te ajudar — qual sua dúvida?'
const SAUDACAO_EN = 'I am here to help — what is your question?'
const AGENTE_ENDPOINT = '/backend/v1/assistente/chat'

interface Mensagem {
  id: string
  role: 'user' | 'assistant'
  content: string
  erro?: boolean
}

interface AssistenteFlutuanteProps {
  /** Somente usuários logados: o widget nem monta sem auth (Layout já garante, mas protegemos). */
  ativo: boolean
}

export function AssistenteFlutuante({ ativo }: AssistenteFlutuanteProps) {
  const { locale, t } = useI18n()
  const [open, setOpen] = useState(false)
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [entrada, setEntrada] = useState('')
  const [enviando, setEnviando] = useState(false)
  const conversationIdRef = useRef<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const botaoRef = useRef<HTMLButtonElement>(null)

  const textos = locale === 'en' ? TEXTOS_EN : TEXTOS_PT
  const saudacao = locale === 'en' ? SAUDACAO_EN : SAUDACAO_PT

  // Reset da conversa quando o widget fica inativo (logout)
  useEffect(() => {
    if (!ativo) {
      setOpen(false)
      setMensagens([])
      conversationIdRef.current = null
    }
  }, [ativo])

  // Foco no input ao abrir + foco de volta no botão ao fechar
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 50)
      return () => clearTimeout(timer)
    }
  }, [open])

  // Auto-scroll para a última mensagem
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [mensagens, enviando])

  if (!ativo) return null

  const fechar = () => {
    setOpen(false)
    botaoRef.current?.focus()
  }

  const enviar = async () => {
    const texto = entrada.trim()
    if (!texto || enviando) return

    const msgUsuario: Mensagem = { id: `u-${Date.now()}`, role: 'user', content: texto }
    setMensagens((prev) => [...prev, msgUsuario])
    setEntrada('')
    setEnviando(true)

    try {
      const res = await fetch(`${import.meta.env.VITE_POCKETBASE_URL}${AGENTE_ENDPOINT}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: pb.authStore.token,
        },
        body: JSON.stringify({
          message: texto,
          conversation_id: conversationIdRef.current,
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(data?.error || textos.erroResposta)
      }
      if (data?.conversation_id) conversationIdRef.current = data.conversation_id
      setMensagens((prev) => [
        ...prev,
        {
          id: data?.message_id || `a-${Date.now()}`,
          role: 'assistant',
          content: data?.content || '',
        },
      ])
    } catch (err) {
      const msg = err instanceof Error ? err.message : textos.erroResposta
      setMensagens((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', content: msg, erro: true },
      ])
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      {/* Ícone flutuante discreto, canto inferior direito */}
      <button
        ref={botaoRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? textos.fechar : textos.abrir}
        aria-expanded={open}
        className={cn(
          'fixed bottom-20 md:bottom-5 right-4 md:right-5 z-40',
          'w-12 h-12 rounded-full shadow-lg border',
          'flex items-center justify-center transition-colors',
          'bg-[#0F766E] hover:bg-[#115E59] border-[#0F766E] text-white',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/40 focus-visible:ring-offset-2',
        )}
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
      </button>

      {/* Janela de conversa */}
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={textos.titulo}
          className={cn(
            'fixed bottom-36 md:bottom-20 right-4 md:right-5 z-40',
            'w-[calc(100vw-2rem)] max-w-sm',
            'bg-white rounded-xl shadow-2xl border border-[#E5E7EB] overflow-hidden',
            'flex flex-col motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-150',
          )}
          onKeyDown={(e) => {
            if (e.key === 'Escape') fechar()
          }}
        >
          {/* Cabeçalho */}
          <div className="bg-[#0F766E] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <Bot className="w-4.5 h-4.5" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">{textos.titulo}</p>
                <p className="text-[11px] text-white/75 leading-tight">{textos.subtitulo}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={fechar}
              aria-label={textos.fechar}
              className="p-1.5 rounded-md hover:bg-white/15 text-white/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Histórico */}
          <div
            ref={scrollRef}
            className="flex-1 min-h-0 max-h-[45vh] md:max-h-[420px] overflow-y-auto px-3.5 py-3 space-y-3 bg-[#F7F7F5]"
          >
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#1F2937] shadow-2xs">
                {saudacao}
              </div>
            </div>

            {mensagens.map((m) => (
              <div
                key={m.id}
                className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}
              >
                <div
                  aria-busy={m.role === 'assistant' && m.content === ''}
                  className={cn(
                    'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-2xs',
                    m.role === 'user'
                      ? 'rounded-br-sm bg-[#0F766E] text-white'
                      : m.erro
                        ? 'rounded-bl-sm bg-rose-50 border border-rose-200 text-rose-800'
                        : 'rounded-bl-sm bg-white border border-[#E5E7EB] text-[#1F2937]',
                  )}
                >
                  {m.content ? (
                    <span className="whitespace-pre-wrap break-words">{m.content}</span>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-[#6B7280]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {textos.pensando}
                    </span>
                  )}
                </div>
              </div>
            ))}

            {enviando && (
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white border border-[#E5E7EB] px-3.5 py-2.5 text-sm shadow-2xs inline-flex items-center gap-2 text-[#6B7280]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{textos.pensando}</span>
                </div>
              </div>
            )}
          </div>

          {/* Entrada */}
          <form
            className="border-t border-[#E5E7EB] bg-white px-3 py-2.5 flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void enviar()
            }}
          >
            <label htmlFor="assistente-input" className="sr-only">
              {textos.placeholder}
            </label>
            <input
              id="assistente-input"
              ref={inputRef}
              type="text"
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              placeholder={textos.placeholder}
              className="flex-1 min-w-0 text-sm rounded-lg border border-[#E5E7EB] px-3 py-2 text-[#1F2937] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              autoComplete="off"
              disabled={enviando}
            />
            <button
              type="submit"
              disabled={!entrada.trim() || enviando}
              aria-label={textos.enviar}
              className="shrink-0 w-9 h-9 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/40 focus-visible:ring-offset-2"
            >
              {enviando ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </form>
        </div>
      )}
    </>
  )
}

const TEXTOS_PT = {
  titulo: 'Assistente VivaVarejo',
  subtitulo: 'Dúvidas sobre o sistema e gestão de varejo',
  abrir: 'Abrir assistente de ajuda',
  fechar: 'Fechar assistente',
  placeholder: 'Digite sua dúvida...',
  enviar: 'Enviar mensagem',
  pensando: 'Digitando...',
  erroResposta: 'Não consegui responder agora. Tente novamente em alguns instantes.',
}

const TEXTOS_EN = {
  titulo: 'VivaVarejo Assistant',
  subtitulo: 'Platform questions and retail management advice',
  abrir: 'Open help assistant',
  fechar: 'Close assistant',
  placeholder: 'Type your question...',
  enviar: 'Send message',
  pensando: 'Typing...',
  erroResposta: "I couldn't answer right now. Please try again in a few moments.",
}

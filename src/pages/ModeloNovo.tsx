import { useEffect, useRef, useState } from 'react'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { PixSimuladoModal } from '@/components/PixSimuladoModal'
import { RodapeGrow } from '@/components/RodapeGrow'

/* Página-modelo: mock navegável da nova proposta de monetização do VivaVarejo.
   Nada aqui toca dados reais — tudo é ilustrativo, sem chamadas de rede ou banco. */

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.45 9.9-9.91 0-2.65-1.03-5.14-2.9-7.01A9.83 9.83 0 0 0 12.04 2zm0 1.67c2.2 0 4.27.86 5.83 2.42a8.19 8.19 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23-1.48 0-2.93-.41-4.19-1.19l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24zm-3.5 4.33c-.16 0-.43.06-.66.31-.22.25-.87.85-.87 2.08s.89 2.41 1.02 2.58c.12.16 1.75 2.67 4.23 3.74 2.06.81 2.48.65 2.93.61.45-.04 1.44-.59 1.65-1.16.2-.57.2-1.05.14-1.16-.06-.1-.22-.16-.47-.28-.25-.12-1.44-.71-1.67-.79-.22-.08-.38-.12-.55.12-.16.25-.62.79-.76.95-.14.16-.28.18-.53.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.04-.31-.02-.43-.06-.12-.55-1.32-.75-1.81-.2-.47-.4-.41-.55-.42h-.14z" />
  </svg>
)

export type ItemPlano = 'loja' | 'usuario' | 'creditos'

export const IMPACTO_PAGAMENTO: Record<
  ItemPlano,
  { campo: string; antes: string; depois: string }
> = {
  loja: { campo: 'Lojas', antes: '1', depois: '2' },
  usuario: { campo: 'Usuários', antes: '2', depois: '3' },
  creditos: { campo: 'Saldo de créditos', antes: 'R$ 14,75', depois: 'R$ 64,75' },
}

type LimitesRow = { item: string; gratis: string; extra: string }

const LIMITES: LimitesRow[] = [
  { item: 'Usuários', gratis: '2', extra: '+ R$ 9/mês por usuário adicional' },
  { item: 'Lojas', gratis: '1', extra: '+ R$ 19/mês por loja adicional' },
  { item: 'Registros ativos', gratis: '50', extra: '+ R$ 15/mês por bloco de 500' },
  { item: 'Fotos', gratis: '200', extra: '+ R$ 9/mês por bloco de 2 GB' },
]

const CREDITOS = [
  {
    nome: 'Leitura de validade por foto',
    detalhe: 'Foto da gôndola ou planilha → validades organizadas no sistema.',
    preco: 'R$ 0,25',
  },
  {
    nome: 'Resumo executivo semanal',
    detalhe: 'Panorama de rotinas, perdas e agenda pronto toda segunda-feira.',
    preco: 'R$ 1,50',
  },
  {
    nome: 'Pergunta ao agente',
    detalhe: 'Consulte rotinas, validades e perdas em linguagem natural.',
    preco: 'R$ 0,50',
  },
  {
    nome: 'Análise de perdas com sugestão',
    detalhe: 'Padrões de perda identificados e ação sugerida por item.',
    preco: 'R$ 2,00',
  },
]

const SECOES_NAV = [
  ['Espaço', 'espaco'],
  ['IA por uso', 'creditos'],
  ['Soluções próprias', 'solucoes'],
  ['Meu plano', 'meu-plano'],
] as const

const ModeloNovoPage = () => {
  const { toast } = useToast()
  const [pixItem, setPixItem] = useState<ItemPlano | null>(null)
  const [pagamentos, setPagamentos] = useState<Record<ItemPlano, boolean>>({
    loja: false,
    usuario: false,
    creditos: false,
  })
  const [statusAnuncio, setStatusAnuncio] = useState('')
  const ultimoFocoRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    document.title = 'Modelo Novo | VivaVarejo'
  }, [])

  const rolarPara = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }

  const abrirPix = (item: ItemPlano) => {
    ultimoFocoRef.current = document.activeElement as HTMLElement | null
    setPixItem(item)
    setStatusAnuncio('')
  }

  const simularPagamento = (item: ItemPlano) => {
    setPagamentos((prev) => ({ ...prev, [item]: true }))
    setPixItem(null)
    setStatusAnuncio(
      `Pagamento confirmado. ${IMPACTO_PAGAMENTO[item].campo}: de ${IMPACTO_PAGAMENTO[item].antes} para ${IMPACTO_PAGAMENTO[item].depois}.`,
    )
    toast({
      title: 'Pagamento confirmado em segundos',
      description: 'Limite liberado automaticamente no seu ambiente.',
    })
    requestAnimationFrame(() => ultimoFocoRef.current?.focus())
  }

  return (
    <div className="min-h-dvh bg-[#F7F7F5] text-[#1F2937] flex flex-col font-sans">
      {/* Aviso discreto — modelo conceitual */}
      <div className="bg-[#1F2937] text-[#F7F7F5] text-xs px-4 py-2.5 text-center tracking-wide">
        Modelo conceitual — navegação de demonstração. Nada aqui é cobrado.
      </div>

      <header className="border-b border-[#E5E7EB] bg-[#F7F7F5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <span className="text-lg font-bold tracking-[0.18em] text-[#1F2937]">VIVAVAREJO</span>
          <nav aria-label="Seções da página" className="hidden md:flex items-center gap-7">
            {SECOES_NAV.map(([label, id]) => (
              <button
                key={id}
                type="button"
                onClick={() => rolarPara(id)}
                className="text-sm text-[#4B5563] hover:text-[#1F2937] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] px-1"
              >
                {label}
              </button>
            ))}
          </nav>
          <Button
            variant="outline"
            size="sm"
            className="hidden sm:inline-flex rounded-full border-[#1F2937] text-[#1F2937] hover:bg-[#1F2937] hover:text-[#F7F7F5]"
            onClick={() => rolarPara('meu-plano')}
          >
            Ver meu plano
          </Button>
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} className="flex-1 focus:outline-none">
        {/* ————— BLOCO 1 · HERO ————— */}
        <section className="border-b border-[#E5E7EB]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-16 sm:pt-24 pb-14 sm:pb-20">
            <p className="text-xs uppercase tracking-[0.3em] text-[#6B7280] mb-6">
              Proposta de monetização
            </p>
            <h1 className="text-4xl sm:text-6xl font-bold leading-[1.08] tracking-tight max-w-3xl">
              Da prioridade à execução.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-[#4B5563] max-w-xl leading-relaxed">
              Rotinas, validades e perdas em um só lugar — com um plano que cresce com a sua
              operação e IA paga só quando você usa.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Button
                size="lg"
                className="rounded-full bg-[#1F2937] text-[#F7F7F5] hover:bg-[#0F766E] px-8"
                onClick={() =>
                  toast({
                    description: 'Modelo de demonstração — este é apenas um mock navegável.',
                  })
                }
              >
                Criar conta grátis
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="rounded-full border-[#1F2937] text-[#1F2937] hover:bg-[#1F2937] hover:text-[#F7F7F5] px-8"
                onClick={() => rolarPara('espaco')}
              >
                Ver prévia
              </Button>
            </div>
          </div>
        </section>

        {/* ————— BLOCO 2 · OS 3 MOTORES ————— */}
        <section id="motores" className="border-b border-[#E5E7EB]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
            <p className="text-xs uppercase tracking-[0.3em] text-[#6B7280] mb-3">Como funciona</p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight max-w-2xl">
              Três motores, um mesmo ambiente.
            </h2>
            <p className="mt-4 text-[#4B5563] max-w-xl">
              Base enxuta e gratuita. Inteligência paga por uso. E o seu próprio produto, quando
              quiser construir.
            </p>

            <div className="mt-14 space-y-16">
              {/* — 01 · ESPAÇO — */}
              <article
                id="espaco"
                className="grid md:grid-cols-[220px_1fr] gap-6 md:gap-14 scroll-mt-20"
              >
                <div>
                  <span className="text-6xl font-bold tracking-tight" aria-hidden="true">
                    01
                  </span>
                  <h3 className="mt-2 text-xl font-semibold">Espaço</h3>
                  <p className="mt-2 text-sm text-[#4B5563]">Conta enxuta e gratuita.</p>
                </div>
                <div className="border border-[#E5E7EB] rounded-2xl bg-white overflow-hidden">
                  <table className="w-full text-sm">
                    <caption className="sr-only">
                      Limites do plano gratuito e valores de expansão
                    </caption>
                    <thead>
                      <tr className="bg-[#F7F7F5] border-b border-[#E5E7EB]">
                        <th scope="col" className="text-left px-5 py-3 font-medium text-[#4B5563]">
                          Item
                        </th>
                        <th scope="col" className="text-left px-5 py-3 font-medium text-[#4B5563]">
                          Grátis
                        </th>
                        <th scope="col" className="text-left px-5 py-3 font-medium text-[#4B5563]">
                          Expansão
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {LIMITES.map((l) => (
                        <tr key={l.item} className="border-b border-[#E5E7EB] last:border-0">
                          <th scope="row" className="text-left px-5 py-3.5 font-medium">
                            {l.item}
                          </th>
                          <td className="px-5 py-3.5 font-semibold text-[#0F766E]">{l.gratis}</td>
                          <td className="px-5 py-3.5 text-[#4B5563]">{l.extra}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="px-5 py-3 bg-[#F7F7F5] border-t border-[#E5E7EB]">
                    <p className="text-xs text-[#4B5563]">
                      Módulos extra: R$ 29 a R$ 59/mês.{' '}
                      <span className="italic text-[#6B7280]">Valores de lançamento.</span>
                    </p>
                  </div>
                  <div className="px-5 py-4 border-t border-[#E5E7EB]">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full border-[#1F2937] text-[#1F2937] hover:bg-[#1F2937] hover:text-[#F7F7F5]"
                      onClick={() => rolarPara('meu-plano')}
                    >
                      Ver no Meu Plano
                    </Button>
                  </div>
                </div>
              </article>

              {/* — 02 · IA POR USO — */}
              <article
                id="creditos"
                className="grid md:grid-cols-[220px_1fr] gap-6 md:gap-14 scroll-mt-20"
              >
                <div>
                  <span className="text-6xl font-bold tracking-tight" aria-hidden="true">
                    02
                  </span>
                  <h3 className="mt-2 text-xl font-semibold">IA por uso (créditos)</h3>
                  <p className="mt-2 text-sm text-[#4B5563]">Só paga o que usar.</p>
                </div>
                <div className="space-y-4">
                  {CREDITOS.map((c) => (
                    <div
                      key={c.nome}
                      className="border border-[#E5E7EB] rounded-xl bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6"
                    >
                      <div className="flex-1">
                        <p className="font-semibold">{c.nome}</p>
                        <p className="text-sm text-[#4B5563] mt-0.5">{c.detalhe}</p>
                      </div>
                      <span className="text-2xl font-bold tracking-tight text-[#1F2937] shrink-0">
                        {c.preco}
                      </span>
                    </div>
                  ))}
                  <div className="border border-[#E5E7EB] rounded-xl bg-[#F7F7F5] px-5 py-4 grid sm:grid-cols-3 gap-3 text-sm text-[#4B5563]">
                    <p>
                      <strong className="text-[#1F2937]">Preço exibido antes</strong> de executar.
                      Falhou? Estorno automático.
                    </p>
                    <p>
                      <strong className="text-[#1F2937]">Auto-recarga opcional:</strong> saldo
                      abaixo de R$ 20 → recarrega R$ 50.
                    </p>
                    <p>
                      <strong className="text-[#1F2937]">Recarga mínima R$ 20</strong>, via Pix.
                    </p>
                  </div>
                </div>
              </article>

              {/* — 03 · SOLUÇÕES PRÓPRIAS — */}
              <article
                id="solucoes"
                className="grid md:grid-cols-[220px_1fr] gap-6 md:gap-14 scroll-mt-20"
              >
                <div>
                  <span className="text-6xl font-bold tracking-tight" aria-hidden="true">
                    03
                  </span>
                  <h3 className="mt-2 text-xl font-semibold">Soluções próprias</h3>
                  <p className="mt-2 text-sm text-[#4B5563]">O cliente vira criador.</p>
                </div>
                <div className="border border-dashed border-[#C7CBD1] rounded-2xl bg-white px-6 py-6">
                  <span className="inline-block text-[11px] uppercase tracking-widest text-[#4B5563] border border-[#E5E7EB] rounded-full px-3 py-1">
                    Em breve
                  </span>
                  <p className="mt-4 text-[#4B5563] max-w-2xl">
                    Monte sua própria solução vertical dentro do VivaVarejo — combinando rotinas,
                    checklists, formulários e IA — e publique na galeria para outras operações
                    usarem.
                  </p>
                  <p className="mt-4 text-sm font-semibold">
                    O criador ganha <span className="text-[#0F766E]">30% de repasse</span> sobre o
                    uso de cada assinante.
                  </p>
                  <p className="mt-3 text-xs text-[#6B7280] italic">
                    Recurso em desenvolvimento — não disponível ainda.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ————— BLOCO 3 · MEU PLANO ————— */}
        <section id="meu-plano" className="scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
            <p className="text-xs uppercase tracking-[0.3em] text-[#6B7280] mb-3">Simulação</p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
              Meu plano — como ficaria dentro do app.
            </h2>
            <p className="mt-4 text-[#4B5563] max-w-xl">
              Painel de uso e saldo do cliente. Toque em pagar para ver o Pix simulado e a liberação
              automática do limite.
            </p>

            <div className="mt-12 border border-[#E5E7EB] rounded-2xl bg-white overflow-hidden max-w-3xl mx-auto">
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between flex-wrap gap-2">
                <span className="font-semibold">Uso atual</span>
                <span className="text-xs text-[#6B7280]">Dados ilustrativos</span>
              </div>
              <div className="p-5 sm:p-8">
                <dl className="grid sm:grid-cols-2 gap-5">
                  {(
                    [
                      ['Lojas', pagamentos.loja ? '2' : '1'],
                      ['Usuários', pagamentos.usuario ? '3' : '2'],
                      ['Registros ativos', '32 / 50'],
                      ['Fotos', '87 / 200'],
                      ['Saldo de créditos', pagamentos.creditos ? 'R$ 64,75' : 'R$ 14,75'],
                      ['Cobrança', 'Pix · sem mensalidade'],
                    ] as const
                  ).map(([label, valor]) => (
                    <div
                      key={label}
                      className="border border-[#E5E7EB] rounded-xl px-4 py-4 bg-[#F7F7F5]"
                    >
                      <dt className="text-xs uppercase tracking-wider text-[#4B5563]">{label}</dt>
                      <dd className="mt-1 text-2xl font-bold tracking-tight">{valor}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-8 flex flex-col gap-3">
                  <Button
                    className="w-full rounded-full bg-[#1F2937] text-[#F7F7F5] hover:bg-[#0F766E]"
                    onClick={() => abrirPix('loja')}
                  >
                    Adicionar loja · R$ 19/mês
                  </Button>
                  <Button
                    className="w-full rounded-full bg-[#1F2937] text-[#F7F7F5] hover:bg-[#0F766E]"
                    onClick={() => abrirPix('usuario')}
                  >
                    Adicionar usuário · R$ 9/mês
                  </Button>
                  <Button
                    className="w-full rounded-full bg-[#1F2937] text-[#F7F7F5] hover:bg-[#0F766E]"
                    onClick={() => abrirPix('creditos')}
                  >
                    Recarregar créditos · R$ 50
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PixSimuladoModal
        item={pixItem}
        onFechar={() => setPixItem(null)}
        onSimular={simularPagamento}
      />

      <RodapeGrow whatsappHref="https://wa.me/5548991817542" WhatsAppIcon={WhatsAppIcon} />

      <p role="status" className="sr-only">
        {statusAnuncio}
      </p>
    </div>
  )
}

export default ModeloNovoPage

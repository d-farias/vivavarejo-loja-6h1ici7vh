import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { PixSimuladoModal } from '@/components/PixSimuladoModal'
import { RodapeGrow } from '@/components/RodapeGrow'

/* Página-modelo: mock navegável da nova proposta de monetização do VivaVarejo.
   Nada aqui toca dados reais — tudo é ilustrativo, sem chamadas de rede ou banco.
   Estilo Grow+: muito respiro, quase nenhuma cor, tipografia forte, uma ideia por vez. */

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
          <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-20 sm:pt-28 pb-16 sm:pb-24">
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
                asChild
              >
                <Link to="/signup">Criar conta grátis</Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="rounded-full border-[#1F2937] text-[#1F2937] hover:bg-[#1F2937] hover:text-[#F7F7F5] px-8"
                asChild
              >
                <Link to="/previa">Ver prévia</Link>
              </Button>
              <Button
                size="lg"
                variant="ghost"
                className="rounded-full text-[#1F2937] hover:bg-[#1F2937]/5 px-8"
                onClick={() =>
                  toast({
                    description: 'Modelo de demonstração — a demonstração guiada fica na capa.',
                  })
                }
              >
                Solicitar demonstração
              </Button>
            </div>
          </div>
        </section>

        {/* ————— BLOCO 2 · A PROPOSTA EM 3 PARTES ————— */}
        <section id="espaco" className="border-b border-[#E5E7EB] scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
            <p className="text-xs uppercase tracking-[0.3em] text-[#6B7280] mb-3">Como funciona</p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight max-w-2xl">
              Uma base enxuta e gratuita. IA paga só pelo uso.
            </h2>
            <p className="mt-4 text-[#4B5563] max-w-xl">
              Você começa grátis e expande quando quiser — em espaço, em inteligência ou criando as
              suas próprias soluções.
            </p>

            {/* — 01 · ESPAÇO — */}
            <article className="mt-14 max-w-3xl">
              <div className="flex items-baseline gap-4">
                <span className="text-6xl font-bold tracking-tight" aria-hidden="true">
                  01
                </span>
                <h3 className="text-xl font-semibold">Espaço</h3>
              </div>
              <p className="mt-3 text-[#4B5563] max-w-xl">
                Conta enxuta e gratuita: o essencial cabe no plano base. Quando a operação cresce,
                você adiciona o que precisar, por Pix.
              </p>

              <table className="mt-8 w-full text-sm max-w-xl">
                <caption className="sr-only">
                  Limites do plano gratuito e valores de expansão
                </caption>
                <thead>
                  <tr className="border-b border-[#E5E7EB]">
                    <th scope="col" className="text-left py-3 font-medium text-[#4B5563]">
                      Item
                    </th>
                    <th scope="col" className="text-left py-3 font-medium text-[#4B5563]">
                      Grátis
                    </th>
                    <th scope="col" className="text-left py-3 font-medium text-[#4B5563]">
                      Expansão
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      ['Usuários', '2', '+ R$ 9/mês cada'],
                      ['Lojas', '1', '+ R$ 19/mês cada'],
                    ] as const
                  ).map(([item, gratis, extra]) => (
                    <tr key={item} className="border-b border-[#E5E7EB]">
                      <th scope="row" className="text-left py-3.5 font-medium">
                        {item}
                      </th>
                      <td className="py-3.5 font-semibold text-[#0F766E]">{gratis}</td>
                      <td className="py-3.5 text-[#4B5563]">{extra}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Nota de responsabilidade do cliente */}
              <p className="mt-6 text-xs text-[#6B7280] leading-relaxed max-w-xl">
                Responsabilidade do cliente: os dados, fotos, rotinas e informações inseridos na
                plataforma são de responsabilidade de quem os cadastra. O VivaVarejo fornece a
                ferramenta; o conteúdo é seu.
              </p>
            </article>

            {/* — 02 · IA POR USO — */}
            <article className="mt-20 max-w-3xl">
              <div className="flex items-baseline gap-4">
                <span className="text-6xl font-bold tracking-tight" aria-hidden="true">
                  02
                </span>
                <h3 className="text-xl font-semibold">IA por uso</h3>
              </div>
              <p className="mt-3 text-[#4B5563] max-w-xl">
                Créditos recarregáveis via Pix. O preço aparece antes de executar e só paga o que
                usar.
              </p>
              <ul role="list" className="mt-6 space-y-3 text-[#4B5563]">
                <li className="flex items-baseline gap-3">
                  <span
                    className="font-semibold text-[#1F2937] min-w-24 shrink-0"
                    aria-hidden="true"
                  >
                    R$ 0,25
                  </span>
                  <span>Leitura de validade por foto — da gôndola direto para o sistema.</span>
                </li>
                <li className="flex items-baseline gap-3">
                  <span
                    className="font-semibold text-[#1F2937] min-w-24 shrink-0"
                    aria-hidden="true"
                  >
                    R$ 0,50
                  </span>
                  <span>
                    Pergunta ao agente — rotinas, validades e perdas em linguagem natural.
                  </span>
                </li>
                <li className="flex items-baseline gap-3">
                  <span
                    className="font-semibold text-[#1F2937] min-w-24 shrink-0"
                    aria-hidden="true"
                  >
                    R$ 1,50
                  </span>
                  <span>Resumo executivo semanal da operação.</span>
                </li>
                <li className="flex items-baseline gap-3">
                  <span
                    className="font-semibold text-[#1F2937] min-w-24 shrink-0"
                    aria-hidden="true"
                  >
                    R$ 2,00
                  </span>
                  <span>Análise de perdas com sugestão de ação por item.</span>
                </li>
              </ul>
              <p className="mt-4 text-xs text-[#6B7280]">
                Recarga mínima R$ 20, via Pix. Auto-recarga opcional.
              </p>
            </article>

            {/* — 03 · SOLUÇÕES PRÓPRIAS — */}
            <article className="mt-20 max-w-3xl">
              <div className="flex items-baseline gap-4">
                <span className="text-6xl font-bold tracking-tight" aria-hidden="true">
                  03
                </span>
                <h3 className="text-xl font-semibold">Soluções próprias</h3>
              </div>
              <p className="mt-3 text-[#4B5563] max-w-xl">
                Monte sua própria solução dentro do VivaVarejo e publique para outras operações
                usarem — com repasse para quem cria.
              </p>
              <p className="mt-3 text-xs text-[#6B7280] italic">Em breve.</p>
            </article>
          </div>
        </section>

        {/* ————— BLOCO 3 · MEU PLANO ————— */}
        <section id="meu-plano" className="border-b border-[#E5E7EB] scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
            <p className="text-xs uppercase tracking-[0.3em] text-[#6B7280] mb-3">Simulação</p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
              Meu plano — como ficaria dentro do app.
            </h2>
            <p className="mt-4 text-[#4B5563] max-w-xl">
              Painel de uso e saldo do cliente. Toque em pagar para ver o Pix simulado e a liberação
              automática do limite.
            </p>

            <div className="mt-12 border border-[#E5E7EB] rounded-2xl bg-white overflow-hidden max-w-3xl">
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

        {/* ————— BLOCO 4 · LINKS DA PROPOSTA ————— */}
        <section id="links" className="scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-20">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              <Link
                to="/signup"
                className="text-sm font-semibold text-[#1F2937] underline underline-offset-8 decoration-[#0F766E] hover:text-[#0F766E] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              >
                Criar conta grátis
              </Link>
              <Link
                to="/previa"
                className="text-sm font-semibold text-[#1F2937] underline underline-offset-8 decoration-[#0F766E] hover:text-[#0F766E] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              >
                Ver prévia
              </Link>
              <Link
                to="/bem-vindo"
                className="text-sm font-semibold text-[#1F2937] underline underline-offset-8 decoration-[#0F766E] hover:text-[#0F766E] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              >
                Solicitar demonstração
              </Link>
              <Link
                to="/termos"
                className="text-sm text-[#4B5563] underline underline-offset-4 hover:text-[#1F2937] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              >
                Termos de uso
              </Link>
              <Link
                to="/privacidade"
                className="text-sm text-[#4B5563] underline underline-offset-4 hover:text-[#1F2937] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              >
                Política de privacidade
              </Link>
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

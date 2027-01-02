import { useState } from 'react'

interface PacotesValoresProps {
  emIngles: boolean
}

interface Pacote {
  nome: string
  precoPt: string
  precoEn: string
  descricao: string
  itens: string[]
}

interface ItemExcedente {
  servico: string
  precoPt: string
  precoEn: string
}

// Entrada simbólica + cobrança por uso além do mínimo.
// Conversão EN: R$ / 5,4 arredondado para cima (ver src/lib/monetizacao.ts).
const PT = {
  titulo: 'Pacotes',
  subtitulo: 'Entrada simbólica. Você paga pelo que usar além do mínimo.',
  lancamento: 'Valores de lançamento',
  porMes: '/mês',
  pacotes: [
    {
      nome: 'Essencial',
      precoPt: 'R$ 39',
      precoEn: '$8',
      descricao: 'Para começar a operar com a equipe.',
      itens: [
        'Até 2 usuários',
        '1 unidade',
        '1 módulo',
        '200 fotos/mês',
        'Ao passar do mínimo, cobrança por uso',
      ],
    },
    {
      nome: 'Gestão',
      precoPt: 'R$ 59',
      precoEn: '$11',
      descricao: 'Para operações com mais de uma frente.',
      itens: [
        'Até 5 usuários',
        '2 unidades',
        '2 módulos',
        '500 fotos/mês',
        'Ao passar do mínimo, cobrança por uso',
      ],
    },
    {
      nome: 'Corporativo',
      precoPt: 'R$ 79',
      precoEn: '$15',
      descricao: 'Para a empresa inteira integrada.',
      itens: [
        'Até 10 usuários',
        '3 unidades',
        '4 módulos',
        '1.500 fotos/mês',
        'Ao passar do mínimo, cobrança por uso',
      ],
    },
  ] as Pacote[],
  alemTitulo: 'Além do mínimo',
  alemDesc: 'Passou do mínimo incluído no pacote? Você paga só pelo que usar, mensalmente.',
  alem: [
    {
      servico: 'Usuário adicional',
      precoPt: 'R$ 9/mês por usuário',
      precoEn: '$2/month per user',
    },
    {
      servico: 'Unidade adicional',
      precoPt: 'R$ 19/mês por unidade',
      precoEn: '$4/month per unit',
    },
    {
      servico: 'Módulo adicional',
      precoPt: 'a partir de R$ 29/mês',
      precoEn: 'from $6/month',
    },
    {
      servico: 'Tráfego de fotos',
      precoPt: 'R$ 15/mês por bloco adicional de 1.000 fotos',
      precoEn: '$3/month per extra block of 1,000 photos',
    },
  ] as ItemExcedente[],
  consultarAlem: 'Consultar valores além do mínimo',
  recolherAlem: 'Recolher valores',
  iaTitulo: 'IA por uso — exemplos de serviços',
  iaNota: 'Preços unitários, exibidos antes de executar.',
  ia: [
    { servico: 'Leitura de validade', precoPt: 'R$ 0,25', precoEn: '$0.05' },
    { servico: 'Resumo semanal', precoPt: 'R$ 1,50', precoEn: '$0.30' },
    { servico: 'Pergunta ao agente', precoPt: 'R$ 0,50', precoEn: '$0.10' },
    { servico: 'Análise de perdas', precoPt: 'R$ 2,00', precoEn: '$0.40' },
  ] as ItemExcedente[],
  fecho: 'Cobrança desde o cadastro. Sem fidelidade.',
  crie: 'Crie também suas próprias soluções a partir dos modelos.',
  notaLancamento: 'Valores de lançamento.',
  notaResponsabilidade:
    'Responsabilidade do cliente: os dados inseridos são de responsabilidade de quem os cadastra; o VivaVarejo fornece a ferramenta.',
  notaPix: 'Pagamento via Pix apenas (Brasil).',
}

const EN = {
  titulo: 'Packages',
  subtitulo: 'Symbolic entry. You pay for what you use beyond the minimum.',
  lancamento: 'Launch prices',
  porMes: '/month',
  pacotes: [
    {
      nome: 'Essential',
      precoPt: 'R$ 39',
      precoEn: '$8',
      descricao: 'To start operating with your team.',
      itens: [
        'Up to 2 users',
        '1 unit',
        '1 module',
        '200 photos/month',
        'Beyond the minimum, pay per use',
      ],
    },
    {
      nome: 'Management',
      precoPt: 'R$ 59',
      precoEn: '$11',
      descricao: 'For operations with more than one front.',
      itens: [
        'Up to 5 users',
        '2 units',
        '2 modules',
        '500 photos/month',
        'Beyond the minimum, pay per use',
      ],
    },
    {
      nome: 'Corporate',
      precoPt: 'R$ 79',
      precoEn: '$15',
      descricao: 'For the whole company, integrated.',
      itens: [
        'Up to 10 users',
        '3 units',
        '4 modules',
        '1,500 photos/month',
        'Beyond the minimum, pay per use',
      ],
    },
  ] as Pacote[],
  alemTitulo: 'Beyond the minimum',
  alemDesc: 'Passed the minimum included in the package? You pay only for what you use, monthly.',
  alem: [
    {
      servico: 'Additional user',
      precoPt: 'R$ 9/mês por usuário',
      precoEn: '$2/month per user',
    },
    {
      servico: 'Additional unit',
      precoPt: 'R$ 19/mês por unidade',
      precoEn: '$4/month per unit',
    },
    {
      servico: 'Additional module',
      precoPt: 'a partir de R$ 29/mês',
      precoEn: 'from $6/month',
    },
    {
      servico: 'Photo traffic',
      precoPt: 'R$ 15/mês por bloco adicional de 1.000 fotos',
      precoEn: '$3/month per extra block of 1,000 photos',
    },
  ] as ItemExcedente[],
  consultarAlem: 'See values beyond the minimum',
  recolherAlem: 'Hide values',
  iaTitulo: 'AI per use — example services',
  iaNota: 'Unit prices, shown before running.',
  ia: [
    { servico: 'Expiration reading', precoPt: 'R$ 0.25', precoEn: '$0.05' },
    { servico: 'Weekly summary', precoPt: 'R$ 1.50', precoEn: '$0.30' },
    { servico: 'Question to the agent', precoPt: 'R$ 0.50', precoEn: '$0.10' },
    { servico: 'Loss analysis', precoPt: 'R$ 2.00', precoEn: '$0.40' },
  ] as ItemExcedente[],
  fecho: 'Billing starts at sign-up. No lock-in.',
  crie: 'You can also build your own solutions from the templates.',
  notaLancamento: 'Launch prices.',
  notaResponsabilidade:
    'Client responsibility: the data entered is the responsibility of whoever registers it; VivaVarejo provides the tool.',
  notaPix: 'Payment via Pix (Brazil). International payment is arranged with VivaVarejo.',
}

export function PacotesValores({ emIngles }: PacotesValoresProps) {
  const s = emIngles ? EN : PT
  // Anexo "Além do mínimo" por pacote: um só aberto por vez (accordion simples, estado local).
  const [anexoAberto, setAnexoAberto] = useState<number | null>(null)

  return (
    <>
      <div className="text-center space-y-3">
        <p className="text-xs uppercase tracking-[0.3em] text-[#6B7280]">{s.titulo}</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2937] tracking-tight">
          {s.subtitulo}
        </h2>
        <p className="text-xs font-semibold text-[#0F766E]">{s.lancamento}</p>
      </div>

      <ul role="list" className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        {s.pacotes.map((p, idx) => (
          <li
            key={p.nome}
            className="bg-white rounded-xl border border-[#E5E7EB] p-5 flex flex-col gap-4"
          >
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#1F2937]">{p.nome}</h3>
              <p className="text-xs text-[#6B7280]">{p.descricao}</p>
            </div>
            <p className="text-3xl font-extrabold text-[#0F766E] tracking-tight">
              {emIngles ? p.precoEn : p.precoPt}
              <span className="text-sm font-semibold text-[#6B7280]"> {s.porMes}</span>
            </p>
            <ul role="list" className="space-y-2 text-sm text-[#1F2937]">
              {p.itens.map((item, i) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="text-[#0F766E]">
                    •
                  </span>
                  {/* Última linha: a cobrança por uso ao passar do mínimo */}
                  <span className={i === p.itens.length - 1 ? 'text-[#0F766E] font-medium' : ''}>
                    {item}
                  </span>
                </li>
              ))}
            </ul>

            {/* Link discreto que expande o anexo "Além do mínimo" (inclui IA por uso) */}
            <button
              type="button"
              onClick={() => setAnexoAberto(anexoAberto === idx ? null : idx)}
              aria-expanded={anexoAberto === idx}
              aria-controls={`anexo-alem-${idx}`}
              className="mt-auto pt-2 flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#0F766E] transition-colors text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] rounded"
            >
              <span
                aria-hidden="true"
                className={`text-[10px] inline-block transition-transform ${
                  anexoAberto === idx ? 'rotate-90' : ''
                }`}
              >
                ▸
              </span>
              {anexoAberto === idx ? s.recolherAlem : s.consultarAlem}
            </button>

            {/* Anexo: excedentes + IA por uso, recolhido por padrão */}
            {anexoAberto === idx && (
              <div
                id={`anexo-alem-${idx}`}
                className="pl-4 border-l-2 border-[#E5E7EB] space-y-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-200"
              >
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-[#1F2937]">{s.alemTitulo}</h4>
                  <p className="text-xs text-[#6B7280]">{s.alemDesc}</p>
                </div>
                <ul role="list" className="divide-y divide-[#E5E7EB]">
                  {s.alem.map((item) => (
                    <li
                      key={item.servico}
                      className="py-2 flex items-baseline justify-between gap-4"
                    >
                      <span className="text-xs font-medium text-[#1F2937]">{item.servico}</span>
                      <span className="text-xs font-bold font-mono text-[#0F766E] shrink-0 text-right">
                        {emIngles ? item.precoEn : item.precoPt}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* IA por uso: dentro do anexo, como exemplos de serviços */}
                <div className="space-y-1 pt-1">
                  <h5 className="text-xs font-bold text-[#1F2937]">{s.iaTitulo}</h5>
                  <p className="text-[11px] text-[#6B7280]">{s.iaNota}</p>
                </div>
                <ul role="list" className="divide-y divide-[#E5E7EB]">
                  {s.ia.map((item) => (
                    <li
                      key={item.servico}
                      className="py-2 flex items-baseline justify-between gap-4"
                    >
                      <span className="text-xs font-medium text-[#1F2937]">{item.servico}</span>
                      <span className="text-xs font-bold font-mono text-[#0F766E] shrink-0 text-right">
                        {emIngles ? item.precoEn : item.precoPt}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="text-sm font-semibold text-[#0F766E] leading-relaxed">{s.fecho}</p>
      <p className="text-sm font-medium text-[#0F766E] leading-relaxed">{s.crie}</p>

      <div className="space-y-2 pt-6 border-t border-[#E5E7EB]">
        <p className="text-[11px] text-[#9CA3AF] leading-relaxed">{s.notaLancamento}</p>
        <p className="text-[11px] text-[#9CA3AF] leading-relaxed">{s.notaResponsabilidade}</p>
        <p className="text-[11px] text-[#6B7280] font-medium leading-relaxed pt-1">{s.notaPix}</p>
      </div>
    </>
  )
}

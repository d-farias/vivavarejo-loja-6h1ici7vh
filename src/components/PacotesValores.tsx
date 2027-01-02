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

interface ItemIa {
  servico: string
  precoPt: string
  precoEn: string
}

const PT = {
  titulo: 'Pacotes',
  subtitulo: 'Cobrança desde o cadastro. Sem fidelidade.',
  lancamento: 'Valores de lançamento',
  porMes: '/mês',
  pacotes: [
    {
      nome: 'Pacote Base',
      precoPt: 'R$ 197',
      precoEn: '$37',
      descricao: 'Para começar a operar com a equipe.',
      itens: [
        'Até 5 usuários',
        '1 unidade',
        '1 módulo',
        'Tráfego incluso: 500 execuções e 1.000 fotos por mês',
        'Meu Dia, rotinas, validades e perdas',
      ],
    },
    {
      nome: 'Pacote Gestão',
      precoPt: 'R$ 397',
      precoEn: '$74',
      descricao: 'Para operações com várias frentes.',
      itens: [
        'Até 15 usuários',
        'Até 3 unidades',
        'Até 3 módulos',
        'Tráfego ampliado de execuções e fotos',
      ],
    },
    {
      nome: 'Pacote Corporativo',
      precoPt: 'R$ 697',
      precoEn: '$130',
      descricao: 'Para a empresa inteira integrada.',
      itens: ['Até 30 usuários', 'Até 10 unidades', 'Módulos à escolha', 'IA incluída'],
    },
  ] as Pacote[],
  iaTitulo: 'IA por uso (Base e Gestão)',
  ia: [
    { servico: 'Leitura de validade', precoPt: 'R$ 0,25', precoEn: '$0.05' },
    { servico: 'Resumo semanal', precoPt: 'R$ 1,50', precoEn: '$0.30' },
    { servico: 'Pergunta ao agente', precoPt: 'R$ 0,50', precoEn: '$0.10' },
    { servico: 'Análise de perdas', precoPt: 'R$ 2,00', precoEn: '$0.40' },
  ] as ItemIa[],
  iaInclusa: 'No Corporativo, a IA está incluída.',
  fecho: 'Cobrança desde o cadastro. Sem fidelidade.',
  crie: 'Crie também suas próprias soluções a partir dos modelos.',
  notaLancamento: 'Valores de lançamento.',
  notaResponsabilidade:
    'Responsabilidade do cliente: os dados inseridos são de responsabilidade de quem os cadastra; o VivaVarejo fornece a ferramenta.',
  notaPix: 'Pagamento via Pix apenas (Brasil).',
}

const EN = {
  titulo: 'Packages',
  subtitulo: 'Billing starts at sign-up. No lock-in.',
  lancamento: 'Launch prices',
  porMes: '/month',
  pacotes: [
    {
      nome: 'Base Package',
      precoPt: 'R$ 197',
      precoEn: '$37',
      descricao: 'To start operating with your team.',
      itens: [
        'Up to 5 users',
        '1 unit',
        '1 module',
        'Traffic included: 500 executions and 1,000 photos per month',
        'My Day, routines, expirations and losses',
      ],
    },
    {
      nome: 'Management Package',
      precoPt: 'R$ 397',
      precoEn: '$74',
      descricao: 'For operations with several fronts.',
      itens: [
        'Up to 15 users',
        'Up to 3 units',
        'Up to 3 modules',
        'Expanded execution and photo traffic',
      ],
    },
    {
      nome: 'Corporate Package',
      precoPt: 'R$ 697',
      precoEn: '$130',
      descricao: 'For the whole company, integrated.',
      itens: ['Up to 30 users', 'Up to 10 units', 'Modules of your choice', 'AI included'],
    },
  ] as Pacote[],
  iaTitulo: 'AI per use (Base and Management)',
  ia: [
    { servico: 'Expiration reading', precoPt: 'R$ 0.25', precoEn: '$0.05' },
    { servico: 'Weekly summary', precoPt: 'R$ 1.50', precoEn: '$0.30' },
    { servico: 'Question to the agent', precoPt: 'R$ 0.50', precoEn: '$0.10' },
    { servico: 'Loss analysis', precoPt: 'R$ 2.00', precoEn: '$0.40' },
  ] as ItemIa[],
  iaInclusa: 'On the Corporate package, AI is included.',
  fecho: 'Billing starts at sign-up. No lock-in.',
  crie: 'You can also build your own solutions from the templates.',
  notaLancamento: 'Launch prices.',
  notaResponsabilidade:
    'Client responsibility: the data entered is the responsibility of whoever registers it; VivaVarejo provides the tool.',
  notaPix: 'Payment via Pix (Brazil). International payment is arranged with VivaVarejo.',
}

export function PacotesValores({ emIngles }: PacotesValoresProps) {
  const s = emIngles ? EN : PT

  return (
    <>
      <div className="text-center space-y-3">
        <p className="text-xs uppercase tracking-[0.3em] text-[#6B7280]">{s.titulo}</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2937] tracking-tight">
          {s.subtitulo}
        </h2>
        <p className="text-xs font-semibold text-[#0F766E]">{s.lancamento}</p>
      </div>

      <ul role="list" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {s.pacotes.map((p) => (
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
            <ul role="list" className="space-y-2 text-sm text-[#1F2937] flex-1">
              {p.itens.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="text-[#0F766E]">
                    •
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <div className="space-y-4 pt-6 border-t-2 border-[#0F766E]/15">
        <h3 className="text-base font-bold text-[#1F2937] tracking-tight">{s.iaTitulo}</h3>
        <ul role="list" className="divide-y divide-[#E5E7EB]">
          {s.ia.map((item) => (
            <li key={item.servico} className="py-3 flex items-baseline justify-between gap-4">
              <span className="text-sm font-medium text-[#1F2937]">{item.servico}</span>
              <span className="text-sm font-bold font-mono text-[#0F766E] shrink-0">
                {emIngles ? item.precoEn : item.precoPt}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-[#6B7280]">{s.iaInclusa}</p>
      </div>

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

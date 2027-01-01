import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Building2,
  User,
  ShoppingBag,
  UtensilsCrossed,
  Pill,
  Sparkles,
  Dog,
  Store,
  Mail,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  CalendarCheck,
  Camera,
  BadgeAlert,
  Users2,
  GitBranch,
  TrendingUp,
  Lock,
  MessageSquare,
  Clock,
  PlayCircle,
  AlertCircle,
  FileText,
  MapPin,
  ListTodo,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/context/AuthContext'
import { TipoPessoaCliente } from '@/types'
import { useContatosAtendimento } from '@/hooks/use-contatos-atendimento'
import { APP_VERSION_LABEL } from '@/lib/version'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { ProtecaoDadosSecao } from '@/components/ProtecaoDadosSecao'
import { LanguageSelector } from '@/components/LanguageSelector'
import { useI18n } from '@/lib/i18n/context'
import { BRL_PRICES, convertBrlToUsd, formatUsd } from '@/lib/monetizacao'

interface SegmentOption {
  id: string
  label: string
  icon: typeof ShoppingBag
  description: string
}

interface ExemploRotina {
  titulo: string
  descricao: string
}

const EXEMPLOS_ROTINAS_POR_SEGMENTO: Record<string, ExemploRotina[]> = {
  Açougue: [
    {
      titulo: 'Temperatura de câmara fria e balcão',
      descricao: 'Aferição matinal e vespertina das câmaras e balcões com registro de conformidade',
    },
    {
      titulo: 'Afiação/higienização de serras e moedores',
      descricao: 'Desmonte, sanitização química e conferência de segurança e afiação das lâminas',
    },
    {
      titulo: 'FIFO e maturação a vácuo',
      descricao:
        'Conferência de primeiro que entra, primeiro que sai e integridade das embalagens a vácuo',
    },
  ],
  Farmácia: [
    {
      titulo: 'Registro de temperatura da geladeira de medicamentos',
      descricao: 'Controle contínuo de termolábeis entre +2°C e +8°C com apontamento obrigatório',
    },
    {
      titulo: 'Auditoria de validade com alerta 90 dias',
      descricao: 'Varredura preventiva de lotes a vencer para evitar perdas e recolhimento prévio',
    },
    {
      titulo: 'Contagem de psicotrópicos SNGPC',
      descricao:
        'Conferência diária do armário restrito com conferência física versus livro/sistema',
    },
  ],
  'Padaria/Confeitaria': [
    {
      titulo: 'Higienização de fornos e masseiras',
      descricao: 'Checklist rigoroso de limpeza pós-forneio e esterilização dos tachos',
    },
    {
      titulo: 'Controle de fermentação e validade de fatiados',
      descricao:
        'Acompanhamento do tempo de câmara de fermentação e etiquetagem padrão de fatiados',
    },
  ],
  'Moda/Confecção': [
    {
      titulo: 'Vitrine e reposição por grade/tamanho',
      descricao:
        'Conferência do padrão visual de manequins e reposição ágil de numerações faltantes',
    },
    {
      titulo: 'Conferência de antifurto em peças de alto valor',
      descricao: 'Inspeção do travamento de sensores magnéticos em casacos, jeans e peças nobres',
    },
  ],
  'Pet Shop': [
    {
      titulo: 'Desinfecção do setor de banho e tosa',
      descricao: 'Higienização e esterilização de lâminas, baias e toalhas entre atendimentos',
    },
    {
      titulo: 'Auditoria de rações a granel',
      descricao: 'Controle de vedação, umidade, data de lote e rodízio FIFO nas caixas de granel',
    },
  ],
  'Restaurante/Alimentação': [
    {
      titulo: 'Etiquetagem e validade de pré-preparados',
      descricao: 'Identificação visual obrigatória com data de manipulação e validade secundária',
    },
    {
      titulo: 'Temperatura de cocção e banho-maria',
      descricao: 'Monitoramento térmico da pista quente acima de 60°C para garantia sanitária',
    },
  ],
  'Supermercado/Mercearia': [
    {
      titulo: 'Ruptura na abertura',
      descricao:
        'Varredura nos corredores principais antes de abrir as portas para reposição de gôndola',
    },
    {
      titulo: 'Validade de laticínios e frios',
      descricao: 'Auditoria de lotes próximos ao vencimento e aplicação do rodízio preventivo',
    },
  ],
}

const EXEMPLO_GENERICO_LOJA: ExemploRotina[] = [
  {
    titulo: 'Checklist de abertura e fechamento de caixa',
    descricao: 'Conferência de fundo de troco, suprimentos e batimento financeiro de encerramento',
  },
  {
    titulo: 'Auditoria de precificação e exposição de loja',
    descricao:
      'Conferência entre etiqueta de gôndola e leitor de código de barras para evitar atrito no caixa',
  },
  {
    titulo: 'Prevenção de quebras e controle de estoque',
    descricao:
      'Contagem rotativa dos itens de maior giro e verificação de itens danificados ou avariados',
  },
]

const SEGMENT_OPTIONS: SegmentOption[] = [
  {
    id: 'Supermercado/Mercearia',
    label: 'Supermercado/Mercearia',
    icon: UtensilsCrossed,
    description: 'Mercados, mercearias e minimercados',
  },
  {
    id: 'Açougue',
    label: 'Açougue / Carnes',
    icon: UtensilsCrossed,
    description: 'Casas de carnes, boutiques de cortes e peixarias',
  },
  {
    id: 'Padaria/Confeitaria',
    label: 'Padaria / Confeitaria',
    icon: Sparkles,
    description: 'Panificação, confeitarias, bistrôs e empórios',
  },
  {
    id: 'Farmácia',
    label: 'Farmácia / Drogaria',
    icon: Pill,
    description: 'Drogarias, farmácias e dermocosméticos',
  },
  {
    id: 'Moda/Confecção',
    label: 'Moda / Confecção',
    icon: ShoppingBag,
    description: 'Lojas de roupas, calçados e acessórios',
  },
  {
    id: 'Pet Shop',
    label: 'Pet Shop / Veterinária',
    icon: Dog,
    description: 'Pet shops, clínicas, rações e banho & tosa',
  },
  {
    id: 'Restaurante/Alimentação',
    label: 'Restaurante / Alimentação',
    icon: UtensilsCrossed,
    description: 'Restaurantes, lanchonetes e alimentação fora do lar',
  },
  {
    id: 'Outro',
    label: 'Outro Segmento',
    icon: Store,
    description: 'Materiais de construção, óticas, eletrônicos ou outros',
  },
]

export default function BemVindo() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t, locale } = useI18n()
  const { contatos } = useContatosAtendimento()

  // Detecta se o visitante é o Gestor Geral (Dfarias — perfil 'admin' ou email dfarias53@gmail.com)
  const authRecord =
    pb.authStore.isValid && pb.authStore.record
      ? (pb.authStore.record as { email?: string; perfil?: string })
      : null
  const currentUserEmail = user?.email || authRecord?.email || ''
  const currentUserPerfil = user?.perfil || authRecord?.perfil || ''
  const isGestorGeral =
    currentUserPerfil === 'admin' || currentUserEmail.toLowerCase() === 'dfarias53@gmail.com'

  // Modal de Proteção de Dados
  const [modalProtecaoOpen, setModalProtecaoOpen] = useState(false)

  // Funil de interesse em 2 passos
  const [tipoPessoa, setTipoPessoa] = useState<TipoPessoaCliente | null>(null)
  const [segmento, setSegmento] = useState<string | null>(null)
  const [outroSegmento, setOutroSegmento] = useState('')

  const isStep1Complete = tipoPessoa !== null
  const isStep2Complete =
    segmento !== null && (segmento !== 'Outro' || outroSegmento.trim().length > 0)
  const canContinue = isStep1Complete && isStep2Complete

  const handleContinue = () => {
    if (!canContinue) return
    const finalSegmento = segmento === 'Outro' ? outroSegmento.trim() || 'Outro' : segmento
    const params = new URLSearchParams()
    if (tipoPessoa) {
      params.set('tipo', tipoPessoa)
      params.set('perfil', tipoPessoa === 'PJ' ? 'rede' : 'gerente')
    }
    if (finalSegmento) params.set('segmento', finalSegmento)

    navigate(`/signup?${params.toString()}`, {
      state: {
        tipoPessoa,
        profileType: tipoPessoa === 'PJ' ? 'rede' : 'gerente',
        segmento: finalSegmento,
      },
    })
  }

  const handleScrollToInterest = () => {
    const el = document.getElementById('opcao-interesse')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  // Versão EN: preços em dólar arredondados p/ cima (convertBrlToUsd); PT mantém R$
  const emIngles = locale === 'en'
  const usd = (brl: number) => formatUsd(convertBrlToUsd(brl))
  const valorExpUsuarios = emIngles
    ? `+${usd(BRL_PRICES.usuario)}/month per user`
    : '+R$ 9/mês por usuário'
  const valorExpLojas = emIngles
    ? `+${usd(BRL_PRICES.loja)}/month per store`
    : '+R$ 19/mês por loja'
  const valorExpModulos = emIngles
    ? `from ${usd(BRL_PRICES.modulo)}/month per module`
    : 'a partir de R$ 29/mês por módulo'
  const valorExpRegistros = emIngles
    ? `+${usd(BRL_PRICES.registros500)}/month per 500`
    : '+R$ 15/mês por 500'
  const valorExpFotos = emIngles
    ? `+${usd(BRL_PRICES.fotos2gb)}/month per 2 GB`
    : '+R$ 9/mês por 2 GB'
  const valorPrecoValidade = emIngles ? usd(0.25) : 'R$ 0,25'
  const valorPrecoResumo = emIngles ? usd(1.5) : 'R$ 1,50'
  const valorPrecoAgente = emIngles ? usd(0.5) : 'R$ 0,50'
  const valorPrecoPerdas = emIngles ? usd(2) : 'R$ 2,00'

  return (
    <div className="min-h-dvh bg-[#F7F7F5] text-[#1F2937] flex flex-col font-sans">
      {/* Header sóbrio: apenas marca à esquerda e botão Entrar à direita com seletor de idioma */}
      <header className="sticky top-0 z-40 w-full bg-[#F7F7F5]/95 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="text-sm font-bold tracking-[0.18em] uppercase text-[#1F2937] leading-tight">
              {t.common.appName}
            </span>
          </Link>

          {/* Área de Ações: Seletor de Idioma lado a lado com Entrar */}
          <nav className="flex items-center gap-2 sm:gap-3 text-xs font-medium">
            <LanguageSelector />
            {!isGestorGeral && (
              <Link
                to="/login"
                className="px-4 py-1.5 bg-[#1F2937] hover:bg-[#0F766E] text-[#F7F7F5] rounded-full transition-colors font-semibold"
              >
                {t.common.login}
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full">
        {/* HERO: Da prioridade à execução (com mockup real da tela Meu Dia à direita) */}
        <section className="pt-16 pb-20 sm:pt-24 sm:pb-24 px-4 sm:px-8 border-b border-[#E5E7EB] bg-[#F7F7F5]">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
              {/* Coluna Esquerda: Texto do Hero enxuto + CTAs */}
              <div className="lg:col-span-6 space-y-6 text-left">
                <div className="space-y-4">
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#1F2937] tracking-tight leading-[1.08]">
                    {t.landing.heroTitle}
                  </h1>
                  <p className="text-xl sm:text-2xl font-semibold text-[#0F766E] leading-snug">
                    {t.landing.heroSubtitle}
                  </p>
                  <p className="text-base text-[#4B5563] leading-relaxed max-w-lg">
                    {t.landing.heroParagraph}
                  </p>
                </div>

                {/* CTA comercial (ocultado para o Gestor Geral) */}
                {!isGestorGeral && (
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center">
                      <Link
                        to="/previa"
                        className="px-7 py-3 bg-[#1F2937] hover:bg-[#0F766E] text-[#F7F7F5] font-semibold text-sm rounded-full shadow-xs transition-colors inline-flex items-center justify-center gap-2 text-center"
                      >
                        <span>{t.landing.btnSeePlatform}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>

                    {/* Frase de apoio sob o botão */}
                    <p className="text-xs text-[#6B7280]">{t.landing.heroTargetAudience}</p>
                  </div>
                )}
              </div>

              {/* Coluna Direita: Representação REAL do sistema ("Meu Dia") em HTML/CSS nativo */}
              <div className="lg:col-span-6 w-full">
                <div className="rounded-2xl border border-[#E5E7EB] bg-white shadow-sm overflow-hidden">
                  {/* Barra da janela / identificação */}
                  <div className="bg-white text-[#1F2937] px-4 py-3 flex items-center justify-between border-b border-[#E5E7EB]">
                    <span className="text-xs font-semibold tracking-widest uppercase">
                      {t.common.appName} • {t.landing.previewScreenName}
                    </span>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#0F766E]">
                      {t.landing.previewLiveBadge}
                    </span>
                  </div>

                  {/* Sub-header da tela Meu Dia */}
                  <div className="p-4 bg-[#F7F7F5] border-b border-[#E5E7EB] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#1F2937] text-[#F7F7F5] flex items-center justify-center font-bold text-xs">
                        VV
                      </div>
                      <div>
                        <div className="font-bold text-[#1F2937] leading-tight">
                          {t.landing.previewStoreName}
                        </div>
                        <div className="text-[10px] text-[#6B7280] leading-tight">
                          {t.landing.previewSupplierText}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#0F766E]">
                      {t.landing.previewProgressText}
                    </span>
                  </div>

                  {/* Conteúdo fiel ao MeuDia.tsx */}
                  <div className="p-4 space-y-3 bg-[#F7F7F5]">
                    {/* Card 1: Próxima Visita */}
                    <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-2xs overflow-hidden">
                      <div className="px-3.5 py-2 text-[#1F2937] flex items-center justify-between border-b border-[#E5E7EB]">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
                          <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                          <span>{t.landing.previewNextVisitTitle}</span>
                        </div>
                        <span className="text-[10px] font-semibold text-[#6B7280]">
                          {t.landing.previewCheckinBadge}
                        </span>
                      </div>
                      <div className="p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#1F2937]">
                            {t.landing.previewStoreName}
                          </span>
                          <span className="text-[11px] font-bold font-mono text-[#0F766E] flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {t.landing.previewTimeText}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-[#4B5563]">
                          <span>{t.landing.previewTaskCount}</span>
                          <span>•</span>
                          <span className="font-semibold text-[#0F766E]">
                            {t.landing.previewPriorityCount}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card 2: Motor Faça Agora */}
                    <div className="p-3.5 rounded-xl border-l-2 border-l-[#0F766E] bg-white space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F766E]">
                          {t.landing.previewDoNowTitle}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-[#1F2937]">
                          08:30
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#1F2937] leading-snug">
                        {t.landing.previewDoNowTask}
                      </div>
                      <p className="text-[11px] text-[#4B5563] leading-tight">
                        {t.landing.previewDoNowDesc}
                      </p>
                      <div className="pt-1.5 flex items-center justify-between border-t border-[#E5E7EB] text-[10px]">
                        <span className="text-[#6B7280]">{t.landing.previewDoNowOwner}</span>
                        <span className="text-[#0F766E] font-semibold inline-flex items-center gap-1">
                          <PlayCircle className="w-3 h-3" />
                          {t.landing.previewDoNowAction}
                        </span>
                      </div>
                    </div>

                    {/* Card 3: Depois */}
                    <div className="p-3 rounded-xl border border-[#E5E7EB] bg-white flex items-center justify-between text-xs">
                      <div className="space-y-0.5 min-w-0 pr-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                          {t.landing.previewLaterTitle}
                        </div>
                        <div className="text-xs font-semibold text-[#1F2937] truncate">
                          {t.landing.previewLaterTask}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#0F766E] shrink-0">→</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. NOVA SEÇÃO DA DOR: O desafio não é apenas identificar... */}
        <section className="py-20 sm:py-28 px-4 sm:px-8 bg-white border-b border-[#E5E7EB]">
          <div className="max-w-4xl mx-auto space-y-12">
            <div className="text-center space-y-4 max-w-3xl mx-auto">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1F2937] tracking-tight leading-tight">
                {t.landing.painSectionTitle}
              </h2>
              <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed">
                {t.landing.painSectionParagraph}
              </p>
            </div>

            {/* 4 situações: uma frase por vez, sem cor de fundo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                <p className="text-sm font-semibold text-[#1F2937] leading-snug">
                  {t.landing.pain1Title}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <ListTodo className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                <p className="text-sm font-semibold text-[#1F2937] leading-snug">
                  {t.landing.pain2Title}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Users2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                <p className="text-sm font-semibold text-[#1F2937] leading-snug">
                  {t.landing.pain3Title}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                <p className="text-sm font-semibold text-[#1F2937] leading-snug">
                  {t.landing.pain4Title}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. SEÇÃO MÓDULOS INTEGRADOS: 6 módulos como lista tipográfica */}
        <section className="py-20 sm:py-28 px-4 sm:px-8 bg-[#F7F7F5] border-b border-[#E5E7EB]">
          <div className="max-w-4xl mx-auto space-y-10">
            <div className="text-center">
              <p className="text-xs uppercase tracking-[0.3em] text-[#6B7280]">
                {t.landing.modulesTag}
              </p>
            </div>

            {/* Linha fina de fluxo conectando os 4 passos */}
            <div className="flex items-center justify-center">
              <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-sm font-semibold text-[#1F2937]">
                <span className="text-[#0F766E]">{t.landing.flowStep1}</span>
                <span className="text-gray-300 font-normal">→</span>
                <span className="text-[#0F766E]">{t.landing.flowStep2}</span>
                <span className="text-gray-300 font-normal">→</span>
                <span className="text-[#0F766E]">{t.landing.flowStep3}</span>
                <span className="text-gray-300 font-normal">→</span>
                <span className="text-[#0F766E]">{t.landing.flowStep4}</span>
              </div>
            </div>

            <ul role="list" className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
              {(
                [
                  [CalendarCheck, t.landing.mod1Title],
                  [Camera, t.landing.mod2Title],
                  [BadgeAlert, t.landing.mod3Title],
                  [TrendingUp, t.landing.mod4Title],
                  [Users2, t.landing.mod5Title],
                  [GitBranch, t.landing.mod6Title],
                ] as const
              ).map(([Icon, label]) => (
                <li key={label} className="flex items-center gap-3 border-b border-[#E5E7EB] pb-5">
                  <Icon className="w-5 h-5 text-[#0F766E] shrink-0" aria-hidden="true" />
                  <span className="text-base font-semibold text-[#1F2937]">{label}</span>
                </li>
              ))}
            </ul>

            {/* Linha discreta de cross-industry */}
            <p className="text-center text-xs text-[#6B7280] italic">
              {t.landing.crossIndustryNote}
            </p>
          </div>
        </section>

        {/* 8. CAIXA DE VALORES: espaço + IA por uso (informativa, sem checkout) */}
        <section className="py-20 sm:py-28 px-4 sm:px-8 bg-white border-b border-[#E5E7EB]">
          <div className="max-w-4xl mx-auto">
            <div className="bg-[#F7F7F5] border border-[#E5E7EB] rounded-2xl p-6 sm:p-10 space-y-10">
              {/* Cabeçalho da seção */}
              <div className="text-center space-y-3">
                <p className="text-xs uppercase tracking-[0.3em] text-[#6B7280]">
                  {t.landing.valoresTitle}
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2937] tracking-tight">
                  {t.landing.valoresSpaceTitle}
                </h2>
              </div>

              {/* Parte 1 — Tabela de Espaço */}
              <div className="overflow-x-auto">
                <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563] mb-3">
                  {t.landing.valoresSpaceTitle}
                </p>
                <table className="w-full text-sm min-w-[480px]">
                  <caption className="sr-only">{t.landing.valoresSpaceTitle}</caption>
                  <thead>
                    <tr className="border-b border-[#E5E7EB] text-left">
                      <th
                        scope="col"
                        className="py-3 pr-4 text-xs font-bold uppercase tracking-wider text-[#6B7280]"
                      >
                        {t.landing.valoresColItem}
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-[#6B7280]"
                      >
                        {t.landing.valoresColFree}
                      </th>
                      <th
                        scope="col"
                        className="py-3 pl-4 text-xs font-bold uppercase tracking-wider text-[#0F766E]"
                      >
                        {t.landing.valoresColExpansion}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-[#1F2937]">
                    {(
                      [
                        [t.landing.valoresItemUsuarios, '2', valorExpUsuarios],
                        [t.landing.valoresItemLojas, '1', valorExpLojas],
                        [
                          t.landing.valoresItemModulos,
                          t.landing.valoresFreeModulos,
                          valorExpModulos,
                        ],
                        [t.landing.valoresItemRegistros, '50', valorExpRegistros],
                        [t.landing.valoresItemFotos, '200', valorExpFotos],
                      ] as const
                    ).map(([item, gratis, expansao]) => (
                      <tr key={item} className="border-b border-[#E5E7EB] last:border-0">
                        <th
                          scope="row"
                          className="py-3.5 pr-4 text-left font-semibold text-[#1F2937] whitespace-nowrap"
                        >
                          {item}
                        </th>
                        <td className="py-3.5 px-4 font-semibold text-[#1F2937] whitespace-nowrap">
                          {gratis}
                        </td>
                        <td className="py-3.5 pl-4 font-semibold text-[#0F766E] whitespace-nowrap">
                          {expansao}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Parte 2 — IA por uso */}
              <div className="space-y-4 pt-6 border-t-2 border-[#0F766E]/15">
                <h3 className="text-base font-bold text-[#1F2937] tracking-tight">
                  {t.landing.valoresAiTitle}
                </h3>
                <ul role="list" className="divide-y divide-[#E5E7EB]">
                  {(
                    [
                      [t.landing.valoresAiValidade, valorPrecoValidade],
                      [t.landing.valoresAiResumo, valorPrecoResumo],
                      [t.landing.valoresAiAgente, valorPrecoAgente],
                      [t.landing.valoresAiPerdas, valorPrecoPerdas],
                    ] as const
                  ).map(([servico, preco]) => (
                    <li key={servico} className="py-3 flex items-baseline justify-between gap-4">
                      <span className="text-sm font-medium text-[#1F2937]">{servico}</span>
                      <span className="text-sm font-bold font-mono text-[#0F766E] shrink-0">
                        {preco}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Linha de fecho */}
              <p className="text-sm font-semibold text-[#0F766E] leading-relaxed">
                {t.landing.valoresFecho}
              </p>
              <p className="text-sm font-medium text-[#0F766E] leading-relaxed">
                {t.landing.valoresCrieSolucoes}
              </p>

              {/* Notas finas */}
              <div className="space-y-2 pt-6 border-t border-[#E5E7EB]">
                <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
                  {t.landing.valoresNote1}
                </p>
                <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
                  {t.landing.valoresNote2}
                </p>
                <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
                  {t.landing.valoresNote3}
                </p>
                <p className="text-[11px] text-[#6B7280] font-medium leading-relaxed pt-1">
                  {emIngles ? t.common.valoresNotaEn : t.common.valoresNotaPix}
                </p>
              </div>

              {/* Links discretos para Termos e Privacidade */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-6 border-t border-[#E5E7EB] text-xs">
                <Link
                  to="/termos"
                  className="text-[#6B7280] hover:text-[#0F766E] font-medium transition-colors underline decoration-dotted underline-offset-4"
                >
                  {t.landing.footerTermsOfUse}
                </Link>
                <span className="text-gray-300 leading-none" aria-hidden="true">
                  •
                </span>
                <Link
                  to="/privacidade"
                  className="text-[#6B7280] hover:text-[#0F766E] font-medium transition-colors underline decoration-dotted underline-offset-4"
                >
                  {t.landing.footerPrivacyPolicy}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Funil de interesse em 2 passos: PF/PJ e Segmento (ocultado para o Gestor Geral) */}
        {!isGestorGeral && (
          <section id="opcao-interesse" className="py-20 sm:py-28 px-4 sm:px-8 bg-[#F7F7F5]">
            <div className="max-w-4xl mx-auto">
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-10 shadow-xs space-y-8">
                {/* Cabeçalho do Funil */}
                <div className="border-b border-[#E5E7EB] pb-5 space-y-2">
                  <p className="text-xs uppercase tracking-[0.3em] text-[#0F766E]">
                    {t.landing.funnelTag} •{' '}
                    {isStep1Complete ? t.landing.funnelStep2Label : t.landing.funnelStep1Label}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2937] tracking-tight">
                    {t.landing.funnelTitle}
                  </h2>
                  <p className="text-sm text-[#4B5563] leading-relaxed">{t.landing.funnelDesc}</p>
                </div>

                {/* Passo 1: PF ou PJ */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1F2937] flex items-center gap-2">
                      <span
                        className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                          isStep1Complete
                            ? 'bg-[#1F2937] text-[#F7F7F5]'
                            : 'bg-gray-200 text-[#4B5563]'
                        }`}
                      >
                        1
                      </span>
                      <span>{t.landing.funnelStep1Title}</span>
                    </p>
                    {tipoPessoa && (
                      <span className="text-xs font-medium text-[#1F2937] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" />
                        {tipoPessoa === 'PJ' ? t.landing.funnelPjTitle : t.landing.funnelPfTitle}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Cartão PJ */}
                    <button
                      type="button"
                      onClick={() => setTipoPessoa('PJ')}
                      aria-pressed={tipoPessoa === 'PJ'}
                      className={`p-5 rounded-xl border text-left transition-colors ${
                        tipoPessoa === 'PJ'
                          ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20'
                          : 'border-[#E5E7EB] hover:border-[#0F766E]/50'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <Building2 className="w-5 h-5 text-[#0F766E]" />
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border border-[#E5E7EB] text-[#4B5563]">
                          CNPJ
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[#1F2937]">
                        {t.landing.funnelPjTitle}
                      </div>
                      <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                        {t.landing.funnelPjDesc}
                      </p>
                    </button>

                    {/* Cartão PF */}
                    <button
                      type="button"
                      onClick={() => setTipoPessoa('PF')}
                      aria-pressed={tipoPessoa === 'PF'}
                      className={`p-5 rounded-xl border text-left transition-colors ${
                        tipoPessoa === 'PF'
                          ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20'
                          : 'border-[#E5E7EB] hover:border-[#0F766E]/50'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <User className="w-5 h-5 text-[#0F766E]" />
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border border-[#E5E7EB] text-[#4B5563]">
                          PF / MEI
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[#1F2937]">
                        {t.landing.funnelPfTitle}
                      </div>
                      <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                        {t.landing.funnelPfDesc}
                      </p>
                    </button>
                  </div>
                </div>

                {/* Passo 2: Segmento */}
                {isStep1Complete && (
                  <div className="space-y-3 pt-6 border-t border-[#E5E7EB]">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#1F2937] flex items-center gap-2">
                        <span
                          className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                            isStep2Complete
                              ? 'bg-[#1F2937] text-[#F7F7F5]'
                              : 'bg-gray-200 text-[#4B5563]'
                          }`}
                        >
                          2
                        </span>
                        <span>{t.landing.funnelStep2Title}</span>
                      </p>
                      {segmento && (
                        <span className="text-xs font-medium text-[#1F2937] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" />
                          {segmento === 'Outro' && outroSegmento ? outroSegmento : segmento}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {SEGMENT_OPTIONS.map((seg) => {
                        const Icon = seg.icon
                        const isSelected = segmento === seg.id
                        return (
                          <button
                            key={seg.id}
                            type="button"
                            onClick={() => setSegmento(seg.id)}
                            aria-pressed={isSelected}
                            className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between ${
                              isSelected
                                ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20'
                                : 'border-[#E5E7EB] hover:border-[#0F766E]/50'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <Icon
                                className={`w-4 h-4 shrink-0 ${
                                  isSelected ? 'text-[#0F766E]' : 'text-[#6B7280]'
                                }`}
                                aria-hidden="true"
                              />
                              {isSelected && (
                                <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" />
                              )}
                            </div>
                            <div>
                              <div
                                className={`text-xs font-bold leading-tight ${
                                  isSelected ? 'text-[#0F766E]' : 'text-[#1F2937]'
                                }`}
                              >
                                {seg.label}
                              </div>
                              <p className="text-[10px] text-[#6B7280] mt-1 line-clamp-2">
                                {seg.description}
                              </p>
                            </div>
                          </button>
                        )
                      })}
                    </div>

                    {segmento === 'Outro' && (
                      <div className="pt-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2937] mb-1">
                          {t.landing.funnelSpecifySegment}
                        </label>
                        <input
                          type="text"
                          value={outroSegmento}
                          onChange={(e) => setOutroSegmento(e.target.value)}
                          placeholder={t.landing.funnelSpecifyPlaceholder}
                          className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] focus:border-[#0F766E] rounded-xl outline-none focus:ring-2 focus:ring-[#0F766E]/20 text-[#1F2937]"
                        />
                      </div>
                    )}

                    {/* Exemplos de rotinas */}
                    {segmento && (
                      <div className="mt-3.5 space-y-3">
                        <p className="text-xs font-bold text-[#1F2937]">
                          {t.landing.funnelRoutineExamples}{' '}
                          {SEGMENT_OPTIONS.find((s) => s.id === segmento)?.label || segmento}:
                        </p>
                        <ul role="list" className="space-y-0">
                          {(EXEMPLOS_ROTINAS_POR_SEGMENTO[segmento] || EXEMPLO_GENERICO_LOJA).map(
                            (ex, idx) => (
                              <li
                                key={idx}
                                className="py-3 border-b border-[#E5E7EB] last:border-0"
                              >
                                <div className="text-sm font-semibold text-[#1F2937] leading-snug">
                                  {ex.titulo}
                                </div>
                                <div className="text-xs text-[#6B7280] mt-0.5 leading-normal">
                                  {ex.descricao}
                                </div>
                              </li>
                            ),
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Botões de Ação */}
                <div className="pt-6 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-xs text-[#4B5563]">
                    {!isStep1Complete ? (
                      <span>{t.landing.funnelPromptStep1}</span>
                    ) : !isStep2Complete ? (
                      <span>{t.landing.funnelPromptStep2}</span>
                    ) : (
                      <span className="text-[#1F2937] font-semibold inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
                        {t.landing.funnelPromptReady}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <Link
                      to="/previa"
                      className="w-full sm:w-auto px-4 py-2.5 bg-white hover:bg-gray-50 border border-[#E5E7EB] hover:border-[#0F766E] text-[#1F2937] text-xs font-semibold rounded-full transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <span>{t.landing.btnSeePlatform}</span>
                    </Link>

                    <button
                      type="button"
                      onClick={handleContinue}
                      disabled={!canContinue}
                      className="w-full sm:w-auto px-6 py-2.5 bg-[#1F2937] hover:bg-[#0F766E] text-[#F7F7F5] font-semibold text-xs sm:text-sm rounded-full shadow-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                    >
                      <span>
                        {canContinue ? t.landing.funnelBtnCreateAccount : t.landing.btnContinue}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Rodapé sóbrio */}
      <footer className="w-full border-t border-[#E5E7EB] bg-white py-8 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-6">
          {/* Linha superior: Marca e links */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#1F2937] tracking-[0.18em] uppercase">
                {t.common.appName}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6B7280]">
              {!isGestorGeral && (
                <>
                  <Link to="/login" className="hover:text-[#0F766E] font-medium transition-colors">
                    {t.landing.footerAlreadyHaveAccount}
                  </Link>
                  <span className="text-gray-300 leading-none">•</span>
                </>
              )}
              <Link
                to="/privacidade"
                className="hover:text-[#0F766E] font-medium transition-colors"
              >
                {t.landing.footerPrivacyPolicy}
              </Link>
              <span className="text-gray-300 leading-none">•</span>
              <Link to="/termos" className="hover:text-[#0F766E] font-medium transition-colors">
                {t.landing.footerTermsOfUse}
              </Link>
            </div>
          </div>

          {/* Acionador discreto: Sobre proteção */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 py-1 text-xs text-[#6B7280]">
            <button
              type="button"
              onClick={() => setModalProtecaoOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] hover:text-[#0F766E] transition-colors group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded"
            >
              <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
              <span className="underline decoration-dotted underline-offset-4 group-hover:decoration-solid">
                {t.landing.footerAboutProtection}
              </span>
            </button>
            <span className="text-[11px] text-[#9CA3AF] inline-flex items-center gap-1">
              <Lock className="w-3 h-3 text-[#9CA3AF] shrink-0" />
              <span>{t.landing.footerSecurityNote}</span>
            </span>
          </div>

          {/* Diálogo / Modal com os 6 pilares de proteção de dados */}
          <Dialog open={modalProtecaoOpen} onOpenChange={setModalProtecaoOpen}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-6 sm:p-8">
              <DialogHeader className="space-y-1">
                <DialogTitle className="text-xl font-bold text-[#1F2937] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0F766E]" />
                  {t.landing.protectionModalTitle}
                </DialogTitle>
                <DialogDescription className="text-xs text-[#6B7280]">
                  {t.landing.protectionModalDesc}
                </DialogDescription>
              </DialogHeader>

              <div className="pt-2">
                <ProtecaoDadosSecao />
              </div>
            </DialogContent>
          </Dialog>

          {/* Linha de contato e redes sociais com alinhamento rigoroso */}
          <div className="pt-4 border-t border-[#E5E7EB] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 text-xs text-[#6B7280]">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] shrink-0 mr-0.5">
                {t.landing.footerConnect}
              </span>

              {/* WhatsApp */}
              <a
                href={
                  contatos.whatsappRaw
                    ? `https://wa.me/${contatos.whatsappRaw}?text=${encodeURIComponent(
                        'Olá! Estou navegando na página do VivaVarejo e gostaria de tirar dúvidas.',
                      )}`
                    : 'https://wa.me/5548991817542?text=Ol%C3%A1!%20Estou%20navegando%20na%20p%C3%A1gina%20do%20VivaVarejo%20e%20gostaria%20de%20tirar%20d%C3%BAvidas.'
                }
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp VivaVarejo"
                className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-full border border-[#E5E7EB] bg-white text-[#374151] hover:text-[#0F766E] hover:border-[#0F766E] transition-colors leading-none"
              >
                <svg
                  className="w-3.5 h-3.5 fill-current shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.63C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2M12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.99 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67M9.04 7.42C8.87 7.42 8.61 7.48 8.38 7.73C8.16 7.97 7.54 8.55 7.54 9.72C7.54 10.89 8.39 12.02 8.51 12.18C8.63 12.34 10.15 14.75 12.53 15.72C14.51 16.53 14.91 16.37 15.34 16.33C15.77 16.29 16.73 15.76 16.93 15.2C17.13 14.64 17.13 14.16 17.07 14.06C17.01 13.96 16.85 13.9 16.6 13.78C16.35 13.66 15.12 13.05 14.89 12.97C14.66 12.89 14.5 12.85 14.33 13.09C14.16 13.33 13.69 13.9 13.55 14.06C13.41 14.22 13.26 14.24 13.02 14.12C12.77 14 11.98 13.74 11.04 12.9C10.31 12.25 9.82 11.45 9.68 11.2C9.54 10.96 9.66 10.83 9.78 10.71C9.9 10.6 10.04 10.42 10.17 10.27C10.3 10.12 10.34 10.02 10.42 9.85C10.5 9.69 10.46 9.55 10.4 9.42C10.34 9.3 9.87 8.14 9.67 7.66C9.48 7.19 9.28 7.25 9.13 7.24C9 7.24 8.87 7.42 9.04 7.42Z" />
                </svg>
                <span className="font-medium text-xs leading-none">WhatsApp</span>
              </a>
            </div>

            {/* E-mail de dúvidas */}
            <div className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#E5E7EB] bg-white leading-none shrink-0 self-start md:self-auto">
              <Mail className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
              <span className="text-[#6B7280] text-xs leading-none">
                {t.landing.footerQuestions}
              </span>
              {(() => {
                const emailExibido =
                  contatos.email && contatos.email.toLowerCase() !== 'dfarias53@gmail.com'
                    ? contatos.email
                    : 'contato@vivavarejo.com.br'
                return (
                  <a
                    href={`mailto:${emailExibido}`}
                    className="font-medium text-xs text-[#1F2937] hover:text-[#0F766E] underline underline-offset-2 transition-colors leading-none"
                  >
                    {emailExibido}
                  </a>
                )
              })()}
            </div>
          </div>

          {/* Linha de copyright e versão */}
          <div className="pt-3 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#6B7280]">
            <div className="flex items-center gap-2">
              <span>
                © {new Date().getFullYear()} VivaVarejo. {t.common.allRightsReserved}
              </span>
              <span className="font-mono font-bold text-[#0F766E] text-[10px]">
                {APP_VERSION_LABEL}
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

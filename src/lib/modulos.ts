// Módulos do VivaVarejo — ids, nomes e rotas.
// Usado no cadastro (escolha de módulos), no gate de menu (Layout / BottomNavMobile)
// e no PlanoContext para calcular quantos módulos a conta tem ativos.

export type ModuloId = 'agenda' | 'execucao' | 'validades' | 'perdas' | 'promotores' | 'planos_acao'

/** Pacotes comerciais do VivaVarejo (Base / Gestão / Corporativo). */
export type PacoteId = 'base' | 'gestao' | 'corporativo'

export interface ModuloInfo {
  id: ModuloId
  /** Chave de tradução (t.modulos.*) */
  chaveNome: string
  /** Chave de descrição curta (t.modulos.*) */
  chaveDesc: string
  /** Rota principal do módulo */
  rota: string
}

export const MODULOS_DISPONIVEIS: ModuloInfo[] = [
  { id: 'agenda', chaveNome: 'agendaMeuDia', chaveDesc: 'agendaMeuDiaDesc', rota: '/agenda' },
  {
    id: 'execucao',
    chaveNome: 'execucaoFoto',
    chaveDesc: 'execucaoFotoDesc',
    rota: '/rotinas',
  },
  { id: 'validades', chaveNome: 'validades', chaveDesc: 'validadesDesc', rota: '/validades' },
  { id: 'perdas', chaveNome: 'perdas', chaveDesc: 'perdasDesc', rota: '/perdas' },
  { id: 'promotores', chaveNome: 'promotores', chaveDesc: 'promotoresDesc', rota: '/promotores' },
  {
    id: 'planos_acao',
    chaveNome: 'planosAcao',
    chaveDesc: 'planosAcaoDesc',
    rota: '/planos-acao',
  },
]

const IDS_VALIDOS = new Set(MODULOS_DISPONIVEIS.map((m) => m.id))

/** Normaliza o valor vindo do banco (JSON array) para uma lista de ids válidos. */
export function normalizarModulosAtivos(valor: unknown): ModuloId[] {
  if (!Array.isArray(valor)) return []
  return valor.filter((v): v is ModuloId => typeof v === 'string' && IDS_VALIDOS.has(v as ModuloId))
}

/**
 * Módulo padrão quando a conta não escolheu nada (contas antigas):
 * Agenda & Meu Dia — é o coração do app (Meu Dia / Agenda).
 */
export const MODULO_PADRAO: ModuloId = 'agenda'

/** Módulos efetivamente ativos: os escolhidos; se vazio, cai no padrão. */
export function modulosEfetivos(valor: unknown): ModuloId[] {
  const lista = normalizarModulosAtivos(valor)
  return lista.length > 0 ? lista : [MODULO_PADRAO]
}

export function moduloAtivo(valor: unknown, id: ModuloId): boolean {
  return modulosEfetivos(valor).includes(id)
}

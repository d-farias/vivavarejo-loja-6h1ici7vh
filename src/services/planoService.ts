import pb from '@/lib/pocketbase/client'
import { MODULO_PADRAO } from '@/lib/modulos'

// Tipos e limites de plano do modelo "Espaço + Créditos" (Pix manual — Opção B).

export interface PlanoLimites {
  id: string
  cliente: string
  max_usuarios: number
  max_lojas: number
  max_modulos: number
  max_registros: number
  max_fotos: number
  /** Ids dos módulos escolhidos no cadastro (JSON array). */
  modulos_escolhidos?: string[] | null
  /** Pacote assinado: base | gestao | corporativo. */
  pacote?: 'base' | 'gestao' | 'corporativo' | null
  created?: string
  updated?: string
}

export interface SolicitacaoPix {
  id: string
  cliente: string
  usuario?: string
  usuario_nome?: string
  usuario_email?: string
  item: string
  descricao?: string
  valor_brl?: number
  status: 'pendente' | 'liberada' | 'recusada'
  created?: string
  updated?: string
  expand?: {
    cliente?: { nome?: string }
    usuario?: { name?: string; email?: string }
  }
}

/** Limite inicial (conta nova, pacote Base): 1 módulo incluso. */
export const LIMITE_INICIAL: Omit<PlanoLimites, 'id' | 'cliente'> = {
  max_usuarios: 5,
  max_lojas: 1,
  max_modulos: 1,
  max_registros: 50,
  max_fotos: 200,
  pacote: 'base',
  modulos_escolhidos: [MODULO_PADRAO],
}

/** Pacotes do modelo "Espaço + Créditos" (entrada simbólica) — Base R$39, Gestão R$59, Corporativo R$79. */
export const PACOTES_PRECOS: Record<
  'base' | 'gestao' | 'corporativo',
  {
    precoBrl: number
    maxUsuarios: number
    maxLojas: number
    maxModulos: number
    maxRegistros: number
    maxFotos: number
  }
> = {
  base: {
    precoBrl: 39,
    maxUsuarios: 5,
    maxLojas: 1,
    maxModulos: 1,
    maxRegistros: 100,
    maxFotos: 500,
  },
  gestao: {
    precoBrl: 59,
    maxUsuarios: 15,
    maxLojas: 3,
    maxModulos: 3,
    maxRegistros: 500,
    maxFotos: 2000,
  },
  corporativo: {
    precoBrl: 79,
    maxUsuarios: 30,
    maxLojas: 10,
    maxModulos: 6,
    maxRegistros: 2000,
    maxFotos: 10000,
  },
}

/** Busca os limites de plano do cliente (sem criar registro). */
export async function getPlanoLimites(clienteId: string): Promise<PlanoLimites | null> {
  if (!clienteId) return null
  const lista = await pb.collection('plan_limits').getList<PlanoLimites>(1, 1, {
    filter: `cliente = "${clienteId}"`,
  })
  return lista.items[0] ?? null
}

/** Aplica (cria ou atualiza) os limites de plano de um cliente. */
export async function aplicarLimite(
  clienteId: string,
  dados: Partial<Omit<PlanoLimites, 'id' | 'cliente'>>,
): Promise<PlanoLimites> {
  const existente = await getPlanoLimites(clienteId)
  if (existente) {
    return await pb.collection('plan_limits').update<PlanoLimites>(existente.id, {
      ...dados,
    })
  }
  return await pb.collection('plan_limits').create<PlanoLimites>({
    cliente: clienteId,
    ...dados,
  })
}

/** Cria uma solicitação de liberação Pix ("Já paguei"). */
export async function criarSolicitacaoPix(
  clienteId: string,
  item: string,
  descricao: string,
  valorBrl?: number,
  usuario?: { id: string; nome?: string; email?: string },
): Promise<SolicitacaoPix> {
  return await pb.collection('liberacoes_pix').create<SolicitacaoPix>({
    cliente: clienteId,
    // Identificação do solicitante (relation + cópias denormalizadas para o painel admin)
    ...(usuario?.id ? { usuario: usuario.id } : {}),
    usuario_nome: usuario?.nome || usuario?.email || '',
    usuario_email: usuario?.email || '',
    item,
    descricao,
    valor_brl: valorBrl,
    status: 'pendente',
  })
}

/** Lista as solicitações Pix de um cliente (para o painel admin). */
export async function listarSolicitacoesPix(): Promise<SolicitacaoPix[]> {
  const lista = await pb.collection('liberacoes_pix').getList<SolicitacaoPix>(1, 50, {
    sort: '-created',
    expand: 'usuario,cliente',
  })
  return lista.items
}

/** Resolve uma solicitação Pix (liberar/recusar). */
export async function resolverSolicitacaoPix(
  id: string,
  status: 'liberada' | 'recusada',
  resolvidaPor: string,
): Promise<SolicitacaoPix> {
  return await pb.collection('liberacoes_pix').update<SolicitacaoPix>(id, {
    status,
    resolvida_por: resolvidaPor,
  })
}

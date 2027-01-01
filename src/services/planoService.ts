import { pb } from '@/lib/pocketbase/client'
import { LIMITE_INICIAL, type ItemAmpliavel } from '@/lib/monetizacao'

export interface PlanoLimites {
  id: string
  cliente: string
  max_usuarios: number
  max_lojas: number
  max_modulos: number
  max_registros: number
  max_fotos: number
}

export interface SolicitacaoPix {
  id: string
  cliente: string
  cliente_nome: string
  usuario: string
  usuario_nome: string
  usuario_email: string
  item: string
  descricao: string
  valor_brl: number
  status: 'pendente' | 'liberada' | 'recusada'
  created: string
  resolvida_por: string
  resolvida_em: string
}

const COLLECTION_LIMITES = 'plan_limits'
const COLLECTION_PIX = 'liberacoes_pix'

/** Busca os limites da conta. Se ainda não existir, cria com o plano enxuto inicial. */
export async function getPlanoLimites(clienteId: string): Promise<PlanoLimites> {
  try {
    const rec = await pb.collection(COLLECTION_LIMITES).getFirstListItem(`cliente="${clienteId}"`)
    return rec as unknown as PlanoLimites
  } catch (e: unknown) {
    const status = (e as { status?: number })?.status
    if (status !== 404) throw e
    // Conta sem registro de limites ainda — cria com o plano enxuto
    const rec = await pb.collection(COLLECTION_LIMITES).create({
      cliente: clienteId,
      max_usuarios: LIMITE_INICIAL.usuarios,
      max_lojas: LIMITE_INICIAL.lojas,
      max_modulos: LIMITE_INICIAL.modulos,
      max_registros: LIMITE_INICIAL.registros,
      max_fotos: LIMITE_INICIAL.fotos,
    })
    return rec as unknown as PlanoLimites
  }
}

/** Aplica o aumento de limite no plano do cliente (chamado pelo admin ao Liberar). */
export async function aplicarLimite(
  planoId: string,
  item: ItemAmpliavel,
  incrementos: Partial<PlanoLimites>,
) {
  const patch: Record<string, number> = {}
  for (const [k, v] of Object.entries(incrementos)) {
    patch[k] = typeof v === 'number' ? v : 0
  }
  await pb.collection(COLLECTION_LIMITES).update(planoId, patch)
}

/** Cria a solicitação Pix pendente (usuário clicou "Já paguei"). */
export async function criarSolicitacaoPix(data: {
  cliente: string
  cliente_nome: string
  usuario: string
  usuario_nome: string
  usuario_email: string
  item: ItemAmpliavel
  descricao: string
  valor_brl: number
}): Promise<SolicitacaoPix> {
  const rec = await pb.collection(COLLECTION_PIX).create({
    cliente: data.cliente,
    cliente_nome: data.cliente_nome,
    usuario: data.usuario,
    usuario_nome: data.usuario_nome,
    usuario_email: data.usuario_email,
    item: data.item,
    descricao: data.descricao,
    valor_brl: data.valor_brl,
    status: 'pendente',
  })
  return rec as unknown as SolicitacaoPix
}

/** Lista as solicitações Pix do painel admin. status opcional para filtrar. */
export async function listarSolicitacoesPix(
  status?: 'pendente' | 'liberada' | 'recusada',
): Promise<SolicitacaoPix[]> {
  const filter = status ? `status="${status}"` : ''
  const recs = await pb.collection(COLLECTION_PIX).getList(1, 200, {
    filter,
    sort: '-created',
  })
  return recs.items as unknown as SolicitacaoPix[]
}

/** Admin: marca solicitação como Liberada (limite já foi aplicado) ou Recusada. */
export async function resolverSolicitacaoPix(
  id: string,
  novoStatus: 'liberada' | 'recusada',
  adminNome: string,
) {
  await pb.collection(COLLECTION_PIX).update(id, {
    status: novoStatus,
    resolvida_por: adminNome,
    resolvida_em: new Date().toISOString(),
  })
}

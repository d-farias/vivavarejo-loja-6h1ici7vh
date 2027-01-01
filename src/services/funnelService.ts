import pb from '@/lib/pocketbase/client'
import type { FunnelEventType, FunnelEvent, ConsentRecord } from '@/types'
import { getOrCreateSessionId, detectarOrigem } from './analyticsService'

export const VERSAO_TERMOS_ATUAL = 'v1.0 — 2025'
export const VERSAO_PRIVACIDADE_ATUAL = 'v1.0 — 2025'

export interface RegistrarConsentimentoParams {
  userId?: string
  email: string
  nome?: string
  empresa?: string
  termosAceitos: boolean
  termosVersao?: string
  privacidadeAceita: boolean
  privacidadeVersao?: string
  receberNovidades?: boolean
}

export interface RegistrarEventoFunilParams {
  evento: FunnelEventType | string
  userId?: string
  userEmail?: string
  userNome?: string
  perfil?: string
  segmento?: string
  detalhes?: Record<string, unknown>
}

export const funnelService = {
  /**
   * Registra o consentimento jurídico e preferências de comunicação na collection 'consent_records'
   */
  async registrarConsentimento(
    params: RegistrarConsentimentoParams,
  ): Promise<ConsentRecord | null> {
    try {
      const record = await pb.collection('consent_records').create<ConsentRecord>({
        user: params.userId || undefined,
        email: params.email.trim().toLowerCase(),
        nome: params.nome?.trim() || '',
        empresa: params.empresa?.trim() || '',
        termos_aceitos: Boolean(params.termosAceitos),
        termos_versao: params.termosVersao || VERSAO_TERMOS_ATUAL,
        privacidade_aceita: Boolean(params.privacidadeAceita),
        privacidade_versao: params.privacidadeVersao || VERSAO_PRIVACIDADE_ATUAL,
        receber_novidades: Boolean(params.receberNovidades),
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      })
      return record
    } catch (err) {
      console.warn('[funnelService] Não foi possível registrar consent_record:', err)
      return null
    }
  },

  /**
   * Registra um evento da jornada B2B na collection 'funnel_events'
   */
  async registrarEvento(params: RegistrarEventoFunilParams): Promise<FunnelEvent | null> {
    try {
      const sessaoId = getOrCreateSessionId()
      const search = typeof window !== 'undefined' ? window.location.search : ''
      const searchParams = new URLSearchParams(search)
      const detectado = detectarOrigem(searchParams)

      const payload = {
        evento: params.evento,
        sessao_id: sessaoId,
        user_email: params.userEmail?.toLowerCase().trim() || undefined,
        user_nome: params.userNome?.trim() || undefined,
        user_id: params.userId || undefined,
        perfil: params.perfil || undefined,
        segmento: params.segmento || undefined,
        origem: detectado.origem,
        detalhes: params.detalhes || {},
      }

      const record = await pb.collection('funnel_events').create<FunnelEvent>(payload)
      return record
    } catch (err) {
      // Falha silenciosa para não quebrar a navegação
      console.warn(`[funnelService] Falha ao registrar evento '${params.evento}':`, err)
      return null
    }
  },

  /**
   * Obtém as métricas agregadas do funil para o painel do gestor
   */
  async getMetricasFunil(dias: number = 30) {
    try {
      const dataCorte = new Date(Date.now() - dias * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]
      const events = await pb.collection('funnel_events').getFullList<FunnelEvent>({
        filter: `created >= "${dataCorte}"`,
        sort: '-created',
      })

      const contagem: Record<string, number> = {
        visitou_previa: 0,
        iniciou_cadastro: 0,
        criou_conta: 0,
        primeiro_acesso: 0,
        criou_primeira_demanda: 0,
        direcionou_primeira_acao: 0,
        convidou_usuarios: 0,
        acoes_concluidas: 0,
        solicitou_demonstracao: 0,
      }

      events.forEach((ev) => {
        if (typeof contagem[ev.evento] === 'number') {
          contagem[ev.evento]++
        }
      })

      return {
        totalEventos: events.length,
        contagem,
        eventosRecentes: events.slice(0, 20),
      }
    } catch (err) {
      console.warn('[funnelService] Erro ao buscar métricas do funil:', err)
      return {
        totalEventos: 0,
        contagem: {
          visitou_previa: 0,
          iniciou_cadastro: 0,
          criou_conta: 0,
          primeiro_acesso: 0,
          criou_primeira_demanda: 0,
          direcionou_primeira_acao: 0,
          convidou_usuarios: 0,
          acoes_concluidas: 0,
          solicitou_demonstracao: 0,
        },
        eventosRecentes: [],
      }
    }
  },
}

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from '@/context/AuthContext'
import { pb } from '@/lib/pocketbase/client'
import {
  getPlanoLimites,
  PACOTES_PRECOS,
  type PlanoLimites,
  type SolicitacaoPix,
} from '@/services/planoService'
import { MODULO_PADRAO, modulosEfetivos, type ModuloId, type PacoteId } from '@/lib/modulos'
import { LIMITE_INICIAL, type ItemAmpliavel } from '@/lib/monetizacao'

export interface UsoPlano {
  usuarios: number
  lojas: number
  modulos: number
  registros: number
  fotos: number
}

interface PlanoContextType {
  limites: PlanoLimites | null
  uso: UsoPlano | null
  /** Pacote assinado pela conta (padrão: base). */
  pacote: 'base' | 'gestao' | 'corporativo'
  /** Máximo de módulos que a conta pode ter ativos (1 / 3 / todos). */
  maxModulos: number
  /** Módulos efetivamente ativos (escolhidos no cadastro ou o padrão). */
  modulosAtivos: ModuloId[]
  /** true quando o limite do item está estourado para a conta */
  estaNoLimite: (item: ItemAmpliavel) => boolean
  /** Salva a escolha de módulos da conta (usado pelo cadastro e por Meu Plano). */
  salvarModulos: (modulos: ModuloId[]) => Promise<void>
  /** Troca o pacote e os módulos da conta (edição no Meu Plano) e reflete no contexto. */
  salvarPacoteModulos: (pacote: PacoteId, modulos: ModuloId[]) => Promise<void>
  recarregar: () => Promise<void>
}

const PlanoContext = createContext<PlanoContextType | undefined>(undefined)

const zero: UsoPlano = { usuarios: 0, lojas: 0, modulos: 0, registros: 0, fotos: 0 }

export function PlanoProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [limites, setLimites] = useState<PlanoLimites | null>(null)
  const [uso, setUso] = useState<UsoPlano>(zero)

  const clienteId = user?.cliente as string | undefined

  const pacote = limites?.pacote ?? 'base'
  const maxModulos =
    limites?.pacote === 'corporativo' ? 6 : (limites?.max_modulos ?? PACOTES_PRECOS.base.maxModulos)
  const modulosAtivos = useMemo(
    () => modulosEfetivos(limites?.modulos_escolhidos),
    [limites?.modulos_escolhidos],
  )

  const salvarModulos = useCallback(
    async (mods: ModuloId[]) => {
      if (!clienteId) throw new Error('sem cliente')
      const existente = await getPlanoLimites(clienteId)
      if (existente) {
        await pb
          .collection('plan_limits')
          .update(existente.id, { modulos_escolhidos: mods.length > 0 ? mods : [MODULO_PADRAO] })
      } else {
        await pb.collection('plan_limits').create({
          cliente: clienteId,
          ...LIMITE_INICIAL,
          modulos_escolhidos: mods.length > 0 ? mods : [MODULO_PADRAO],
        })
      }
      await recarregar()
    },
    [clienteId],
  )

  const recarregar = useCallback(async () => {
    if (!clienteId) return
    const l = await getPlanoLimites(clienteId)
    setLimites(l)
  }, [clienteId])

  /** Troca o pacote e os módulos da conta (edição no Meu Plano).
   *  Não cobra sozinha — Pix manual segue no fluxo de ampliação (AmpliarPlanoModal).
   *  Preserva limites já liberados via Pix (nunca diminui max_*). */
  const salvarPacoteModulos = useCallback(
    async (novoPacote: PacoteId, mods: ModuloId[]) => {
      if (!clienteId) throw new Error('sem cliente')
      if (mods.length === 0) throw new Error('mínimo 1 módulo')
      const existente = await getPlanoLimites(clienteId)
      if (existente) {
        await pb.collection('plan_limits').update(existente.id, {
          pacote: novoPacote,
          modulos_escolhidos: mods,
        })
      } else {
        await pb.collection('plan_limits').create({
          cliente: clienteId,
          ...LIMITE_INICIAL,
          pacote: novoPacote,
          modulos_escolhidos: mods,
        })
      }
      await recarregar()
    },
    [clienteId, recarregar],
  )

  useEffect(() => {
    if (!clienteId) return
    recarregar()
  }, [clienteId, recarregar])

  useEffect(() => {
    if (!clienteId) return
    let cancelado = false
    const carregarUso = async () => {
      const filtroCli = `cliente="${clienteId}"`
      const filtroLojaCli = `loja.cliente="${clienteId}"`
      const [usuarios, lojas, tv, invent, perdas, cprod, ccat] = await Promise.all([
        pb.collection('users').getList(1, 1, { filter: filtroCli }),
        pb.collection('lojas').getList(1, 1, { filter: filtroCli }),
        pb.collection('tarefas_validade').getList(1, 1, { filter: filtroLojaCli }),
        pb.collection('inventarios').getList(1, 1, { filter: filtroLojaCli }),
        pb.collection('perdas').getList(1, 1, { filter: filtroLojaCli }),
        pb.collection('comercial_produtos').getList(1, 1, { filter: filtroLojaCli }),
        pb.collection('comercial_categorias').getList(1, 1, { filter: filtroLojaCli }),
      ])
      if (cancelado) return
      setUso({
        usuarios: usuarios.totalItems,
        lojas: lojas.totalItems,
        registros:
          tv.totalItems +
          invent.totalItems +
          perdas.totalItems +
          cprod.totalItems +
          ccat.totalItems,
        fotos: tv.totalItems + invent.totalItems + perdas.totalItems,
        modulos: limites ? Math.max(0, limites.max_modulos) : 0,
      })
    }
    carregarUso()
    const t = setInterval(carregarUso, 60_000)
    return () => {
      cancelado = true
      clearInterval(t)
    }
  }, [clienteId, limites])

  const estaNoLimite = useCallback(
    (item: ItemAmpliavel) => {
      if (!limites) return false
      const max = {
        usuarios: limites.max_usuarios,
        lojas: limites.max_lojas,
        modulos: limites.max_modulos,
        registros: limites.max_registros,
        fotos: limites.max_fotos,
      }[item]
      const atual = uso[item]
      return atual >= max
    },
    [limites, uso],
  )

  const value = useMemo(
    () => ({
      limites,
      uso,
      pacote,
      maxModulos,
      modulosAtivos,
      estaNoLimite,
      salvarModulos,
      salvarPacoteModulos,
      recarregar,
    }),
    [
      limites,
      uso,
      pacote,
      maxModulos,
      modulosAtivos,
      estaNoLimite,
      salvarModulos,
      salvarPacoteModulos,
      recarregar,
    ],
  )

  return <PlanoContext.Provider value={value}>{children}</PlanoContext.Provider>
}

export function usePlano() {
  const ctx = useContext(PlanoContext)
  if (!ctx) throw new Error('usePlano deve ser usado dentro de PlanoProvider')
  return ctx
}

export type { SolicitacaoPix }
export { LIMITE_INICIAL }

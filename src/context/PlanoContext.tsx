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
import { getPlanoLimites, type PlanoLimites, type SolicitacaoPix } from '@/services/planoService'
import { pb } from '@/lib/pocketbase/client'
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
  /** true quando o limite do item está estourado para a conta */
  estaNoLimite: (item: ItemAmpliavel) => boolean
  recarregar: () => Promise<void>
}

const PlanoContext = createContext<PlanoContextType | undefined>(undefined)

const zero: UsoPlano = { usuarios: 0, lojas: 0, modulos: 0, registros: 0, fotos: 0 }

export function PlanoProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [limites, setLimites] = useState<PlanoLimites | null>(null)
  const [uso, setUso] = useState<UsoPlano>(zero)

  const clienteId = user?.cliente as string | undefined

  const recarregar = useCallback(async () => {
    if (!clienteId) return
    const l = await getPlanoLimites(clienteId)
    setLimites(l)
  }, [clienteId])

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
    () => ({ limites, uso, estaNoLimite, recarregar }),
    [limites, uso, estaNoLimite, recarregar],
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

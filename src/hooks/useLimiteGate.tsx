import { useState, useCallback, type ReactNode } from 'react'
import { usePlano } from '@/context/PlanoContext'
import { useI18n } from '@/lib/i18n/context'
import AmpliarPlanoModal from '@/components/AmpliarPlanoModal'
import type { ItemAmpliavel } from '@/lib/monetizacao'

interface UseLimiteGateResult {
  /** true quando a ação pode seguir; false quando o gate bloqueou e o modal abriu */
  permitir: boolean
  /** Chame no lugar da criação quando permitir === true */
  elemento: ReactNode
}

/**
 * Gate de limite do plano: quando o item está no limite, abre o modal
 * "Ampliar plano" (Pix manual) e bloqueia a ação.
 *
 * Uso:
 *   const { gate, verificarLimite } = useLimiteGate()
 *   if (!verificarLimite('usuarios')) return
 *   ...
 *   <>{gate}</>
 */
export function useLimiteGate() {
  const { estaNoLimite } = usePlano()
  const { t } = useI18n()
  const [itemModal, setItemModal] = useState<ItemAmpliavel | null>(null)

  const verificarLimite = useCallback(
    (item: ItemAmpliavel): boolean => {
      if (estaNoLimite(item)) {
        setItemModal(item)
        return false
      }
      return true
    },
    [estaNoLimite],
  )

  const fechar = useCallback(() => setItemModal(null), [])

  const gate: ReactNode = (
    <AmpliarPlanoModal open={itemModal !== null} onClose={fechar} item={itemModal ?? 'registros'} />
  )

  return { verificarLimite, gate, t }
}

export type { UseLimiteGateResult }

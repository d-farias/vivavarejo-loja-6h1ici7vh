import { useEffect, useState } from 'react'
import { Check, LayoutGrid, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { useI18n } from '@/lib/i18n/context'
import { MODULOS_DISPONIVEIS, type ModuloId, type PacoteId } from '@/lib/modulos'
import { pb } from '@/lib/pocketbase/client'

export const ADMIN_MAX_MODULOS: Record<PacoteId, number> = { base: 1, gestao: 3, corporativo: 6 }

interface EditarPacoteAdminModalProps {
  open: boolean
  onClose: () => void
  /** Registro plan_limits do cliente (fonte do pacote/módulos atuais). */
  plan: {
    id: string
    pacote?: string
    modulos_escolhidos?: ModuloId[] | string[] | null
  } | null
  /** Nome do cliente para exibição no cabeçalho. */
  clienteNome: string
  /** Chamado após salvar com sucesso, para recarregar a lista. */
  onSaved: () => void
}

/**
 * Mesmo padrão do EditarPacoteModal (Meu Plano do cliente), mas operado pelo
 * gestor geral sobre o plan_limits de qualquer cliente. A validação real
 * continua no hook do servidor (guarda_pacote_modulos.js): só pacote e
 * modulos_escolhidos, cotas Base=1 / Gestão=3 / Corporativo=6, mínimo 1.
 */
export default function EditarPacoteAdminModal({
  open,
  onClose,
  plan,
  clienteNome,
  onSaved,
}: EditarPacoteAdminModalProps) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [pacote, setPacote] = useState<PacoteId>('base')
  const [mods, setMods] = useState<ModuloId[]>(['agenda'])
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (open && plan) {
      const pacoteAtual = (['base', 'gestao', 'corporativo'] as const).includes(
        plan.pacote as PacoteId,
      )
        ? (plan.pacote as PacoteId)
        : 'base'
      let modsAtuais: ModuloId[] = []
      try {
        const bruto = plan.modulos_escolhidos
        const lista: unknown[] = typeof bruto === 'string' ? JSON.parse(bruto) : bruto || []
        const validos = MODULOS_DISPONIVEIS.map((m) => m.id) as ModuloId[]
        modsAtuais = (lista as unknown[]).filter(
          (m): m is ModuloId => typeof m === 'string' && validos.includes(m as ModuloId),
        )
      } catch {
        modsAtuais = []
      }
      if (modsAtuais.length === 0) modsAtuais = ['agenda']
      setPacote(pacoteAtual)
      setMods(modsAtuais)
      setErro('')
      setSalvando(false)
    }
  }, [open, plan])

  const toggleModulo = (id: ModuloId) => {
    setErro('')
    setMods((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev // mínimo 1
        return prev.filter((m) => m !== id)
      }
      if (prev.length >= ADMIN_MAX_MODULOS[pacote]) return prev // cota do pacote
      return [...prev, id]
    })
  }

  const trocarPacote = (p: PacoteId) => {
    setPacote(p)
    setErro('')
    // Ao reduzir o pacote, corta a seleção ao máximo do novo pacote
    setMods((prev) => prev.slice(0, ADMIN_MAX_MODULOS[p]))
  }

  const confirmar = async () => {
    if (!plan) return
    if (mods.length === 0) {
      setErro(t.signup.step3ErroMinimo)
      return
    }
    setSalvando(true)
    try {
      await pb.collection('plan_limits').update(plan.id, {
        pacote,
        modulos_escolhidos: mods,
      })
      toast({ title: t.common.editarPacoteSalvo })
      onSaved()
      onClose()
    } catch {
      toast({
        title: t.common.erroOcorreu,
        description: t.common.erroTenteNovamente,
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t.common.editarPacoteTitulo}</DialogTitle>
          <DialogDescription>
            {t.common.editarPacoteClienteDesc.replace('{cliente}', clienteNome)}
          </DialogDescription>
        </DialogHeader>

        {/* Seletor de pacote (define quantos módulos são inclusos) */}
        <fieldset className="p-3 bg-[#F7F7F5] rounded-xl border border-[#E5E7EB]">
          <legend className="text-[11px] font-semibold uppercase tracking-wider text-[#374151] px-1">
            {t.common.meuPlanoTitulo}
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {(['base', 'gestao', 'corporativo'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => trocarPacote(p)}
                aria-pressed={pacote === p}
                className={`py-2 px-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                  pacote === p
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-white text-[#374151] border-[#E5E7EB] hover:border-[#0F766E]'
                }`}
              >
                {p === 'base'
                  ? t.common.planoBase
                  : p === 'gestao'
                    ? t.common.planoGestao
                    : t.common.planoCorporativo}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#6B7280] mt-2 leading-relaxed">
            {t.signup.step3ModulosRestantes
              .replace('{livres}', String(ADMIN_MAX_MODULOS[pacote]))
              .replace('{selecionados}', String(mods.length))
              .replace('{max}', String(ADMIN_MAX_MODULOS[pacote]))}
          </p>
        </fieldset>

        {/* Lista de módulos */}
        <div className="space-y-2" role="group" aria-label={t.common.editarPacoteTitulo}>
          {MODULOS_DISPONIVEIS.map((m) => {
            const ativo = mods.includes(m.id)
            const cheio = !ativo && mods.length >= ADMIN_MAX_MODULOS[pacote]
            return (
              <button
                key={m.id}
                type="button"
                role="checkbox"
                aria-checked={ativo}
                disabled={cheio}
                onClick={() => toggleModulo(m.id)}
                className={`w-full text-left p-3 rounded-xl border-2 transition-all flex items-start gap-3 cursor-pointer ${
                  ativo
                    ? 'border-[#0F766E] bg-teal-50/60'
                    : cheio
                      ? 'border-[#E5E7EB] bg-gray-50 opacity-60 cursor-not-allowed'
                      : 'border-[#E5E7EB] bg-white hover:border-[#0F766E]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md border-2 mt-0.5 shrink-0 flex items-center justify-center transition-colors ${
                    ativo ? 'bg-[#0F766E] border-[#0F766E]' : 'bg-white border-[#CBD5E1]'
                  }`}
                  aria-hidden="true"
                >
                  {ativo && <Check className="w-3.5 h-3.5 text-white" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-[#1F2937]">
                    {t.modulos[m.chaveNome]}
                  </span>
                  <span className="block text-xs text-[#4B5563] mt-0.5 leading-relaxed">
                    {t.modulos[m.chaveDesc]}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {erro && <p className="text-[11px] text-rose-600 font-medium">{erro}</p>}

        {pacote !== 'corporativo' && mods.length >= ADMIN_MAX_MODULOS[pacote] && (
          <div className="p-3 rounded-xl bg-teal-50/80 border border-teal-200 text-xs text-[#0F766E] flex items-start gap-2">
            <LayoutGrid className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed text-[11px]">{t.signup.step3ModuloExtraAviso}</p>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={salvando}>
            {t.common.fechar}
          </Button>
          <Button
            onClick={confirmar}
            disabled={salvando}
            className="bg-[#0F766E] hover:bg-[#0D5F58]"
          >
            {salvando ? (
              <>
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                {t.common.editarPacoteSalvando}
              </>
            ) : (
              t.common.editarPacoteConfirmar
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

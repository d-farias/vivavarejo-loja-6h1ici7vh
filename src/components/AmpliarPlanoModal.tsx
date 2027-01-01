import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { useI18n } from '@/lib/i18n/context'
import { usePlano } from '@/context/PlanoContext'
import { criarSolicitacaoPix } from '@/services/planoService'
import {
  BRL_PRICES,
  convertBrlToUsd,
  formatUsd,
  formatBrl,
  type ItemAmpliavel,
} from '@/lib/monetizacao'

// Chave Pix manual (Opção B escolhida pelo usuário)
export const CHAVE_PIX = 'dfarias53@gmail.com'

const TITULOS: Record<ItemAmpliavel, { pt: string; en: string }> = {
  usuarios: { pt: 'Usuários', en: 'Users' },
  lojas: { pt: 'Lojas', en: 'Stores' },
  modulos: { pt: 'Módulos', en: 'Modules' },
  registros: { pt: 'Registros', en: 'Records' },
  fotos: { pt: 'Fotos', en: 'Photos' },
}

interface AmpliarPlanoModalProps {
  open: boolean
  onClose: () => void
  item: ItemAmpliavel
}

export default function AmpliarPlanoModal({ open, onClose, item }: AmpliarPlanoModalProps) {
  const { t, locale } = useI18n()
  const { toast } = useToast()
  const { uso, limites, recarregar } = usePlano()
  const { user } = useAuth()
  const [enviando, setEnviando] = useState(false)
  const [solicitado, setSolicitado] = useState(false)

  const brl = BRL_PRICES[item] ?? 0
  const emEn = locale === 'en'
  const valorFmt = emEn ? formatUsd(convertBrlToUsd(brl)) : formatBrl(brl)

  const atual = uso?.[item] ?? 0
  const max = limites
    ? ({
        usuarios: limites.max_usuarios,
        lojas: limites.max_lojas,
        modulos: limites.max_modulos,
        registros: limites.max_registros,
        fotos: limites.max_fotos,
      }[item] ?? 0)
    : 0
  const pct = max > 0 ? Math.min(100, Math.round((atual / max) * 100)) : 0

  const jaPaguei = async () => {
    if (!user?.cliente) return
    setEnviando(true)
    try {
      await criarSolicitacaoPix({
        cliente: user.cliente,
        cliente_nome: (user as { cliente_nome?: string }).cliente_nome || '',
        usuario: user.id,
        usuario_nome: user.name || user.email,
        usuario_email: user.email,
        item,
        descricao: TITULOS[item].pt,
        valor_brl: brl,
      })
      setSolicitado(true)
      toast({
        title: t.common.planoPixEnviado,
        description: t.common.planoPixAviso,
      })
      await recarregar()
    } catch {
      toast({
        title: t.common.erroOcorreu,
        description: t.common.erroTenteNovamente,
        variant: 'destructive',
      })
    } finally {
      setEnviando(false)
    }
  }

  const copiarChave = async () => {
    try {
      await navigator.clipboard.writeText(CHAVE_PIX)
      toast({ title: t.common.copiado })
    } catch {
      // fallback sem clipboard
      const ta = document.createElement('textarea')
      ta.value = CHAVE_PIX
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      toast({ title: t.common.copiado })
    }
  }

  const fechar = () => {
    setSolicitado(false)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && fechar()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.common.ampliarTitulo}</DialogTitle>
          <DialogDescription>{t.common.ampliarSubtitulo}</DialogDescription>
        </DialogHeader>

        {/* Medidor de uso */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{TITULOS[item][emEn ? 'en' : 'pt']}</span>
            <span className="text-muted-foreground">
              {atual}/{max}
            </span>
          </div>
          <Progress value={pct} aria-label={`${TITULOS[item].pt}: ${atual} de ${max}`} />
          <p className="text-xs text-muted-foreground">{t.common.ampliarUsoAtual}</p>
        </div>

        {/* Valor a pagar */}
        <div className="rounded-lg border bg-muted/30 p-4 space-y-1">
          <p className="text-sm text-muted-foreground">{t.common.ampliarValorMensal}</p>
          <p className="text-2xl font-semibold text-[#0F766E]">{valorFmt}</p>
          <p className="text-xs text-muted-foreground">
            {emEn ? t.common.valoresNotaEn : t.common.valoresNotaPix}
          </p>
        </div>

        {/* Chave Pix copiável */}
        <div className="flex items-center gap-2 rounded-lg border p-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground">{t.common.ampliarChavePix}</p>
            <p className="text-sm font-medium truncate">{CHAVE_PIX}</p>
          </div>
          <Button variant="outline" size="sm" onClick={copiarChave} aria-label={t.common.copiar}>
            {t.common.copiar}
          </Button>
        </div>

        {!solicitado ? (
          <DialogFooter>
            <Button variant="ghost" onClick={fechar}>
              {t.common.fechar}
            </Button>
            <Button
              onClick={jaPaguei}
              disabled={enviando}
              className="bg-[#0F766E] hover:bg-[#0D5F58]"
            >
              {enviando ? t.common.enviando : t.common.ampliarJaPaguei}
            </Button>
          </DialogFooter>
        ) : (
          <div className="rounded-lg border border-[#0F766E]/30 bg-[#0F766E]/5 p-4 text-sm">
            <p className="font-medium text-[#0F766E]">{t.common.ampliarConfirmado}</p>
            <p className="text-muted-foreground mt-1">{t.common.ampliarConfirmadoDesc}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

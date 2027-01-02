import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { useI18n } from '@/lib/i18n/context'
import { usePlano } from '@/context/PlanoContext'
import { useAuth } from '@/context/AuthContext'
import AmpliarPlanoModal from '@/components/AmpliarPlanoModal'
import { CHAVE_PIX } from '@/components/AmpliarPlanoModal'
import EditarPacoteModal from '@/components/EditarPacoteModal'
import { MODULOS_DISPONIVEIS } from '@/lib/modulos'
import { Settings2 } from 'lucide-react'
import {
  BRL_PRICES,
  convertBrlToUsd,
  formatUsd,
  formatBrl,
  type ItemAmpliavel,
} from '@/lib/monetizacao'

const ITENS: { id: ItemAmpliavel; pt: string; en: string }[] = [
  { id: 'usuarios', pt: 'Usuários', en: 'Users' },
  { id: 'lojas', pt: 'Lojas', en: 'Stores' },
  { id: 'modulos', pt: 'Módulos', en: 'Modules' },
  { id: 'registros', pt: 'Registros', en: 'Records' },
  { id: 'fotos', pt: 'Fotos (2 GB)', en: 'Photos (2 GB)' },
]

export default function MeuPlano() {
  const { t, locale } = useI18n()
  const { user } = useAuth()
  const { limites, uso, pacote, modulosAtivos } = usePlano()
  const { toast } = useToast()
  const [itemModal, setItemModal] = useState<ItemAmpliavel | null>(null)
  const [editarAberto, setEditarAberto] = useState(false)

  const emEn = locale === 'en'

  useEffect(() => {
    document.title = 'VivaVarejo'
  }, [])

  const limiteDe = useCallback(
    (item: ItemAmpliavel) => {
      if (!limites) return 0
      return (
        {
          usuarios: limites.max_usuarios,
          lojas: limites.max_lojas,
          modulos: limites.max_modulos,
          registros: limites.max_registros,
          fotos: limites.max_fotos,
        }[item] ?? 0
      )
    },
    [limites],
  )

  const copiarChave = async () => {
    try {
      await navigator.clipboard.writeText(CHAVE_PIX)
      toast({ title: t.common.copiado })
    } catch {
      /* ignora */
    }
  }

  return (
    <div className="min-h-dvh bg-background p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">{t.common.meuPlanoTitulo}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t.common.meuPlanoSubtitulo}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 text-[#0F766E] border-[#0F766E]/40 hover:bg-[#0F766E]/5"
            onClick={() => setEditarAberto(true)}
          >
            <Settings2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
            {t.common.editarPacoteBotao}
          </Button>
        </div>

        {/* Pacote atual e módulos escolhidos */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium">
                {t.common.editarPacoteAtual}:{' '}
                <span className="font-semibold text-[#0F766E]">
                  {pacote === 'base'
                    ? t.common.planoBase
                    : pacote === 'gestao'
                      ? t.common.planoGestao
                      : t.common.planoCorporativo}
                </span>
              </p>
              <span className="text-xs text-muted-foreground">
                {modulosAtivos.length}/
                {limites?.pacote === 'corporativo' ? '∞' : (limites?.max_modulos ?? 3)}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {modulosAtivos.map((m) => {
                const info = MODULOS_DISPONIVEIS.find((x) => x.id === m)
                return (
                  <span
                    key={m}
                    className="text-xs font-medium bg-teal-50 text-[#0F766E] border border-teal-200 rounded-full px-2.5 py-0.5"
                  >
                    {info ? t.modulos[info.chaveNome] : m}
                  </span>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          {ITENS.map((it) => {
            const atual = uso?.[it.id] ?? 0
            const max = limiteDe(it.id)
            const pct = max > 0 ? Math.min(100, Math.round((atual / max) * 100)) : 0
            const cheio = atual >= max && max > 0
            const brl = BRL_PRICES[it.id]
            return (
              <Card key={it.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center justify-between">
                    <span>{emEn ? it.en : it.pt}</span>
                    {cheio && (
                      <span className="text-xs font-medium text-[#0F766E]">
                        {t.common.meuPlanoNoLimite}
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-semibold">
                      {atual}
                      <span className="text-muted-foreground text-sm"> / {max}</span>
                    </span>
                  </div>
                  <Progress value={pct} aria-label={`${it.pt}: ${atual} de ${max}`} />
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {emEn ? formatUsd(convertBrlToUsd(brl)) : formatBrl(brl)}
                      <span className="text-muted-foreground/70"> {t.common.meuPlanoPorMes}</span>
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-[#0F766E] border-[#0F766E]/40 hover:bg-[#0F766E]/5"
                      onClick={() => setItemModal(it.id)}
                      aria-label={`${t.common.meuPlanoAmpliar} ${it.pt}`}
                    >
                      {t.common.meuPlanoAmpliar}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <Card>
          <CardContent className="pt-6">
            <p className="text-sm font-medium">{t.common.meuPlanoPixTitulo}</p>
            <p className="text-sm text-muted-foreground mt-1">{t.common.meuPlanoPixDesc}</p>
            <div className="flex items-center gap-2 mt-3">
              <code className="text-sm bg-muted rounded px-2 py-1 flex-1 truncate">
                {CHAVE_PIX}
              </code>
              <Button
                variant="outline"
                size="sm"
                onClick={copiarChave}
                aria-label={t.common.copiar}
              >
                {t.common.copiar}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {emEn ? t.common.valoresNotaEn : t.common.valoresNotaPix}
            </p>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center">
          {user?.email} ·{' '}
          <Link to="/" className="underline hover:text-foreground">
            {t.common.meuPlanoVoltar}
          </Link>
        </p>
      </div>

      <AmpliarPlanoModal
        open={itemModal !== null}
        onClose={() => setItemModal(null)}
        item={itemModal ?? 'registros'}
      />

      <EditarPacoteModal open={editarAberto} onClose={() => setEditarAberto(false)} />
    </div>
  )
}

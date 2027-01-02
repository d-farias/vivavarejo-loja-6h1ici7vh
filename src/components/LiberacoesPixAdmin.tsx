import { useCallback, useEffect, useState } from 'react'
import { Wallet, CheckCircle2, XCircle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { useI18n } from '@/lib/i18n/context'
import { usePlano } from '@/context/PlanoContext'
import {
  listarSolicitacoesPix,
  resolverSolicitacaoPix,
  aplicarLimite,
  getPlanoLimites,
  type SolicitacaoPix,
} from '@/services/planoService'
import { formatBrl, type ItemAmpliavel } from '@/lib/monetizacao'

const TITULOS: Record<ItemAmpliavel, { pt: string; en: string }> = {
  usuarios: { pt: 'Usuários', en: 'Users' },
  lojas: { pt: 'Lojas', en: 'Stores' },
  modulos: { pt: 'Módulos', en: 'Modules' },
  registros: { pt: 'Registros', en: 'Records' },
  fotos: { pt: 'Fotos', en: 'Photos' },
}

const INCREMENTO: Record<ItemAmpliavel, number> = {
  usuarios: 5,
  lojas: 3,
  modulos: 2,
  registros: 100,
  fotos: 500,
}

function formatarData(iso: string, emEn: boolean) {
  try {
    return new Date(iso).toLocaleString(emEn ? 'en-US' : 'pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export default function LiberacoesPixAdmin() {
  const { t, locale } = useI18n()
  const { toast } = useToast()
  const { recarregar } = usePlano()
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoPix[]>([])
  const [loading, setLoading] = useState(true)
  const [processando, setProcessando] = useState<string | null>(null)
  const [verHistorico, setVerHistorico] = useState(false)

  const emEn = locale === 'en'

  const carregar = useCallback(async () => {
    setLoading(true)
    try {
      const lista = await listarSolicitacoesPix()
      setSolicitacoes(lista)
    } catch {
      // silencioso: seção mostra vazio
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const resolver = async (s: SolicitacaoPix, novoStatus: 'liberada' | 'recusada') => {
    setProcessando(s.id)
    try {
      if (novoStatus === 'liberada') {
        // 1. SOMA o incremento ao limite ATUAL do cliente da solicitação
        //    (não do admin logado); 2. marca como liberada
        const campo = `max_${s.item as ItemAmpliavel}` as const
        const limitesCliente = await getPlanoLimites(s.cliente)
        const atual = Number(limitesCliente?.[campo] ?? 0)
        await aplicarLimite(s.cliente, {
          [campo]: atual + (INCREMENTO[s.item as ItemAmpliavel] ?? 1),
        })
        await recarregar()
        await resolverSolicitacaoPix(s.id, novoStatus, s.expand?.usuario?.name || 'Admin')
        toast({ title: t.common.adminPixLiberado })
      } else {
        await resolverSolicitacaoPix(s.id, novoStatus, s.expand?.usuario?.name || 'Admin')
        toast({ title: t.common.adminPixRecusado })
      }
      await carregar()
    } catch {
      toast({ title: t.common.adminPixErro, variant: 'destructive' })
    } finally {
      setProcessando(null)
    }
  }

  const pendentes = solicitacoes.filter((s) => s.status === 'pendente')

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-[#0F766E]" />
          <h3 className="text-sm font-bold text-[#1F2937]">{t.common.adminPixTitulo}</h3>
          {pendentes.length > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
              {pendentes.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={carregar} aria-label={t.common.atualizar}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setVerHistorico((v) => !v)}>
            {t.common.adminPixHistorico}
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-muted-foreground py-2">{t.common.loading}</p>
      ) : pendentes.length === 0 && !verHistorico ? (
        <p className="text-xs text-muted-foreground py-2">{t.common.adminPixVazio}</p>
      ) : (
        <div className="space-y-2">
          {(verHistorico ? solicitacoes : pendentes).map((s) => {
            const pendente = s.status === 'pendente'
            const item = s.item as ItemAmpliavel
            return (
              <div
                key={s.id}
                className={`rounded-lg border p-3 space-y-2 ${
                  pendente ? 'border-amber-200 bg-amber-50/50' : 'border-[#E5E7EB] bg-gray-50/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1F2937] truncate">
                      {s.expand?.usuario?.name || s.expand?.usuario?.email}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {s.expand?.usuario?.email}
                      {s.expand?.cliente?.nome ? ` · ${s.expand.cliente.nome}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-[#0F766E]">
                      {formatBrl(Number(s.valor_brl))}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {formatarData(s.created || new Date().toISOString(), emEn)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-teal-50 text-[#0F766E] border border-teal-200">
                      {TITULOS[item]?.[emEn ? 'en' : 'pt'] ?? item}
                    </span>
                    {!pendente && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          s.status === 'liberada'
                            ? 'bg-teal-50 text-[#0F766E] border border-teal-200'
                            : 'bg-gray-100 text-[#6B7280] border border-gray-200'
                        }`}
                      >
                        {s.status === 'liberada'
                          ? t.common.adminPixStatusLiberada
                          : t.common.adminPixStatusRecusada}
                      </span>
                    )}
                  </div>
                  {pendente && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        disabled={processando === s.id}
                        onClick={() => resolver(s, 'liberada')}
                        className="bg-[#0F766E] hover:bg-[#0D5F58] text-white h-7 text-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        {t.common.adminPixLiberar}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={processando === s.id}
                        onClick={() => resolver(s, 'recusada')}
                        className="h-7 text-xs text-[#B91C1C] border-[#B91C1C]/30 hover:bg-red-50"
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1" />
                        {t.common.adminPixRecusar}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
          {verHistorico && pendentes.length === 0 && (
            <p className="text-[11px] text-muted-foreground">{t.common.adminPixVazio}</p>
          )}
        </div>
      )}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

/* Componente isolado do modelo /modelo-novo: modal de Pix simulado (QR ilustrativo
   desenhado em SVG + código copia-e-cola fictício + botão "Simular pagamento").
   Nada toca dados reais. */

export type ItemPlano = 'loja' | 'usuario' | 'creditos'

export const DETALHES_PIX: Record<ItemPlano, { titulo: string; valor: string; liberacao: string }> =
  {
    loja: {
      titulo: 'Adicionar loja',
      valor: 'R$ 19,00/mês',
      liberacao: '2ª loja liberada automaticamente no seu ambiente.',
    },
    usuario: {
      titulo: 'Adicionar usuário',
      valor: 'R$ 9,00/mês',
      liberacao: '3º usuário liberado automaticamente no seu ambiente.',
    },
    creditos: {
      titulo: 'Recarregar créditos de IA',
      valor: 'R$ 50,00',
      liberacao: 'Saldo sobe de R$ 14,75 para R$ 64,75 em segundos.',
    },
  }

/* Padrão decorativo de QR — não escaneia nada, é só ilustração. */
const QR_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  (() => {
    const cells: string[] = []
    for (let r = 0; r < 21; r++) {
      for (let c = 0; c < 21; c++) {
        const inFinder = (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7)
        if (inFinder) continue
        if ((r * 31 + c * 17 + r * c * 7) % 5 < 2) {
          cells.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="#1F2937"/>`)
        }
      }
    }
    const finder = (x: number, y: number) =>
      `<rect x="${x}" y="${y}" width="7" height="7" fill="#1F2937"/>` +
      `<rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#F7F7F5"/>` +
      `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#1F2937"/>`
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21" shape-rendering="crispEdges">` +
      `<rect width="21" height="21" fill="#F7F7F5"/>` +
      cells.join('') +
      finder(0, 0) +
      finder(14, 0) +
      finder(0, 14) +
      `</svg>`
    )
  })(),
)}`

const CODIGO_PIX = `00020126BR.GOV.BCB.PIX01VIVAVAREJODEMO5204000053039865802BR5913VIVAVAREJO6009SAO PAULO62070503DEMO6304DEMO`

type Props = {
  item: ItemPlano | null
  onFechar: () => void
  onSimular: (item: ItemPlano) => void
}

export const PixSimuladoModal = ({ item, onFechar, onSimular }: Props) => {
  const codigoRef = useRef<HTMLParagraphElement>(null)
  const [copiado, setCopiado] = useState(false)

  const copiar = () => {
    navigator.clipboard?.writeText(CODIGO_PIX).catch(() => {})
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onFechar()}>
      <DialogContent className="sm:max-w-md bg-white rounded-2xl border-[#E5E7EB]">
        <DialogHeader>
          <DialogTitle className="text-left text-xl font-bold tracking-tight">
            {item ? DETALHES_PIX[item].titulo : ''}
          </DialogTitle>
          <DialogDescription className="text-left text-sm text-[#4B5563]">
            Pix simulado — nada é cobrado. Pague no app do seu banco para ver como seria.
          </DialogDescription>
        </DialogHeader>

        {item && (
          <div className="space-y-5">
            <div className="flex flex-col items-center gap-4">
              <img
                src={QR_SVG}
                alt="QR Code ilustrativo do Pix (não é um código real)"
                width={200}
                height={200}
                className="border border-[#E5E7EB] rounded-xl p-2 bg-[#F7F7F5]"
              />
              <p className="text-2xl font-bold tracking-tight">{DETALHES_PIX[item].valor}</p>
            </div>

            <div className="border border-[#E5E7EB] rounded-xl bg-[#F7F7F5] px-4 py-3">
              <p className="text-xs uppercase tracking-wider text-[#4B5563] mb-1">
                Pix copia e cola (simulação)
              </p>
              <p
                ref={codigoRef}
                className="text-xs font-mono text-[#1F2937] break-all select-all"
                aria-label="Código Pix fictício para copiar"
              >
                {CODIGO_PIX}
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-3 w-full rounded-full border-[#1F2937] text-[#1F2937] hover:bg-[#1F2937] hover:text-[#F7F7F5]"
                onClick={copiar}
              >
                {copiado ? 'Copiado!' : 'Copiar código'}
              </Button>
            </div>

            <Button
              className="w-full rounded-full bg-[#0F766E] text-white hover:bg-[#0D5F5A]"
              onClick={() => onSimular(item)}
            >
              Simular pagamento
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

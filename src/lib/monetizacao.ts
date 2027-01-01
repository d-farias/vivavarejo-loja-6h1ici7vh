// ============================================================
// Modelo de monetização "Espaço + Créditos" — VivaVarejo
// ------------------------------------------------------------
// Taxa de conversão USD exibida na versão EN (arredondada p/ cima).
// Atualize aqui quando o câmbio mudar (referência Nomad).
// 1 USD ≈ R$ 5,40
export const USD_BRL_RATE = 5.4

// Preços oficiais em BRL (tabela da caixa de valores da /bem-vindo)
export const BRL_PRICES = {
  usuario: 9, // +R$ 9/usuário/mês
  loja: 19, // +R$ 19/loja/mês
  modulo: 29, // a partir de R$ 29/mês
  registros500: 15, // +R$ 15/500 registros/mês
  fotos2gb: 9, // +R$ 9/2GB fotos/mês
} as const

// Limites do plano enxuto (conta nova nasce assim)
export const LIMITE_INICIAL = {
  usuarios: 2,
  lojas: 1,
  modulos: 1,
  registros: 50,
  fotos: 200,
} as const

export type ItemAmpliavel = 'usuarios' | 'lojas' | 'modulos' | 'registros' | 'fotos'

// Arredonda para cima para um valor comercial "limpo" (não quebrado em centavos)
export function convertBrlToUsd(brl: number): number {
  const raw = brl / USD_BRL_RATE
  if (raw >= 1) return Math.ceil(raw)
  // valores pequenos: sobe para múltiplos de 0,05
  return Math.ceil(raw * 20) / 20
}

export function formatUsd(usd: number): string {
  return `US$${usd % 1 === 0 ? usd : usd.toFixed(2)}`
}

export function formatBrl(brl: number): string {
  return `R$ ${brl.toFixed(2).replace('.', ',')}`
}

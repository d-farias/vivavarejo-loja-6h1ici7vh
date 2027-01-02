// Guarda da edição de pacote/módulos pelo cliente (Meu Plano → "Editar pacote e módulos").
// A regra de update de plan_limits foi aberta para o dono da conta (migration 0054);
// este hook garante que essa escrita só mexa em pacote/modulos_escolhidos, dentro das
// cotas (Base=1, Gestão=3, Corporativo=6, mínimo 1) — limites numéricos continuam
// mudando apenas via admin (liberações Pix).
// NOTA JSVM: tudo inline; cada callback é executado em VM isolada.

onRecordUpdate((e) => {
  const rec = e.record
  const auth = e.requestInfo().auth || {}
  const perfil = auth.perfil || ''
  const isAdmin = perfil === 'admin'

  // Campos que o dono da conta pode alterar neste fluxo
  const camposPermitidos = ['pacote', 'modulos_escolhidos']

  const mudou = (campo) => {
    try {
      return rec.original().getString(campo) !== rec.getString(campo)
    } catch (_) {
      return true
    }
  }

  // Fora do fluxo de pacote/módulos? Só admin pode tocar no resto (limites etc.)
  if (!isAdmin) {
    for (const campo of camposPermitidos) {
      if (mudou(campo)) continue
    }
    // valida campo a campo: se algo fora da lista mudou, bloqueia
    const todos = [
      'max_usuarios',
      'max_lojas',
      'max_modulos',
      'max_registros',
      'max_fotos',
      'modulos_ativos',
    ]
    for (const campo of todos) {
      if (mudou(campo)) {
        throw new BadRequestError('Apenas pacote e módulos podem ser alterados aqui.')
      }
    }
  }

  const PACOTE_COTAS = { base: 1, gestao: 3, corporativo: 6 }
  const MODULOS_VALIDOS = ['agenda', 'execucao', 'validades', 'perdas', 'promotores', 'planos_acao']

  // Normaliza pacote
  let pacote = rec.getString('pacote') || ''
  if (!PACOTE_COTAS[pacote]) {
    pacote = 'base'
    rec.set('pacote', 'base')
  }

  // Normaliza módulos escolhidos: ids válidos, sem duplicados, dentro da cota, mínimo 1
  let mods = []
  try {
    const bruto = rec.get('modulos_escolhidos') || []
    if (Array.isArray(bruto)) {
      const vistos = {}
      for (const m of bruto) {
        if (typeof m === 'string' && MODULOS_VALIDOS.indexOf(m) !== -1 && !vistos[m]) {
          vistos[m] = true
          mods.push(m)
        }
      }
    }
  } catch (_) {
    mods = []
  }

  const cota = PACOTE_COTAS[pacote]
  if (mods.length > cota) mods = mods.slice(0, cota)
  if (mods.length === 0) mods = ['agenda']
  rec.set('modulos_escolhidos', mods)

  // Alinha max_modulos com a cota do pacote (cota nunca diminui o que já estava liberado via Pix)
  try {
    const atualMax = rec.getInt('max_modulos')
    if (!isAdmin && atualMax < cota) {
      rec.set('max_modulos', cota)
    }
  } catch (_) {}

  return e.next()
}, 'plan_limits')

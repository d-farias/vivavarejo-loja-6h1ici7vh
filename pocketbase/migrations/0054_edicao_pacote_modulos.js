/// <reference path="../pb_data/types.d.ts" />
// Edição de pacote/módulos pelo próprio cliente (Meu Plano → "Editar pacote e módulos"):
// - abre a regra de update de plan_limits para o DONO da conta (cliente = auth.cliente)
// - um hook (pocketbase/hooks/guarda_pacote_modulos.js) valida e normaliza a escrita:
//   só aceita pacote ∈ {base,gestao,corporativo} e modulos_escolhidos ⊆ módulos válidos,
//   com tamanho ≤ cota do pacote (Base=1, Gestão=3, Corporativo=6, mínimo 1),
//   e ignora qualquer outro campo (limites continuam mudando só via admin/Pix)

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('plan_limits')
    col.updateRule =
      "@request.auth.id != '' && (@request.auth.perfil = 'admin' || cliente = @request.auth.cliente)"
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('plan_limits')
    col.updateRule = "@request.auth.id != '' && @request.auth.perfil = 'admin'"
    app.save(col)
  },
)

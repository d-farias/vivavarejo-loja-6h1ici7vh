/// <reference path="../pb_data/types.d.ts" />
// Escolha de módulos no cadastro:
// - adiciona campos `pacote` e `modulos_escolhidos` (JSON) em plan_limits (um registro por cliente)
// - backfill idempotente: contas sem pacote ficam 'base' com o módulo padrão (agenda)

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('plan_limits')

    // `pacote`: qual pacote a conta assinou (base | gestao | corporativo)
    if (!col.fields.getByName('pacote')) {
      col.fields.add(
        new TextField({
          name: 'pacote',
          required: false,
          max: 20,
          autogeneratePattern: '',
        }),
      )
    }

    // `modulos_escolhidos`: JSON array com os ids dos módulos escolhidos no cadastro
    if (!col.fields.getByName('modulos_escolhidos')) {
      col.fields.add(
        new JSONField({
          name: 'modulos_escolhidos',
          required: false,
          maxSize: 2000000,
        }),
      )
    }

    app.save(col)

    // Backfill idempotente: toda conta existente nasce com pacote 'base' e o módulo padrão ativo
    const registros = app.findRecordsByFilter(
      'plan_limits',
      "pacote = '' || pacote = null",
      '-created',
      0,
      0,
    )
    for (const r of registros) {
      r.set('pacote', 'base')
      if (!r.get('modulos_escolhidos')) {
        r.set('modulos_escolhidos', ['agenda'])
      }
      app.save(r)
    }
  },
  (app) => {
    // Rollback: remove os campos adicionados
    const col = app.findCollectionByNameOrId('plan_limits')
    if (col.fields.getByName('pacote')) {
      col.fields.removeByName('pacote')
    }
    if (col.fields.getByName('modulos_escolhidos')) {
      col.fields.removeByName('modulos_escolhidos')
    }
    app.save(col)
  },
)

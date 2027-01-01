/// <reference path="../pb_data/types.d.ts" />
// Fase 1 do modelo "Espaço + Créditos" (Pix manual — Opção B):
// - coleção plan_limits: limites do plano enxuto por cliente (1 registro por cliente)
// - coleção liberacoes_pix: solicitações de liberação Pix ("Já paguei") pendentes/histórico
// - backfill idempotente: toda conta existente nasce com os limites do plano enxuto

migrate(
  (app) => {
    const PLAN_LIMITE = {
      usuarios: 2,
      lojas: 1,
      modulos: 1,
      registros: 50,
      fotos: 200,
    }

    // ---------- plan_limits ----------
    let planLimits
    try {
      planLimits = app.findCollectionByNameOrId('plan_limits')
    } catch (_) {
      planLimits = new Collection({
        name: 'plan_limits',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (@request.auth.perfil = 'admin' || cliente = @request.auth.cliente)",
        viewRule:
          "@request.auth.id != '' && (@request.auth.perfil = 'admin' || cliente = @request.auth.cliente)",
        createRule: "@request.auth.id != '' && @request.auth.perfil = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.perfil = 'admin'",
        deleteRule: null,
      })
      planLimits.fields.add(new TextField({ name: 'cliente', required: true, max: 0 }))
      planLimits.fields.add(new NumberField({ name: 'max_usuarios', onlyInt: true, min: 1 }))
      planLimits.fields.add(new NumberField({ name: 'max_lojas', onlyInt: true, min: 1 }))
      planLimits.fields.add(new NumberField({ name: 'max_modulos', onlyInt: true, min: 1 }))
      planLimits.fields.add(new NumberField({ name: 'max_registros', onlyInt: true, min: 1 }))
      planLimits.fields.add(new NumberField({ name: 'max_fotos', onlyInt: true, min: 1 }))
      planLimits.fields.add(
        new TextField({ name: 'modulos_ativos', max: 0, autogeneratePattern: '' }),
      )
      planLimits.indexes = ['CREATE UNIQUE INDEX idx_plan_limits_cliente ON plan_limits (cliente)']
      app.save(planLimits)
    }

    // ---------- liberacoes_pix ----------
    try {
      app.findCollectionByNameOrId('liberacoes_pix')
    } catch (_) {
      const liberacoes = new Collection({
        name: 'liberacoes_pix',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (@request.auth.perfil = 'admin' || cliente = @request.auth.cliente)",
        viewRule:
          "@request.auth.id != '' && (@request.auth.perfil = 'admin' || cliente = @request.auth.cliente)",
        createRule:
          "@request.auth.id != '' && (@request.auth.perfil = 'admin' || cliente = @request.auth.cliente)",
        updateRule: "@request.auth.id != '' && @request.auth.perfil = 'admin'",
        deleteRule: null,
      })
      liberacoes.fields.add(
        new RelationField({
          name: 'cliente',
          required: true,
          collectionId: planLimits.get('fields').getByName('cliente').collectionId || '',
          maxSelect: 1,
        }),
      )
      liberacoes.fields.add(new TextField({ name: 'item', required: true, max: 20 }))
      liberacoes.fields.add(new TextField({ name: 'item_label', max: 200 }))
      liberacoes.fields.add(new NumberField({ name: 'valor_brl' }))
      liberacoes.fields.add(new NumberField({ name: 'quantidade', onlyInt: true, min: 1 }))
      liberacoes.fields.add(new TextField({ name: 'status', max: 20 }))
      liberacoes.fields.add(new TextField({ name: 'solicitante_nome', max: 200 }))
      liberacoes.fields.add(new TextField({ name: 'solicitante_email', max: 200 }))
      liberacoes.fields.add(new TextField({ name: 'decisao_nome', max: 200 }))
      liberacoes.fields.add(new TextField({ name: 'decisao_motivo', max: 500 }))
      liberacoes.fields.add(new DateField({ name: 'decidido_em' }))
      liberacoes.indexes = [
        'CREATE INDEX idx_liberacoes_pix_cliente ON liberacoes_pix (cliente)',
        'CREATE INDEX idx_liberacoes_pix_status ON liberacoes_pix (status)',
      ]
      app.save(liberacoes)
    }

    // ---------- backfill: plano enxuto para toda conta existente ----------
    const clientes = app.findRecordsByFilter('clientes', 'id != ""', '-created', 0, 0)
    for (const c of clientes) {
      const existing = app.findRecordsByFilter(
        'plan_limits',
        `cliente = "${c.id}"`,
        '-created',
        1,
        0,
      )
      if (existing.length > 0) continue
      const rec = new Record(planLimits)
      rec.set('cliente', c.id)
      rec.set('max_usuarios', PLAN_LIMITE.usuarios)
      rec.set('max_lojas', PLAN_LIMITE.lojas)
      rec.set('max_modulos', PLAN_LIMITE.modulos)
      rec.set('max_registros', PLAN_LIMITE.registros)
      rec.set('max_fotos', PLAN_LIMITE.fotos)
      rec.set('modulos_ativos', 'validades')
      app.save(rec)
    }
  },
  (app) => {
    // down: remove as coleções criadas nesta migration
    try {
      app.delete(app.findCollectionByNameOrId('liberacoes_pix'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('plan_limits'))
    } catch (_) {}
  },
)

/// <reference path="../pb_data/types.d.ts" />
// Fase 1 do modelo "Espaço + Créditos" (Pix manual — Opção B):
// - coleção plan_limits: limites do plano enxuto por cliente (1 registro por cliente)
// - coleção liberacoes_pix: solicitações de liberação Pix ("Já paguei") pendentes/histórico
// - backfill idempotente: toda conta existente nasce com os limites do plano enxuto

migrate(
  (app) => {
    const LIMITE_ENXUTO = {
      usuarios: 2,
      lojas: 1,
      modulos: 1,
      registros: 50,
      fotos: 200,
    }

    const clientesCol = app.findCollectionByNameOrId('clientes')
    const usersCol = app.findCollectionByNameOrId('users')

    // Cliente vê apenas os registros da própria conta; perfil 'admin' (Gestor Geral) vê tudo.
    const PROPRIA_OU_ADMIN =
      "@request.auth.id != '' && (@request.body.cliente = @request.auth.cliente || @request.auth.perfil = 'admin')"
    const LISTA_PROPRIA_OU_ADMIN =
      "@request.auth.id != '' && (cliente = @request.auth.cliente || @request.auth.perfil = 'admin')"
    const SOMENTE_ADMIN = "@request.auth.id != '' && @request.auth.perfil = 'admin'"

    // ---------- plan_limits ----------
    try {
      app.findCollectionByNameOrId('plan_limits')
    } catch (_) {
      const planLimits = new Collection({
        name: 'plan_limits',
        type: 'base',
        listRule: LISTA_PROPRIA_OU_ADMIN,
        viewRule: LISTA_PROPRIA_OU_ADMIN,
        createRule: PROPRIA_OU_ADMIN,
        updateRule: SOMENTE_ADMIN,
        deleteRule: null,
        fields: [
          {
            name: 'cliente',
            type: 'relation',
            required: true,
            collectionId: clientesCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'max_usuarios', type: 'number', onlyInt: true, min: 1 },
          { name: 'max_lojas', type: 'number', onlyInt: true, min: 1 },
          { name: 'max_modulos', type: 'number', onlyInt: true, min: 1 },
          { name: 'max_registros', type: 'number', onlyInt: true, min: 1 },
          { name: 'max_fotos', type: 'number', onlyInt: true, min: 1 },
          { name: 'modulos_ativos', type: 'text', required: false, autogeneratePattern: '' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_plan_limits_cliente ON plan_limits (cliente)'],
      })
      app.save(planLimits)
    }

    // ---------- liberacoes_pix ----------
    try {
      app.findCollectionByNameOrId('liberacoes_pix')
    } catch (_) {
      const liberacoes = new Collection({
        name: 'liberacoes_pix',
        type: 'base',
        listRule: LISTA_PROPRIA_OU_ADMIN,
        viewRule: LISTA_PROPRIA_OU_ADMIN,
        createRule: PROPRIA_OU_ADMIN,
        updateRule: SOMENTE_ADMIN,
        deleteRule: null,
        fields: [
          {
            name: 'cliente',
            type: 'relation',
            required: true,
            collectionId: clientesCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'usuario',
            type: 'relation',
            required: false,
            collectionId: usersCol.id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'item', type: 'text', required: true, max: 20, autogeneratePattern: '' },
          { name: 'descricao', type: 'text', required: false, max: 200, autogeneratePattern: '' },
          { name: 'valor_brl', type: 'number', required: false },
          { name: 'status', type: 'text', required: false, max: 20, autogeneratePattern: '' },
          {
            name: 'cliente_nome',
            type: 'text',
            required: false,
            max: 200,
            autogeneratePattern: '',
          },
          {
            name: 'usuario_nome',
            type: 'text',
            required: false,
            max: 200,
            autogeneratePattern: '',
          },
          {
            name: 'usuario_email',
            type: 'text',
            required: false,
            max: 200,
            autogeneratePattern: '',
          },
          {
            name: 'resolvida_por',
            type: 'text',
            required: false,
            max: 200,
            autogeneratePattern: '',
          },
          { name: 'resolvida_em', type: 'text', required: false, max: 40, autogeneratePattern: '' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_liberacoes_pix_cliente ON liberacoes_pix (cliente)',
          'CREATE INDEX idx_liberacoes_pix_status ON liberacoes_pix (status)',
        ],
      })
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
      const planoCol = app.findCollectionByNameOrId('plan_limits')
      const rec = new Record(planoCol)
      rec.set('cliente', c.id)
      rec.set('max_usuarios', LIMITE_ENXUTO.usuarios)
      rec.set('max_lojas', LIMITE_ENXUTO.lojas)
      rec.set('max_modulos', LIMITE_ENXUTO.modulos)
      rec.set('max_registros', LIMITE_ENXUTO.registros)
      rec.set('max_fotos', LIMITE_ENXUTO.fotos)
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

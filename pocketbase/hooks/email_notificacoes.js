// Notificações por e-mail do fluxo de cobrança (Pix manual — Opção B) e do cadastro.
// 1. Cliente clica "Já paguei" (cria liberacoes_pix) → e-mail ao dono (dfarias53@gmail.com).
// 2. Admin clica "Liberar" (liberacoes_pix.status → liberada) → e-mail ao cliente.
// 3. Novo usuário criado no cadastro → e-mail de boas-vindas com o pacote escolhido.
// Nenhuma falha de envio bloqueia a ação: tudo em try/catch silencioso com log no servidor.
// Textos em PT (idioma padrão da plataforma).
// NOTA JSVM: tudo inline; cada callback é executado em VM isolada — helpers duplicados
// dentro de cada callback de propósito.

// ============ 1. Cliente clicou "Já paguei" → aviso ao dono ============
onRecordAfterCreateSuccess((e) => {
  var ADMIN_EMAIL = 'dfarias53@gmail.com'
  var NOME_DONO = 'Dalvani Farias'
  // Espelha INCREMENTO de LiberacoesPixAdmin.tsx
  var INCREMENTO = { usuarios: 5, lojas: 3, modulos: 2, registros: 100, fotos: 500 }
  var ITEM_LABEL = {
    usuarios: 'usuários',
    lojas: 'lojas',
    modulos: 'módulos',
    registros: 'registros',
    fotos: 'fotos',
  }
  var APP_URL = 'https://guia-para-lideres-do-varejo-921a5.goskip.app'

  try {
    var s = e.record
    if (s && s.getString('status') === 'pendente') {
      var esc = function (text) {
        if (!text) return ''
        return String(text)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
      }
      var fmtBrl = function (valor) {
        var n = Number(valor)
        if (!n || isNaN(n)) return ''
        return 'R$ ' + n.toFixed(2).replace('.', ',')
      }
      var enviar = function (destinatario, nomeDest, assunto, html) {
        try {
          var senderAddress = $app.settings().meta.senderAddress || 'no-reply@vivavarejo.com.br'
          var senderName = $app.settings().meta.senderName || 'VivaVarejo Notificações'
          var message = new MailerMessage({
            from: { address: senderAddress, name: senderName },
            to: [{ address: destinatario, name: nomeDest || '' }],
            subject: assunto,
            html: html,
          })
          $app.newMailClient().send(message)
          console.log('[EmailNotificacoes] Enviado "' + assunto + '" para ' + destinatario)
        } catch (err) {
          console.error(
            '[EmailNotificacoes] Falha ao enviar "' + assunto + '" para ' + destinatario + ':',
            err,
          )
        }
      }

      var nome = s.getString('usuario_nome') || 'Cliente'
      var emailCliente = s.getString('usuario_email') || ''
      var item = s.getString('item') || ''
      var descricao = s.getString('descricao') || item
      var valor = fmtBrl(s.get('valor_brl'))
      var qtd = INCREMENTO[item] || 1
      var pedido = '+' + qtd + ' ' + (ITEM_LABEL[item] || item) + (valor ? ' — ' + valor : '')

      var empresa = ''
      try {
        var cli = $app.findRecordById('clientes', s.getString('cliente'))
        if (cli) empresa = cli.getString('nome')
      } catch (_) {}

      var linhas = ''
      var pares = [
        ['Cliente', nome + (empresa ? ' — ' + empresa : '')],
        ['E-mail do cliente', emailCliente || 'não informado'],
        ['Solicitado', pedido],
        ['Descrição', descricao || '—'],
        ['Valor do Pix', valor || 'não informado'],
        ['Data', new Date().toLocaleString('pt-BR')],
      ]
      for (var i = 0; i < pares.length; i++) {
        linhas +=
          '<tr style="border-bottom: 1px solid #E5E7EB;">' +
          '<td style="padding: 10px 14px; font-weight: 600; width: 38%; background: #F7F7F5; color: #374151;">' +
          esc(pares[i][0]) +
          '</td>' +
          '<td style="padding: 10px 14px; color: #1F2937;">' +
          esc(pares[i][1]) +
          '</td></tr>'
      }
      var html =
        '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"></head>' +
        '<body style="margin: 0; padding: 20px; background-color: #F7F7F5; font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif; color: #1F2937;">' +
        '<div style="max-width: 600px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 8px; overflow: hidden;">' +
        '<div style="border-bottom: 2px solid #2563EB; padding: 22px 26px;">' +
        '<div style="font-size: 19px; font-weight: 800; color: #2563EB; letter-spacing: -0.5px;">VIVAVAREJO</div>' +
        '<div style="font-size: 16px; font-weight: 700; color: #1F2937; margin-top: 6px;">Novo pagamento Pix aguardando liberação</div>' +
        '<div style="font-size: 12px; color: #6B7280; margin-top: 4px;">Um cliente clicou em "Já paguei" no painel Meu Plano. Libere na aba Pix do painel admin.</div>' +
        '</div>' +
        '<div style="padding: 22px 26px;">' +
        '<table style="width: 100%; border-collapse: collapse; font-size: 13px; border: 1px solid #E5E7EB;"><tbody>' +
        linhas +
        '</tbody></table>' +
        '<div style="margin-top: 24px; text-align: center;"><a href="' +
        APP_URL +
        '" style="display: inline-block; background: #2563EB; color: #FFFFFF; font-weight: 700; font-size: 14px; padding: 12px 28px; border-radius: 8px; text-decoration: none;">Abrir painel admin</a></div>' +
        '<div style="border-top: 1px solid #E5E7EB; padding-top: 14px; margin-top: 24px; font-size: 11px; color: #6B7280; text-align: center;">Mensagem automática do sistema <strong>VivaVarejo</strong>.</div>' +
        '</div></div></body></html>'

      enviar(ADMIN_EMAIL, NOME_DONO, '[VivaVarejo] Novo pagamento Pix aguardando liberação', html)
    }
  } catch (err) {
    console.error('[EmailNotificacoes] Erro no handler de criação liberacoes_pix:', err)
  }
  e.next()
}, 'liberacoes_pix')

// ============ 2. Admin clicou "Liberar" → e-mail ao cliente ============
onRecordAfterUpdateSuccess((e) => {
  var ADMIN_EMAIL = 'dfarias53@gmail.com'
  var INCREMENTO = { usuarios: 5, lojas: 3, modulos: 2, registros: 100, fotos: 500 }
  var ITEM_LABEL = {
    usuarios: 'usuários',
    lojas: 'lojas',
    modulos: 'módulos',
    registros: 'registros',
    fotos: 'fotos',
  }
  var APP_URL = 'https://guia-para-lideres-do-varejo-921a5.goskip.app'

  try {
    var s = e.record
    var antes = s && s.original ? s.original() : null
    var eraLiberada = antes && antes.getString('status') === 'liberada'
    if (s && !eraLiberada && s.getString('status') === 'liberada') {
      var esc = function (text) {
        if (!text) return ''
        return String(text)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
      }
      var fmtBrl = function (valor) {
        var n = Number(valor)
        if (!n || isNaN(n)) return ''
        return 'R$ ' + n.toFixed(2).replace('.', ',')
      }
      var enviar = function (destinatario, nomeDest, assunto, html) {
        try {
          var senderAddress = $app.settings().meta.senderAddress || 'no-reply@vivavarejo.com.br'
          var senderName = $app.settings().meta.senderName || 'VivaVarejo Notificações'
          var message = new MailerMessage({
            from: { address: senderAddress, name: senderName },
            to: [{ address: destinatario, name: nomeDest || '' }],
            subject: assunto,
            html: html,
          })
          $app.newMailClient().send(message)
          console.log('[EmailNotificacoes] Enviado "' + assunto + '" para ' + destinatario)
        } catch (err) {
          console.error(
            '[EmailNotificacoes] Falha ao enviar "' + assunto + '" para ' + destinatario + ':',
            err,
          )
        }
      }

      var item = s.getString('item') || ''
      var valor = fmtBrl(s.get('valor_brl'))
      var qtd = INCREMENTO[item] || 1
      var ampliado = '+' + qtd + ' ' + (ITEM_LABEL[item] || item) + (valor ? ' — ' + valor : '')

      var emailCliente = s.getString('usuario_email') || ''
      var nomeCliente = s.getString('usuario_nome') || ''
      if (!emailCliente) {
        try {
          var cli = $app.findRecordById('clientes', s.getString('cliente'))
          if (cli) {
            emailCliente = cli.getString('contato')
            if (!nomeCliente) nomeCliente = cli.getString('nome')
          }
        } catch (_) {}
      }

      if (!emailCliente) {
        console.log(
          '[EmailNotificacoes] Liberação ' + s.id + ' sem e-mail do cliente; e-mail não enviado.',
        )
      } else {
        var linhas = ''
        var pares = [
          ['O que foi liberado', ampliado],
          ['Descrição', s.getString('descricao') || '—'],
          ['Valor confirmado', valor || '—'],
          ['Data', new Date().toLocaleString('pt-BR')],
        ]
        for (var i = 0; i < pares.length; i++) {
          linhas +=
            '<tr style="border-bottom: 1px solid #E5E7EB;">' +
            '<td style="padding: 10px 14px; font-weight: 600; width: 38%; background: #F7F7F5; color: #374151;">' +
            esc(pares[i][0]) +
            '</td>' +
            '<td style="padding: 10px 14px; color: #1F2937;">' +
            esc(pares[i][1]) +
            '</td></tr>'
        }
        var html =
          '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"></head>' +
          '<body style="margin: 0; padding: 20px; background-color: #F7F7F5; font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif; color: #1F2937;">' +
          '<div style="max-width: 600px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 8px; overflow: hidden;">' +
          '<div style="border-bottom: 2px solid #2563EB; padding: 22px 26px;">' +
          '<div style="font-size: 19px; font-weight: 800; color: #2563EB; letter-spacing: -0.5px;">VIVAVAREJO</div>' +
          '<div style="font-size: 16px; font-weight: 700; color: #1F2937; margin-top: 6px;">Seu VivaVarejo foi ampliado</div>' +
          '<div style="font-size: 12px; color: #6B7280; margin-top: 4px;">Pagamento Pix confirmado e limite liberado na sua conta.</div>' +
          '</div>' +
          '<div style="padding: 22px 26px;">' +
          '<table style="width: 100%; border-collapse: collapse; font-size: 13px; border: 1px solid #E5E7EB;"><tbody>' +
          linhas +
          '</tbody></table>' +
          '<div style="margin-top: 24px; text-align: center;"><a href="' +
          APP_URL +
          '/meu-plano" style="display: inline-block; background: #2563EB; color: #FFFFFF; font-weight: 700; font-size: 14px; padding: 12px 28px; border-radius: 8px; text-decoration: none;">Verificar em Meu Plano</a></div>' +
          '<div style="border-top: 1px solid #E5E7EB; padding-top: 14px; margin-top: 24px; font-size: 11px; color: #6B7280; text-align: center;">Mensagem automática do sistema <strong>VivaVarejo</strong>.</div>' +
          '</div></div></body></html>'

        enviar(emailCliente, nomeCliente, 'Seu VivaVarejo foi ampliado', html)
      }
    }
  } catch (err) {
    console.error('[EmailNotificacoes] Erro no handler de update liberacoes_pix:', err)
  }
  e.next()
}, 'liberacoes_pix')

// ============ 3. Novo cadastro → e-mail de boas-vindas ao cliente ============
onRecordAfterCreateSuccess((e) => {
  var ADMIN_EMAIL = 'dfarias53@gmail.com'
  var APP_URL = 'https://guia-para-lideres-do-varejo-921a5.goskip.app'
  var NOMES_MODULOS = {
    agenda: 'Agenda & Meu Dia',
    execucao: 'Execução com Foto',
    validades: 'Validades',
    perdas: 'Perdas',
    promotores: 'Promotores & Fornecedores',
    planos_acao: 'Planos de Ação',
  }

  try {
    var u = e.record
    var emailUser = u ? u.getString('email') : ''
    if (u && emailUser && emailUser !== ADMIN_EMAIL) {
      var esc = function (text) {
        if (!text) return ''
        return String(text)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
      }
      var enviar = function (destinatario, nomeDest, assunto, html) {
        try {
          var senderAddress = $app.settings().meta.senderAddress || 'no-reply@vivavarejo.com.br'
          var senderName = $app.settings().meta.senderName || 'VivaVarejo Notificações'
          var message = new MailerMessage({
            from: { address: senderAddress, name: senderName },
            to: [{ address: destinatario, name: nomeDest || '' }],
            subject: assunto,
            html: html,
          })
          $app.newMailClient().send(message)
          console.log('[EmailNotificacoes] Enviado "' + assunto + '" para ' + destinatario)
        } catch (err) {
          console.error(
            '[EmailNotificacoes] Falha ao enviar "' + assunto + '" para ' + destinatario + ':',
            err,
          )
        }
      }

      var pacoteTxt = 'Base'
      var modsTxt = ''
      try {
        var clienteId = u.getString('cliente')
        if (clienteId) {
          var lims = $app.findRecordsByFilter(
            'plan_limits',
            'cliente = "' + clienteId + '"',
            '-created',
            1,
            0,
          )
          if (lims && lims.length > 0) {
            var p = lims[0].getString('pacote')
            if (p) pacoteTxt = p.charAt(0).toUpperCase() + p.slice(1)
            try {
              var mods = lims[0].get('modulos_escolhidos') || []
              var lista = []
              if (Array.isArray(mods)) {
                for (var i = 0; i < mods.length; i++) {
                  if (NOMES_MODULOS[mods[i]]) lista.push(NOMES_MODULOS[mods[i]])
                }
              }
              if (lista.length > 0) modsTxt = lista.join(', ')
            } catch (_) {}
          }
        }
      } catch (_) {}

      var nomeUser = u.getString('name') || 'Cliente'

      var linhas = ''
      var pares = [
        ['E-mail de acesso', emailUser],
        ['Pacote escolhido', pacoteTxt],
        ['Módulos incluídos', modsTxt || 'Agenda & Meu Dia'],
        ['Onde gerenciar', 'Menu "Meu Plano" dentro da plataforma'],
      ]
      for (var j = 0; j < pares.length; j++) {
        linhas +=
          '<tr style="border-bottom: 1px solid #E5E7EB;">' +
          '<td style="padding: 10px 14px; font-weight: 600; width: 38%; background: #F7F7F5; color: #374151;">' +
          esc(pares[j][0]) +
          '</td>' +
          '<td style="padding: 10px 14px; color: #1F2937;">' +
          esc(pares[j][1]) +
          '</td></tr>'
      }
      var html =
        '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"></head>' +
        '<body style="margin: 0; padding: 20px; background-color: #F7F7F5; font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif; color: #1F2937;">' +
        '<div style="max-width: 600px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 8px; overflow: hidden;">' +
        '<div style="border-bottom: 2px solid #2563EB; padding: 22px 26px;">' +
        '<div style="font-size: 19px; font-weight: 800; color: #2563EB; letter-spacing: -0.5px;">VIVAVAREJO</div>' +
        '<div style="font-size: 16px; font-weight: 700; color: #1F2937; margin-top: 6px;">Bem-vindo(a) ao VivaVarejo, ' +
        esc(nomeUser) +
        '</div>' +
        '<div style="font-size: 12px; color: #6B7280; margin-top: 4px;">Sua conta foi criada e já está pronta para uso.</div>' +
        '</div>' +
        '<div style="padding: 22px 26px;">' +
        '<table style="width: 100%; border-collapse: collapse; font-size: 13px; border: 1px solid #E5E7EB;"><tbody>' +
        linhas +
        '</tbody></table>' +
        '<div style="margin-top: 24px; text-align: center;"><a href="' +
        APP_URL +
        '/login" style="display: inline-block; background: #2563EB; color: #FFFFFF; font-weight: 700; font-size: 14px; padding: 12px 28px; border-radius: 8px; text-decoration: none;">Entrar no VivaVarejo</a></div>' +
        '<div style="border-top: 1px solid #E5E7EB; padding-top: 14px; margin-top: 24px; font-size: 11px; color: #6B7280; text-align: center;">Mensagem automática do sistema <strong>VivaVarejo</strong>.</div>' +
        '</div></div></body></html>'

      enviar(emailUser, nomeUser, 'Bem-vindo(a) ao VivaVarejo', html)
    }
  } catch (err) {
    console.error('[EmailNotificacoes] Erro no handler de boas-vindas (users):', err)
  }
  e.next()
}, 'users')

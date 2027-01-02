///
/// Assistente virtual VivaVarejo — ponte HTTP para o agente nativo Skip Cloud (slug: assistente-vivavarejo).
/// Disponível a TODOS os usuários logados (regra: $apis.requireAuth(); user_id é sempre e.auth.id).
///
routerAdd(
  'POST',
  '/backend/v1/assistente/chat',
  (e) => {
    try {
      const userId = e.auth?.id
      if (!userId) return e.unauthorizedError('auth required')

      const body = e.requestInfo().body || {}
      const message = typeof body.message === 'string' ? body.message.trim() : ''
      if (!message) return e.badRequestError('message is required')
      if (message.length > 4000) return e.badRequestError('message too long')

      const result = $ai.agent('assistente-vivavarejo').chat({
        user_id: userId,
        conversation_id: body.conversation_id || null,
        message,
      })

      return e.json(200, {
        conversation_id: result.conversation_id,
        content: result.content,
        message_id: result.message_id,
      })
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'Assistente temporariamente indisponível' })
      }
      if (err instanceof SkipAiAgentsError) {
        const status = err.status || 500
        return e.json(status, { error: status >= 500 ? 'assistente request failed' : err.message })
      }
      if (err instanceof SkipAiError) {
        const status = err.status || 502
        return e.json(status, {
          error: status >= 500 ? 'Assistente temporariamente indisponível' : err.message,
        })
      }
      throw err
    }
  },
  $apis.requireAuth(),
)

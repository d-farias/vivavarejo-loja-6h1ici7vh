import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import type { ProfileType } from '@/types'
import {
  AlertCircle,
  Building2,
  Lock,
  Mail,
  User,
  UserCheck,
  ArrowLeft,
  Phone,
  Briefcase,
  FileText,
  ChevronLeft,
  LayoutGrid,
  Check,
  Copy,
} from 'lucide-react'
import { VAREJO_SEGMENTOS } from '@/components/EnquadramentoClienteCard'
import {
  PasswordStrengthMeter,
  evaluatePasswordStrength,
  MSG_SENHA_REQUISITOS,
} from '@/components/PasswordStrengthMeter'
import { formatPhoneBR } from '@/lib/phone-utils'
import { useI18n } from '@/lib/i18n/context'
import { MODULOS_DISPONIVEIS, type ModuloId, type PacoteId } from '@/lib/modulos'
import { criarSolicitacaoPix, PACOTES_PRECOS } from '@/services/planoService'
import pb from '@/lib/pocketbase/client'
import { CHAVE_PIX } from '@/components/AmpliarPlanoModal'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'

/**
 * Utilitário de máscara de CNPJ brasileira (XX.XXX.XXX/XXXX-XX)
 */
function formatCNPJ(value: string | undefined | null): string {
  if (!value) return ''
  const digits = value.replace(/\D/g, '').slice(0, 14)
  if (digits.length <= 2) return digits
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`
  if (digits.length <= 12)
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`
}

export default function Signup() {
  const { t, locale } = useI18n()
  const { signup } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const location = useLocation()

  // State vindo da Landing Page (/bem-vindo) via query params ou history state
  const stateData =
    (location.state as {
      tipoPessoa?: 'PF' | 'PJ'
      segmento?: string
      profileType?: ProfileType
    }) || {}
  const paramTipo = (searchParams.get('tipo') as 'PF' | 'PJ') || stateData.tipoPessoa
  const paramProfileType = (searchParams.get('perfil') as ProfileType) || stateData.profileType
  const paramSegmento = searchParams.get('segmento') || stateData.segmento

  // Fluxo em 4 passos: (1) cadastro → (2) perfil de negócio → (3) plano → (4) pagamento Pix
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const initialPerfil: 'cpf' | 'cnpj' =
    paramTipo === 'PF' || paramProfileType === 'gerente'
      ? 'cpf'
      : paramTipo === 'PJ' || paramProfileType === 'rede'
        ? 'cnpj'
        : 'cnpj'
  const [selectedPerfil, setSelectedPerfil] = useState<'cpf' | 'cnpj'>(initialPerfil)

  const [loading, setLoading] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // ==================== PASSO 1: DADOS DA CONTA ====================
  const [name, setName] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // ==================== PASSO 2: PERFIL DE NEGÓCIO ====================
  const [cargo, setCargo] = useState('')
  const [empresa, setEmpresa] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [segmento, setSegmento] = useState<string>(paramSegmento || 'Moda e Vestuário')
  const [outroSegmento, setOutroSegmento] = useState<string>(
    paramSegmento && !(VAREJO_SEGMENTOS as readonly string[]).includes(paramSegmento)
      ? paramSegmento
      : '',
  )
  const [infoNegocio, setInfoNegocio] = useState('')

  // ==================== PASSO 3: PLANO E MÓDULOS ====================
  // Pacote padrão: Base (R$39) — 1 módulo incluso. Clientes que escolhem
  // Gestão / Corporativo direto no cadastro podem marcar mais.
  const [pacote, setPacote] = useState<PacoteId>('base')
  const [modulosSelecionados, setModulosSelecionados] = useState<ModuloId[]>(['agenda'])
  const [erroModulos, setErroModulos] = useState('')

  const MAX_MODULOS: Record<PacoteId, number> = { base: 1, gestao: 3, corporativo: 6 }

  // Metadados de exibição dos pacotes (usd/nome). O valor em R$ vem de PACOTES_PRECOS
  // (planoService) — fonte única de preços, compartilhada com a gravação em liberacoes_pix.
  const PRECOS_PACOTE: Record<PacoteId, { usd: number; nomePt: string; nomeEn: string }> = {
    base: { usd: 8, nomePt: 'Essencial', nomeEn: 'Essential' },
    gestao: { usd: 11, nomePt: 'Gestão', nomeEn: 'Management' },
    corporativo: { usd: 15, nomePt: 'Corporativo', nomeEn: 'Corporate' },
  }

  // Copia a chave Pix para a área de transferência (mesmo padrão de AmpliarPlanoModal)
  const copiarChave = async () => {
    try {
      await navigator.clipboard.writeText(CHAVE_PIX)
      toast({ title: t.common.copiado })
    } catch {
      // fallback sem clipboard (navegadores antigos / http)
      const ta = document.createElement('textarea')
      ta.value = CHAVE_PIX
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      toast({ title: t.common.copiado })
    }
  }

  // Passo 3: alternar um módulo na seleção
  const toggleModulo = (id: ModuloId) => {
    setErroModulos('')
    setModulosSelecionados((prev) => {
      if (prev.includes(id)) {
        // Não deixa ficar sem nenhum módulo
        if (prev.length === 1) return prev
        return prev.filter((m) => m !== id)
      }
      const max = MAX_MODULOS[pacote]
      if (prev.length >= max) {
        // Já está no limite do pacote: mantém (sugere ampliar no Meu Plano)
        return prev
      }
      return [...prev, id]
    })
  }

  const irParaPasso2 = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validatePasso1()) return
    setStep(2)
  }

  const irParaPasso3 = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validatePasso2()) return
    setErroModulos('')
    setStep(3)
  }

  const irParaPasso4 = (e: React.FormEvent) => {
    e.preventDefault()
    if (modulosSelecionados.length === 0) {
      setErroModulos(t.signup.step3ErroMinimo)
      return
    }
    setErroModulos('')
    setFieldErrors({})
    setStep(4)
  }

  const validatePasso1 = () => {
    const errors: Record<string, string> = {}
    if (!name.trim()) errors.name = t.signup.errNomeObrigatorio
    if (!telefone.trim()) {
      errors.telefone = t.signup.errTelefoneObrigatorio
    } else if (telefone.replace(/\D/g, '').length < 10) {
      errors.telefone = t.signup.errTelefoneInvalido
    }
    if (!email.trim()) {
      errors.email = t.signup.errEmailObrigatorio
    } else if (!/\S+@\S+.\S+/.test(email)) {
      errors.email = t.signup.errEmailInvalido
    }
    if (!password) {
      errors.password = t.signup.errSenhaObrigatoria
    } else {
      const strength = evaluatePasswordStrength(password)
      if (!strength.isValid) errors.password = t.signup.errSenhaRequisitos
    }
    if (password !== confirmPassword) errors.confirmPassword = t.signup.errSenhasDiferentes
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const validatePasso2 = () => {
    const errors: Record<string, string> = {}
    if (selectedPerfil === 'cnpj' && !empresa.trim()) {
      errors.empresa = t.signup.errEmpresaObrigatoria
    }
    if (selectedPerfil === 'cpf' && !cargo.trim()) {
      errors.cargo = t.signup.errCargoObrigatorio
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    setLoading(true)
    setFieldErrors({})

    const isCPF = selectedPerfil === 'cpf'
    const profileType: ProfileType = isCPF ? 'gerente' : 'rede'
    const tipoPessoa: 'PF' | 'PJ' = isCPF ? 'PF' : 'PJ'

    const finalSegmento = segmento === 'Outro' ? outroSegmento.trim() || 'Outro' : segmento

    try {
      const nomeEmpresaFinal =
        empresa.trim() || (isCPF ? `Operação ${name.trim()}` : `Rede / Loja de ${name.trim()}`)

      const clienteId = await signup(email, password, name, {
        telefone: telefone.trim(),
        cargo: isCPF ? cargo.trim() : undefined,
        cnpj: isCPF ? undefined : cnpj.trim(),
        empresa: nomeEmpresaFinal,
        tipoPessoa,
        segmento: finalSegmento,
        infoNegocio: infoNegocio.trim(),
        gargalos: '',
        inventarioSituacao: '',
        profileType,
        pacote,
        modulos: modulosSelecionados,
      })

      // Registra o 1º pagamento em liberacoes_pix (Opção B — Pix manual) para o
      // dono liberar na aba Pix do painel admin. O hook de e-mail nativo avisa
      // dfarias53@gmail.com no create. Falha aqui NÃO bloqueia a conta criada.
      try {
        const preco = PRECOS_PACOTE[pacote]
        const nomePacote = locale === 'en' ? preco.nomeEn : preco.nomePt
        await criarSolicitacaoPix(
          clienteId,
          'primeiro_pagamento',
          t.signup.step4ItemDesc.replace('{pacote}', nomePacote),
          PACOTES_PRECOS[pacote].precoBrl,
          { id: pb.authStore.record?.id || '', nome: name.trim(), email: email.trim() },
        )
      } catch (pixErr) {
        console.warn('Erro ao registrar solicitação Pix do cadastro:', pixErr)
      }

      toast({
        title: t.signup.step4ToastTitle,
        description: t.signup.step4ToastDesc,
      })

      // Direcionamento pós-cadastro conforme o perfil escolhido:
      // CPF (gerente) -> /meu-dia (enxuto, chão de loja)
      // CNPJ (rede) -> /agenda (amplo, administrativo de rede)
      navigate(isCPF ? '/meu-dia' : '/agenda', { replace: true })
    } catch (err: unknown) {
      const errorObj = err as {
        data?: { data?: Record<string, { message: string }> }
        response?: { data?: Record<string, { message: string }> }
        message?: string
      }
      const errors: Record<string, string> = {}

      const fieldData = errorObj?.data?.data || errorObj?.response?.data
      if (fieldData) {
        if (fieldData.email) {
          const emailMsg = fieldData.email.message
          if (
            emailMsg.toLowerCase().includes('unique') ||
            emailMsg.toLowerCase().includes('already') ||
            emailMsg.toLowerCase().includes('exist')
          ) {
            errors.email = t.signup.errEmailJaCadastrado
          } else {
            errors.email = emailMsg
          }
        }
        if (fieldData.password) {
          errors.password = fieldData.password.message
        }
        if (fieldData.passwordConfirm) {
          errors.confirmPassword = fieldData.passwordConfirm.message
        }
        if (fieldData.name) {
          errors.name = fieldData.name.message
        }
      }

      if (Object.keys(errors).length === 0) {
        const rawMsg = errorObj?.message || ''
        if (
          rawMsg.toLowerCase().includes('already') ||
          rawMsg.toLowerCase().includes('unique') ||
          rawMsg.toLowerCase().includes('email')
        ) {
          errors.general = t.signup.errEmailEmUso
        } else {
          errors.general = rawMsg || t.signup.errFalhaCriarConta
        }
      }

      setFieldErrors(errors)
    } finally {
      setLoading(false)
    }
  }

  const inputCls = (field?: string) =>
    `w-full pl-9 pr-3 py-2 text-sm bg-white border ${
      field && fieldErrors[field]
        ? 'border-rose-500 focus:ring-rose-500/30'
        : 'border-[#E5E7EB] focus:border-[#0F766E]'
    } rounded-xl outline-none focus:ring-2 focus:ring-[#0F766E]/20 text-[#1F2937] placeholder:text-[#9CA3AF]`

  const labelCls = 'block text-xs font-semibold uppercase tracking-wider text-[#374151] mb-1.5'
  const erroCls = 'text-[11px] text-rose-600 mt-1 font-medium'

  return (
    <div className="min-h-[calc(100dvh-140px)] flex items-center justify-center py-10 px-4 bg-[#F7F7F5]">
      <div className="w-full max-w-lg bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 shadow-sm">
        {/* Header com navegação */}
        <div className="flex items-center justify-between mb-4">
          {step !== 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 4 ? 3 : s === 3 ? 2 : 1))}
              className="inline-flex items-center gap-1.5 text-xs text-[#4B5563] hover:text-[#0F766E] font-medium transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.common.back}</span>
            </button>
          ) : (
            <Link
              to="/bem-vindo"
              className="inline-flex items-center gap-1.5 text-xs text-[#4B5563] hover:text-[#1F2937] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.common.backToPresentation}</span>
            </Link>
          )}

          <Link to="/login" className="text-xs font-bold text-[#0F766E] hover:underline">
            {t.common.alreadyHaveAccount}
          </Link>
        </div>

        {/* Indicador de Passos */}
        <div className="flex items-center justify-center gap-2 mb-4 text-[11px] font-semibold text-[#6B7280]">
          {([1, 2, 3, 4] as const).map((n, i) => (
            <React.Fragment key={n}>
              {i > 0 && <span className="text-[#D1D5DB]">→</span>}
              <span
                aria-current={step === n ? 'step' : undefined}
                className={`px-2.5 py-0.5 rounded-full ${
                  step === n ? 'bg-[#0F766E] text-white' : 'bg-gray-100 text-[#9CA3AF]'
                }`}
              >
                {n === 1
                  ? t.signup.step1Badge
                  : n === 2
                    ? t.signup.step2Badge
                    : n === 3
                      ? t.signup.step3Badge
                      : t.signup.step4Badge}
              </span>
            </React.Fragment>
          ))}
        </div>

        {/* Cabeçalho do Card */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#0F766E] flex items-center justify-center text-white mb-3 shadow-sm">
            <div className="w-5 h-5 border-2 border-white rotate-45 transform" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">
            {step === 1
              ? t.signup.step1Title
              : step === 2
                ? selectedPerfil === 'cpf'
                  ? t.signup.step2CpfTitle
                  : t.signup.step2CnpjTitle
                : step === 3
                  ? t.signup.step3Title
                  : t.signup.step4Title}
          </h1>
          <p className="text-xs sm:text-sm text-[#4B5563] mt-1 max-w-sm">
            {step === 1
              ? t.signup.step1Desc
              : step === 2
                ? selectedPerfil === 'cpf'
                  ? t.signup.step2CpfDesc
                  : t.signup.step2CnpjDesc
                : step === 3
                  ? t.signup.step3Desc
                  : t.signup.step4Desc}
          </p>
        </div>

        {/* General Error Banner */}
        {fieldErrors.general && (
          <div className="mb-5 p-3 rounded bg-red-50 border border-red-200 text-[#B91C1C] text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{fieldErrors.general}</span>
          </div>
        )}

        {/* ========================================================= */}
        {/* PASSO 1: DADOS DA CONTA                                    */}
        {/* ========================================================= */}
        {step === 1 && (
          <form onSubmit={irParaPasso2} className="space-y-4">
            {/* Nome completo */}
            <div>
              <label htmlFor="signup-name" className={labelCls}>
                {t.signup.fullName} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="signup-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Carlos Santos"
                  autoComplete="name"
                  className={inputCls('name')}
                  disabled={loading}
                />
              </div>
              {fieldErrors.name && <p className={erroCls}>{fieldErrors.name}</p>}
            </div>

            {/* Telefone */}
            <div>
              <label htmlFor="signup-phone" className={labelCls}>
                {t.signup.phone} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="signup-phone"
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(formatPhoneBR(e.target.value))}
                  placeholder="(00) 90000-0000"
                  autoComplete="tel"
                  className={inputCls('telefone')}
                  disabled={loading}
                />
              </div>
              {fieldErrors.telefone && <p className={erroCls}>{fieldErrors.telefone}</p>}
            </div>

            {/* E-mail */}
            <div>
              <label htmlFor="signup-email" className={labelCls}>
                {t.common.email} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  autoComplete="email"
                  className={inputCls('email')}
                  disabled={loading}
                />
              </div>
              {fieldErrors.email && <p className={erroCls}>{fieldErrors.email}</p>}
            </div>

            {/* Senha */}
            <div>
              <label htmlFor="signup-password" className={labelCls}>
                {t.common.password} <span className="text-rose-500">*</span>{' '}
                <span className="text-[11px] text-[#6B7280] font-normal lowercase">
                  {t.signup.passwordRequirements}
                </span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="signup-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className={inputCls('password')}
                  disabled={loading}
                />
              </div>
              <PasswordStrengthMeter password={password} />
              {fieldErrors.password && <p className={erroCls}>{fieldErrors.password}</p>}
            </div>

            {/* Confirmar senha */}
            <div>
              <label htmlFor="signup-confirm" className={labelCls}>
                {t.common.confirmPassword} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="signup-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className={inputCls('confirmPassword')}
                  disabled={loading}
                />
              </div>
              {fieldErrors.confirmPassword && (
                <p className={erroCls}>{fieldErrors.confirmPassword}</p>
              )}
            </div>

            {/* Ações */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm rounded-xl shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
            >
              {t.common.continue}
            </button>
          </form>
        )}

        {/* ========================================================= */}
        {/* PASSO 2: PERFIL DE NEGÓCIO                                 */}
        {/* ========================================================= */}
        {step === 2 && (
          <form onSubmit={irParaPasso3} className="space-y-4">
            {/* Escolha do tipo de perfil — dois cartões compactos */}
            <div
              className="grid grid-cols-2 gap-2.5"
              role="radiogroup"
              aria-label={t.signup.step2Badge}
            >
              <button
                type="button"
                role="radio"
                aria-checked={selectedPerfil === 'cnpj'}
                onClick={() => setSelectedPerfil('cnpj')}
                className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                  selectedPerfil === 'cnpj'
                    ? 'border-[#0F766E] bg-teal-50/60'
                    : 'border-[#E5E7EB] bg-white hover:border-[#0F766E]'
                }`}
              >
                <Building2
                  className={`w-5 h-5 mb-1.5 ${selectedPerfil === 'cnpj' ? 'text-[#0F766E]' : 'text-[#9CA3AF]'}`}
                />
                <span className="block text-xs font-bold text-[#1F2937]">
                  {t.signup.optionCnpjTitle}
                </span>
                <span className="block text-[10px] font-bold mt-1 text-[#0F766E]">CNPJ</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={selectedPerfil === 'cpf'}
                onClick={() => setSelectedPerfil('cpf')}
                className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                  selectedPerfil === 'cpf'
                    ? 'border-[#0F766E] bg-teal-50/60'
                    : 'border-[#E5E7EB] bg-white hover:border-[#0F766E]'
                }`}
              >
                <UserCheck
                  className={`w-5 h-5 mb-1.5 ${selectedPerfil === 'cpf' ? 'text-[#0F766E]' : 'text-[#9CA3AF]'}`}
                />
                <span className="block text-xs font-bold text-[#1F2937]">
                  {t.signup.optionCpfTitle}
                </span>
                <span className="block text-[10px] font-bold mt-1 text-[#0F766E]">CPF</span>
              </button>
            </div>

            {/* Campos conforme o perfil */}
            {selectedPerfil === 'cnpj' ? (
              <>
                {/* Nome da empresa / rede */}
                <div>
                  <label htmlFor="signup-empresa" className={labelCls}>
                    {t.signup.companyName} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-empresa"
                      type="text"
                      value={empresa}
                      onChange={(e) => setEmpresa(e.target.value)}
                      placeholder="Ex: Supermercados Alvorada Ltda"
                      autoComplete="organization"
                      className={inputCls('empresa')}
                      disabled={loading}
                    />
                  </div>
                  {fieldErrors.empresa && <p className={erroCls}>{fieldErrors.empresa}</p>}
                </div>

                {/* CNPJ (opcional) */}
                <div>
                  <label htmlFor="signup-cnpj" className={labelCls}>
                    {t.signup.cnpj}{' '}
                    <span className="text-[#6B7280] font-normal lowercase">
                      {t.signup.companyOptional}
                    </span>
                  </label>
                  <div className="relative">
                    <FileText className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-cnpj"
                      type="text"
                      value={cnpj}
                      onChange={(e) => setCnpj(formatCNPJ(e.target.value))}
                      placeholder="00.000.000/0000-00"
                      autoComplete="off"
                      className={inputCls()}
                      disabled={loading}
                    />
                  </div>
                </div>
              </>
            ) : (
              /* Cargo (apenas perfil profissional) */
              <div>
                <label htmlFor="signup-cargo" className={labelCls}>
                  {t.signup.role} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="signup-cargo"
                    type="text"
                    value={cargo}
                    onChange={(e) => setCargo(e.target.value)}
                    placeholder="Ex: Gerente de Loja, Encarregado, Líder Operacional..."
                    autoComplete="organization-title"
                    className={inputCls('cargo')}
                    disabled={loading}
                  />
                </div>
                {fieldErrors.cargo && <p className={erroCls}>{fieldErrors.cargo}</p>}
              </div>
            )}

            {/* Segmento de atuação */}
            <div className="space-y-2 p-3 bg-[#F7F7F5] rounded-xl border border-[#E5E7EB]">
              <div>
                <label
                  htmlFor="signup-segmento"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#374151] mb-1"
                >
                  {t.signup.segment}
                </label>
                <select
                  id="signup-segmento"
                  value={
                    (VAREJO_SEGMENTOS as readonly string[]).includes(segmento) ? segmento : 'Outro'
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setSegmento(val)
                    if (val !== 'Outro') setOutroSegmento('')
                  }}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg outline-none text-[#1F2937]"
                >
                  {VAREJO_SEGMENTOS.map((seg) => (
                    <option key={seg} value={seg}>
                      {seg}
                    </option>
                  ))}
                </select>
              </div>

              {segmento === 'Outro' && (
                <div className="pt-1">
                  <label
                    htmlFor="signup-outro-segmento"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#374151] mb-1"
                  >
                    {t.signup.specifySegment}
                  </label>
                  <input
                    id="signup-outro-segmento"
                    type="text"
                    value={outroSegmento}
                    onChange={(e) => setOutroSegmento(e.target.value)}
                    placeholder="Ex: Ótica, Joalheria, etc."
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] focus:border-[#0F766E] rounded-lg outline-none text-[#1F2937]"
                  />
                </div>
              )}

              {/* Informações do negócio (opcional) */}
              <div className="pt-1">
                <label
                  htmlFor="signup-info"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#374151] mb-1"
                >
                  {t.signup.businessInfoLabel}{' '}
                  <span className="text-[#6B7280] font-normal lowercase">
                    {t.signup.companyOptional}
                  </span>
                </label>
                <input
                  id="signup-info"
                  type="text"
                  value={infoNegocio}
                  onChange={(e) => setInfoNegocio(e.target.value)}
                  placeholder={t.signup.businessInfoPlaceholder}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] focus:border-[#0F766E] rounded-xl outline-none focus:ring-2 focus:ring-[#0F766E]/20 text-[#1F2937] placeholder:text-[#9CA3AF]"
                  disabled={loading}
                />
                <p className="text-[11px] text-[#6B7280] mt-1">{t.signup.businessInfoHint}</p>
              </div>
            </div>

            {/* Ações */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={loading}
                className="w-full sm:w-1/3 py-2.5 px-4 bg-white hover:bg-gray-50 border border-[#E5E7EB] text-[#374151] font-semibold text-sm rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                {t.common.back}
              </button>

              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-2/3 py-2.5 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm rounded-xl shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
              >
                {t.common.continue}
              </button>
            </div>
          </form>
        )}

        {/* ========================================================= */}
        {/* PASSO 3: PLANO E MÓDULOS                                   */}
        {/* ========================================================= */}
        {step === 3 && (
          <form onSubmit={irParaPasso4} className="space-y-4">
            {/* Seletor de pacote (define quantos módulos são inclusos) */}
            <fieldset className="p-3 bg-[#F7F7F5] rounded-xl border border-[#E5E7EB]">
              <legend className="text-[11px] font-semibold uppercase tracking-wider text-[#374151] px-1">
                {t.common.meuPlanoTitulo}
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {(['base', 'gestao', 'corporativo'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPacote(p)
                      // Ao reduzir o pacote, corta a seleção ao máximo do novo pacote
                      setModulosSelecionados((prev) => prev.slice(0, MAX_MODULOS[p]))
                      setErroModulos('')
                    }}
                    aria-pressed={pacote === p}
                    className={`py-2 px-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                      pacote === p
                        ? 'bg-[#0F766E] text-white border-[#0F766E]'
                        : 'bg-white text-[#374151] border-[#E5E7EB] hover:border-[#0F766E]'
                    }`}
                  >
                    {p === 'base'
                      ? t.common.planoBase
                      : p === 'gestao'
                        ? t.common.planoGestao
                        : t.common.planoCorporativo}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#6B7280] mt-2 leading-relaxed">
                {pacote === 'corporativo'
                  ? t.signup.step3ModulosIlimitado.replace(
                      '{selecionados}',
                      String(modulosSelecionados.length),
                    )
                  : t.signup.step3ModulosRestantes
                      .replace('{livres}', String(MAX_MODULOS[pacote]))
                      .replace('{selecionados}', String(modulosSelecionados.length))
                      .replace('{max}', String(MAX_MODULOS[pacote]))}
              </p>
            </fieldset>

            {/* Lista de módulos */}
            <div className="space-y-2" role="group" aria-label={t.signup.step3Title}>
              {MODULOS_DISPONIVEIS.map((m) => {
                const ativo = modulosSelecionados.includes(m.id)
                const cheio = !ativo && modulosSelecionados.length >= MAX_MODULOS[pacote]
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="checkbox"
                    aria-checked={ativo}
                    disabled={cheio}
                    onClick={() => toggleModulo(m.id)}
                    className={`w-full text-left p-3 rounded-xl border-2 transition-all flex items-start gap-3 cursor-pointer ${
                      ativo
                        ? 'border-[#0F766E] bg-teal-50/60'
                        : cheio
                          ? 'border-[#E5E7EB] bg-gray-50 opacity-60 cursor-not-allowed'
                          : 'border-[#E5E7EB] bg-white hover:border-[#0F766E]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md border-2 mt-0.5 shrink-0 flex items-center justify-center transition-colors ${
                        ativo ? 'bg-[#0F766E] border-[#0F766E]' : 'bg-white border-[#CBD5E1]'
                      }`}
                      aria-hidden="true"
                    >
                      {ativo && <Check className="w-3.5 h-3.5 text-white" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-[#1F2937]">
                        {t.modulos[m.chaveNome]}
                      </span>
                      <span className="block text-xs text-[#4B5563] mt-0.5 leading-relaxed">
                        {t.modulos[m.chaveDesc]}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>

            {erroModulos && <p className="text-[11px] text-rose-600 font-medium">{erroModulos}</p>}

            {pacote !== 'corporativo' && modulosSelecionados.length >= MAX_MODULOS[pacote] && (
              <div className="p-3 rounded-xl bg-teal-50/80 border border-teal-200 text-xs text-[#0F766E] flex items-start gap-2">
                <LayoutGrid className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="leading-relaxed text-[11px]">{t.signup.step3ModuloExtraAviso}</p>
              </div>
            )}

            {/* Ações */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={loading}
                className="w-full sm:w-1/3 py-2.5 px-4 bg-white hover:bg-gray-50 border border-[#E5E7EB] text-[#374151] font-semibold text-sm rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                {t.common.back}
              </button>

              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-2/3 py-2.5 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm rounded-xl shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
              >
                {t.common.continue}
              </button>
            </div>
          </form>
        )}

        {/* ========================================================= */}
        {/* PASSO 4: PAGAMENTO PIX                                     */}
        {/* ========================================================= */}
        {step === 4 && (
          <div className="space-y-4">
            {/* Erros do signup (ex.: e-mail já usado) — mostrados neste passo */}
            {fieldErrors.email && (
              <p className="text-[11px] text-rose-600 font-medium">{fieldErrors.email}</p>
            )}
            {fieldErrors.password && (
              <p className="text-[11px] text-rose-600 font-medium">{fieldErrors.password}</p>
            )}

            {/* Resumo do pacote escolhido */}
            <div className="p-3 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#374151]">
                {t.common.meuPlanoTitulo}
              </p>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-bold text-[#1F2937]">
                  {locale === 'en' ? PRECOS_PACOTE[pacote].nomeEn : PRECOS_PACOTE[pacote].nomePt}
                </span>
                <span className="text-lg font-bold text-[#0F766E]">
                  {locale === 'en'
                    ? `US$${PRECOS_PACOTE[pacote].usd}`
                    : `R$ ${PACOTES_PRECOS[pacote].precoBrl}`}
                  <span className="text-[11px] font-medium text-[#6B7280]">
                    {locale === 'en' ? '/month' : '/mês'}
                  </span>
                </span>
              </div>
            </div>

            {/* Chave Pix copiável (mesma do fluxo de ampliação) */}
            <div className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] p-3">
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-[#6B7280]">{t.common.ampliarChavePix}</p>
                <p className="text-sm font-medium text-[#1F2937] truncate">{CHAVE_PIX}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={copiarChave}
                aria-label={t.common.copiar}
                className="shrink-0"
              >
                <Copy className="w-3.5 h-3.5 mr-1" />
                {t.common.copiar}
              </Button>
            </div>

            {/* Erros do signup (ex.: e-mail já usado) — mostrados neste passo */}
            {fieldErrors.general && (
              <div className="p-3 rounded bg-red-50 border border-red-200 text-[#B91C1C] text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{fieldErrors.general}</span>
              </div>
            )}

            {/* Ações */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                disabled={loading}
                className="w-full sm:w-1/3 py-2.5 px-4 bg-white hover:bg-gray-50 border border-[#E5E7EB] text-[#374151] font-semibold text-sm rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                {t.common.back}
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="w-full sm:w-2/3 py-2.5 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm rounded-xl shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
              >
                {loading ? t.common.registering : t.signup.step4BtnJaPaguei}
              </button>
            </div>
          </div>
        )}

        {/* Login Link */}
        <div className="mt-6 text-center text-xs text-[#4B5563]">
          {t.common.alreadyHaveAccount}?{' '}
          <Link to="/login" className="text-[#0F766E] font-bold hover:underline">
            {t.common.accessYourAccount}
          </Link>
        </div>
      </div>
    </div>
  )
}

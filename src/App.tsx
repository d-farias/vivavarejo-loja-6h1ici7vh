import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { analyticsService } from '@/services/analyticsService'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from './context/AuthContext'
import { StoreProvider } from './context/StoreContext'
import { PlanoProvider } from './context/PlanoContext'
import MeuPlano from './pages/MeuPlano'
import { I18nProvider } from './lib/i18n/context'
import { ProtectedRoute } from './components/ProtectedRoute'
import { getUserProfileType } from '@/lib/perfil-utils'
import Layout from './components/Layout'
import Index from './pages/Index'
import Rotinas from './pages/Rotinas'
import Agenda from './pages/Agenda'
import { MeuDiaPage } from './pages/MeuDia'
import Equipe from './pages/Equipe'
import Admin from './pages/Admin'
import Promotores from './pages/Promotores'
import Login from './pages/Login'
import Signup from './pages/Signup'

import PreviewPlataforma from './pages/PreviewPlataforma'
import BemVindo from './pages/BemVindo'
import NotFound from './pages/NotFound'
import Validades from './pages/Validades'
import Perdas from './pages/Perdas'
import Comercial from './pages/Comercial'
import AdmRh from './pages/AdmRh'
import Privacidade from './pages/Privacidade'
import Termos from './pages/Termos'
import ModeloNovoPage from './pages/ModeloNovo'

const DocumentTitleSync = () => {
  const location = useLocation()

  useEffect(() => {
    // Garante que a aba do navegador exiba estritamente "VivaVarejo" sem "Skip" em todas as rotas
    if (document.title !== 'VivaVarejo') {
      document.title = 'VivaVarejo'
    }
  }, [location.pathname])

  // Observer de proteção: caso algum código externo/terceiro tente alterar document.title em runtime,
  // restaura imediatamente para 'VivaVarejo' (exceto durante a impressão, que é rápida e permitida).
  useEffect(() => {
    const titleElement = document.querySelector('title')
    if (!titleElement) return

    const observer = new MutationObserver(() => {
      if (document.title !== 'VivaVarejo') {
        document.title = 'VivaVarejo'
      }
    })

    observer.observe(titleElement, { childList: true, characterData: true, subtree: true })
    return () => observer.disconnect()
  }, [])

  // Rastreamento automático de acessos/visitas (inclui visitantes anônimos, contas demo e externos)
  // Desconsidera completamente o Gestor Geral (Dfarias)
  const { user } = useAuth()
  useEffect(() => {
    analyticsService.registrarVisita({
      pagina: location.pathname,
      search: location.search,
      userEmail: user?.email,
      userName: user?.name,
      userPerfil: user?.perfil,
    })
  }, [location.pathname, location.search, user])

  return null
}

function RootRouteRedirect() {
  const { user } = useAuth()
  const profileType = getUserProfileType(user)
  const targetPath = profileType === 'gerente' ? '/meu-dia' : '/agenda'
  return <Navigate to={targetPath} replace />
}

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <I18nProvider>
        <DocumentTitleSync />
        <PlanoProvider>
          <StoreProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <Routes>
                <Route element={<Layout />}>
                  {/* Protected Routes */}
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute>
                        <RootRouteRedirect />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/meu-dia"
                    element={
                      <ProtectedRoute>
                        <MeuDiaPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/agenda"
                    element={
                      <ProtectedRoute>
                        <Agenda />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/rotinas"
                    element={
                      <ProtectedRoute>
                        <Rotinas />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/validades"
                    element={
                      <ProtectedRoute>
                        <Validades />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/perdas"
                    element={
                      <ProtectedRoute>
                        <Perdas />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/comercial"
                    element={
                      <ProtectedRoute>
                        <Comercial />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/adm-rh"
                    element={
                      <ProtectedRoute>
                        <AdmRh />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/equipe"
                    element={
                      <ProtectedRoute>
                        <Equipe />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/promotores"
                    element={
                      <ProtectedRoute>
                        <Promotores />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute>
                        <Admin />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/meu-plano"
                    element={
                      <ProtectedRoute>
                        <MeuPlano />
                      </ProtectedRoute>
                    }
                  />

                  {/* Public Auth Routes */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route path="/cadastro" element={<Signup />} />
                  {/* /teste e /signup-trial foram desativadas — redirecionam para /bem-vindo */}
                  <Route path="/teste" element={<Navigate to="/bem-vindo" replace />} />
                  <Route path="/signup-trial" element={<Navigate to="/bem-vindo" replace />} />
                </Route>

                {/* Public External Landing Page, Preview & Legal */}
                <Route path="/previa" element={<PreviewPlataforma />} />
                <Route path="/preview" element={<PreviewPlataforma />} />
                <Route path="/bem-vindo" element={<BemVindo />} />
                <Route path="/privacidade" element={<Privacidade />} />
                <Route path="/termos" element={<Termos />} />
                <Route path="/modelo-novo" element={<ModeloNovoPage />} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </TooltipProvider>
          </StoreProvider>
        </PlanoProvider>
      </I18nProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App

import { useEffect, useRef, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import MobileTopBar from './components/MobileTopBar.jsx'
import WelcomeSection from './components/WelcomeSection.jsx'
import QuickTools from './components/QuickTools.jsx'
import NotesSummarizer from './components/NotesSummarizer.jsx'
import ContinueLearning from './components/ContinueLearning.jsx'
import LearningActivity from './components/LearningActivity.jsx'
import UpcomingTasks from './components/UpcomingTasks.jsx'
import AICompanion from './components/AICompanion.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import LandingPage from './components/LandingPage.jsx'
import LoginPage from './components/LoginPage.jsx'
import SignupPage from './components/SignupPage.jsx'
import LogoMark from './components/LogoMark.jsx'
import {
  NotesSummarizerView,
  LibraryView,
  PlannedWorkspaceView,
  StudyPlannerView,
  AICompanionView,
} from './components/WorkspaceViews.jsx'
import { fetchCurrentUser, getStoredAuthToken, logoutUser } from './api/authApi.js'

const DESKTOP_BREAKPOINT = 1024

function getRequestedPublicView() {
  if (typeof window === 'undefined') return 'landing'
  const params = new URLSearchParams(window.location.search)
  const requested = params.get('view')
  if (requested === 'login' || requested === 'signup') return requested
  if (requested === 'dashboard') return 'dashboard'
  return 'landing'
}

function getUrlForView(nextView) {
  if (typeof window === 'undefined') return '/'
  const basePath = window.location.pathname || '/'
  if (nextView === 'login') return `${basePath}?view=login`
  if (nextView === 'signup') return `${basePath}?view=signup`
  if (nextView === 'dashboard') return `${basePath}?view=dashboard`
  return basePath
}

function syncUrlForView(nextView, { replace = false } = {}) {
  if (typeof window === 'undefined') return
  const targetUrl = getUrlForView(nextView)
  const currentUrl = `${window.location.pathname || '/'}${window.location.search}`
  if (currentUrl === targetUrl) return
  if (replace) {
    window.history.replaceState({ view: nextView }, '', targetUrl)
  } else {
    window.history.pushState({ view: nextView }, '', targetUrl)
  }
}

const VIEW_TITLES = {
  landing: 'The Learning Studio',
  login: 'Log In — The Learning Studio',
  signup: 'Create Account — The Learning Studio',
  dashboard: 'The Learning Studio — Dashboard',
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredAuthToken()))
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [view, setView] = useState(() => {
    const requested = getRequestedPublicView()
    if (requested === 'dashboard' && !getStoredAuthToken()) {
      return 'login'
    }
    return requested
  })
  const [activeSection, setActiveSection] = useState('home')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [uploadedMaterials, setUploadedMaterials] = useState([])
  const [largeText, setLargeText] = useState(() => localStorage.getItem('studio_large_text') === '1')
  const [highContrastFocus, setHighContrastFocus] = useState(
    () => localStorage.getItem('studio_high_contrast') === '1',
  )

  const fileInputRef = useRef(null)
  const companionInputRef = useRef(null)

  useEffect(() => {
    if (!authLoading) {
      if (getRequestedPublicView() === 'dashboard' && !currentUser) {
        syncUrlForView('login', { replace: true })
      }
      return undefined
    }
    let active = true

    const bootstrapSession = async () => {
      const user = await fetchCurrentUser()
      if (!active) return

      if (user) {
        setCurrentUser(user)
        setView('dashboard')
        syncUrlForView('dashboard', { replace: true })
      } else {
        setCurrentUser(null)
        const requested = getRequestedPublicView()
        const fallbackView = requested === 'dashboard' ? 'login' : requested
        setView(fallbackView)
        syncUrlForView(fallbackView, { replace: true })
      }
      setAuthLoading(false)
    }

    bootstrapSession()
    return () => {
      active = false
    }
  }, [authLoading, currentUser])

  useEffect(() => {
    const handlePopState = () => {
      const requested = getRequestedPublicView()
      if (requested === 'dashboard' && !currentUser) {
        setView('login')
        syncUrlForView('login', { replace: true })
        return
      }
      setView(requested)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [currentUser])

  useEffect(() => {
    document.documentElement.dataset.textSize = largeText ? 'large' : 'normal'
    localStorage.setItem('studio_large_text', largeText ? '1' : '0')
  }, [largeText])

  useEffect(() => {
    document.documentElement.dataset.highContrast = highContrastFocus ? 'true' : 'false'
    localStorage.setItem('studio_high_contrast', highContrastFocus ? '1' : '0')
  }, [highContrastFocus])

  useEffect(() => {
    document.title = VIEW_TITLES[view] || 'The Learning Studio'
  }, [view])

  useEffect(() => {
    if (!drawerOpen) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [drawerOpen])

  const closeDrawer = () => setDrawerOpen(false)

  const switchView = (nextView) => {
    if (nextView === 'dashboard' && !currentUser) {
      setView('login')
      syncUrlForView('login')
      window.scrollTo({ top: 0, behavior: 'auto' })
      return
    }
    setView(nextView)
    syncUrlForView(nextView)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleAuthSuccess = (user) => {
    setCurrentUser(user)
    setActiveSection('home')
    setSettingsOpen(false)
    setDrawerOpen(false)
    setView('dashboard')
    syncUrlForView('dashboard')
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    try {
      await logoutUser()
    } finally {
      setCurrentUser(null)
      setUploadedMaterials([])
      setSettingsOpen(false)
      setDrawerOpen(false)
      setActiveSection('home')
      setView('landing')
      syncUrlForView('landing')
      setIsLoggingOut(false)
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }

  const navigateTo = (sectionId) => {
    if (sectionId === 'settings') {
      setSettingsOpen(true)
      if (window.innerWidth < DESKTOP_BREAKPOINT) closeDrawer()
      return
    }

    setSettingsOpen(false)
    setActiveSection(sectionId)
    if (window.innerWidth < DESKTOP_BREAKPOINT) closeDrawer()
    window.scrollTo({ top: 0, behavior: 'auto' })

    if (sectionId === 'companion') {
      setTimeout(() => companionInputRef.current?.focus(), 100)
    }
  }

  const triggerAddPdf = () => {
    if (activeSection === 'summarizer') {
      fileInputRef.current?.click()
      return
    }
    if (activeSection === 'home') {
      const el = document.getElementById('summarizer-workspace')
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      fileInputRef.current?.click()
      return
    }
    navigateTo('summarizer')
  }

  const handleSummaryReady = (data) => {
    const newMaterial = {
      id: `upload-${Date.now()}`,
      title: data.filename,
      kind: data.file_type.toUpperCase() === 'PDF' ? 'PDF Summary' : 'TXT Summary',
      badge: 'primary',
      date: 'Just now',
      sessionLabel: `Extracted · ${data.total_sentences} sentences`,
      accessedLabel: `${data.short_sentence_count} short · ${data.detailed_sentence_count} detailed`,
      description: data.short_summary.split('\n')[0] || 'Extracted study notes summary.',
      progress: 100,
      progressColor: 'green',
      summaryData: data,
    }
    setUploadedMaterials((prev) => [newMaterial, ...prev.filter((m) => m.title !== data.filename)])
  }

  const renderWorkspace = () => {
    switch (activeSection) {
      case 'summarizer':
        return (
          <NotesSummarizerView
            fileInputRef={fileInputRef}
            onSummaryReady={handleSummaryReady}
            onBackHome={() => navigateTo('home')}
          />
        )

      case 'library':
        return (
          <LibraryView
            uploadedMaterials={uploadedMaterials}
            onAddPdf={triggerAddPdf}
            onBackHome={() => navigateTo('home')}
          />
        )

      case 'quiz':
        return (
          <PlannedWorkspaceView
            workspaceLabel="Quiz & Practice"
            icon="quiz"
            title="Quiz & Practice"
            description="Practice questions and active-recall checks based on your study materials."
            plannedDetail="Quiz & Practice is planned for an upcoming stage of The Learning Studio. You can already upload PDF or TXT notes in the Notes Summarizer to generate concise short and detailed study summaries."
            onOpenSummarizer={() => navigateTo('summarizer')}
            onBackHome={() => navigateTo('home')}
          />
        )

      case 'concepts':
        return (
          <PlannedWorkspaceView
            workspaceLabel="Concept Explorer"
            icon="hub"
            title="Concept Explorer"
            description="Explore key concepts, definitions, and relationships across your study notes."
            plannedDetail="Concept Explorer is planned for a future stage of The Learning Studio. In the meantime, use the Notes Summarizer to extract core definitions and structured explanations from your study materials."
            onOpenSummarizer={() => navigateTo('summarizer')}
            onBackHome={() => navigateTo('home')}
          />
        )

      case 'planner':
        return <StudyPlannerView onBackHome={() => navigateTo('home')} />

      case 'companion':
        return (
          <AICompanionView
            inputRef={companionInputRef}
            onBackHome={() => navigateTo('home')}
          />
        )

      case 'home':
      default:
        return (
          <>
            <WelcomeSection
              user={currentUser}
              onLogout={handleLogout}
              isLoggingOut={isLoggingOut}
              onStartLearning={() => navigateTo('summarizer')}
              onAddPdf={triggerAddPdf}
              onExploreLibrary={() => navigateTo('library')}
            />

            <QuickTools
              onOpenSummarizer={() => navigateTo('summarizer')}
              onOpenQuiz={() => navigateTo('quiz')}
              onExploreConcept={() => navigateTo('concepts')}
              onOpenPlanner={() => navigateTo('planner')}
            />

            <NotesSummarizer fileInputRef={fileInputRef} onSummaryReady={handleSummaryReady} />

            <div id="library" className="lower">
              <ContinueLearning uploadedMaterials={uploadedMaterials} onAddPdf={triggerAddPdf} />
              <div className="lower__side">
                <LearningActivity />
                <UpcomingTasks />
              </div>
            </div>

            <AICompanion inputRef={companionInputRef} />
          </>
        )
    }
  }

  if (authLoading) {
    return (
      <div className="auth-boot" role="status" aria-live="polite">
        <div className="auth-boot__inner">
          <span className="brand-mark brand-mark--md" aria-hidden="true">
            <LogoMark size={20} />
          </span>
          <span className="t-body-md c-variant">Restoring your study session...</span>
        </div>
      </div>
    )
  }

  if (view === 'landing') {
    return (
      <LandingPage
        onOpenLogin={() => switchView('login')}
        onOpenSignup={() => switchView('signup')}
      />
    )
  }

  if (view === 'signup') {
    return (
      <SignupPage
        onSignupSuccess={handleAuthSuccess}
        onGoLogin={() => switchView('login')}
        onBackLanding={() => switchView('landing')}
      />
    )
  }

  if (view === 'login' || !currentUser) {
    return (
      <LoginPage
        onLoginSuccess={handleAuthSuccess}
        onGoSignup={() => switchView('signup')}
        onBackLanding={() => switchView('landing')}
      />
    )
  }

  return (
    <div className="app">
      <a href="#main-workspace" className="skip-link focus-ring">
        Skip to main content
      </a>

      <MobileTopBar isOpen={drawerOpen} onOpen={() => setDrawerOpen(true)} />

      {drawerOpen && <div className="backdrop" aria-hidden="true" onClick={closeDrawer} />}

      <Sidebar
        isOpen={drawerOpen}
        activeId={settingsOpen ? 'settings' : activeSection}
        onSelect={navigateTo}
        onClose={closeDrawer}
        user={currentUser}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      <main id="main-workspace" className="main" tabIndex={-1}>
        <div className="main__inner">{renderWorkspace()}</div>
      </main>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        largeText={largeText}
        onToggleLargeText={() => setLargeText((prev) => !prev)}
        highContrastFocus={highContrastFocus}
        onToggleHighContrast={() => setHighContrastFocus((prev) => !prev)}
      />
    </div>
  )
}

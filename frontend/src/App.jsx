import { useEffect, useRef, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import MobileTopBar from './components/MobileTopBar.jsx'
import HomeOverview from './components/HomeOverview.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import LandingPage from './components/LandingPage.jsx'
import LoginPage from './components/LoginPage.jsx'
import SignupPage from './components/SignupPage.jsx'
import StrokeInterlockLogoPreloader from './components/ui/StrokeInterlockLogoPreloader.jsx'
import NotificationToasts, {
  getWebsiteUrlLabel,
  playNotificationSound,
} from './components/NotificationToasts.jsx'
import UserAvatar from './components/UserAvatar.jsx'
import NavbarAIChat from './components/NavbarAIChat.jsx'
import {
  NotesSummarizerView,
  LibraryView,
  StudyPlannerView,
  InteractiveStudioView,
} from './components/WorkspaceViews.jsx'
import {
  fetchCurrentUser,
  getStoredAuthToken,
  logoutUser,
  removeUserAvatar,
  uploadUserAvatar,
  validateAvatarFile,
} from './api/authApi.js'
import {
  addUserTask,
  createEmptyAnalytics,
  deleteUserTask,
  loadUserAnalytics,
  recordStudioProgress,
  recordStudyMinutes,
  recordSummarizedDocument,
  saveUserAnalytics,
  toggleUserTask,
} from './utils/userAnalytics.js'

const DESKTOP_BREAKPOINT = 768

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
  landing: 'LUMETRIX',
  login: 'LUMETRIX',
  signup: 'LUMETRIX',
  dashboard: 'LUMETRIX',
}

export default function App() {
  const [showIntro, setShowIntro] = useState(true)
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
  const [sidebarExpanded, setSidebarExpanded] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [uploadedMaterials, setUploadedMaterials] = useState([])
  const [studioSession, setStudioSession] = useState(null)
  const [analytics, setAnalytics] = useState(() => createEmptyAnalytics())
  const [toasts, setToasts] = useState([])
  const [notificationHistory, setNotificationHistory] = useState([])
  const [largeText, setLargeText] = useState(() => localStorage.getItem('studio_large_text') === '1')
  const [highContrastFocus, setHighContrastFocus] = useState(
    () => localStorage.getItem('studio_high_contrast') === '1',
  )
  const [theme, setTheme] = useState(() =>
    localStorage.getItem('studio_theme') === 'light' ? 'light' : 'dark',
  )

  const fileInputRef = useRef(null)
  const companionInputRef = useRef(null)
  const avatarInputRef = useRef(null)
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false)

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
    document.documentElement.dataset.theme = theme
    localStorage.setItem('studio_theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))

  useEffect(() => {
    document.title = VIEW_TITLES[view] || 'LUMETRIX'
  }, [view])

  // Load logged-in user's real analytics & record active study minutes while on dashboard
  useEffect(() => {
    if (!currentUser?.email) {
      setAnalytics(createEmptyAnalytics())
      return undefined
    }
    const loaded = loadUserAnalytics(currentUser.email)
    setAnalytics(loaded)

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        setAnalytics((prev) => {
          const next = recordStudyMinutes(prev, 1)
          saveUserAnalytics(currentUser.email, next)
          return next
        })
      }
    }, 60000)

    return () => clearInterval(timer)
  }, [currentUser?.email])

  const updateAnalytics = (updater) => {
    setAnalytics((prev) => {
      const next = updater(prev)
      if (currentUser?.email) {
        saveUserAnalytics(currentUser.email, next)
      }
      return next
    })
  }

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

  const pushNotification = ({ purpose = 'Alert', title, message }) => {
    const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const item = {
      id,
      purpose,
      title,
      message,
      url: getWebsiteUrlLabel(),
      time: nowLabel,
    }
    playNotificationSound()
    setToasts((prev) => [item, ...prev].slice(0, 3))
    setNotificationHistory((prev) => [item, ...prev].slice(0, 20))
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 5500)
  }

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  const handleAuthSuccess = (user, meta = {}) => {
    setCurrentUser(user)
    setActiveSection('home')
    setSettingsOpen(false)
    setDrawerOpen(false)
    setView('dashboard')
    syncUrlForView('dashboard')
    window.scrollTo({ top: 0, behavior: 'auto' })
    pushNotification({
      purpose: meta.isNewUser
        ? 'Welcome Invitation'
        : meta.provider === 'otp'
          ? 'OTP Verified'
          : meta.provider === 'google'
            ? 'Google Sign-In'
            : 'Auth Alert',
      title: `Welcome to LUMETRIX, ${user?.full_name || 'Student'}!`,
      message: meta.isNewUser
        ? `Account saved! A branded Welcome to LUMETRIX invitation email has been prepared for ${user?.email}.`
        : meta.provider === 'google'
          ? `Signed in with Google (${user?.email}).`
          : 'Your LUMETRIX study session is active.',
    })
  }

  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    try {
      await logoutUser()
    } finally {
      setCurrentUser(null)
      setUploadedMaterials([])
      setStudioSession(null)
      setSettingsOpen(false)
      setDrawerOpen(false)
      setActiveSection('home')
      setView('landing')
      syncUrlForView('landing')
      setIsLoggingOut(false)
      window.scrollTo({ top: 0, behavior: 'auto' })
      pushNotification({
        purpose: 'Session Alert',
        title: 'Logged out safely',
        message: 'You have been signed out of LUMETRIX.',
      })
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

    if (sectionId === 'studio') {
      setTimeout(() => companionInputRef.current?.focus(), 100)
    }
  }

  const triggerAddPdf = () => {
    if (activeSection === 'summarizer') {
      fileInputRef.current?.click()
      return
    }
    navigateTo('summarizer')
    setTimeout(() => fileInputRef.current?.click(), 120)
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
    updateAnalytics((prev) => recordSummarizedDocument(prev, data))
    pushNotification({
      purpose: 'Notes Ready',
      title: 'Summary generated',
      message: `${data.filename} (${data.short_sentence_count} short · ${data.detailed_sentence_count} detailed points) added to My Library.`,
    })
  }

  const handleStudioSessionChange = (nextSession) => {
    setStudioSession(nextSession)
    if (nextSession) {
      updateAnalytics((prev) => recordStudioProgress(prev, nextSession))
    }
  }

  const handleAvatarFileChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || isUpdatingAvatar) return

    const validationError = validateAvatarFile(file)
    if (validationError) {
      pushNotification({
        purpose: 'Profile Photo',
        title: 'Invalid image',
        message: validationError,
      })
      return
    }

    setIsUpdatingAvatar(true)
    try {
      const updatedUser = await uploadUserAvatar(file)
      setCurrentUser(updatedUser)
      pushNotification({
        purpose: 'Profile Updated',
        title: 'Profile photo saved',
        message: 'Your new profile picture is now active across LUMETRIX.',
      })
    } catch (err) {
      pushNotification({
        purpose: 'Profile Photo',
        title: 'Upload failed',
        message: err.message || 'Could not upload your profile picture.',
      })
    } finally {
      setIsUpdatingAvatar(false)
    }
  }

  const handleResetAvatar = async () => {
    if (!currentUser?.avatar_url || isUpdatingAvatar) return
    setIsUpdatingAvatar(true)
    try {
      const updatedUser = await removeUserAvatar()
      setCurrentUser(updatedUser)
      pushNotification({
        purpose: 'Profile Updated',
        title: 'Reverted to Gmail default',
        message: 'Your profile now uses your default Gmail avatar.',
      })
    } catch (err) {
      pushNotification({
        purpose: 'Profile Photo',
        title: 'Reset failed',
        message: err.message || 'Could not reset your profile picture.',
      })
    } finally {
      setIsUpdatingAvatar(false)
    }
  }

  const renderWorkspace = () => {
    switch (activeSection) {
      case 'summarizer':
        return (
          <NotesSummarizerView
            fileInputRef={fileInputRef}
            onSummaryReady={handleSummaryReady}
            analytics={analytics}
            onOpenStudio={() => navigateTo('studio')}
          />
        )

      case 'library':
        return (
          <LibraryView
            analytics={analytics}
            onAddPdf={triggerAddPdf}
            onOpenStudio={() => navigateTo('studio')}
          />
        )

      case 'studio':
      case 'quiz':
      case 'companion':
        return (
          <InteractiveStudioView
            session={studioSession}
            onSessionChange={handleStudioSessionChange}
            inputRef={companionInputRef}
            analytics={analytics}
          />
        )

      case 'doubt-chat':
        return (
          <section className="section" aria-label="AI Doubt and Concept Clarification workspace">
            <NavbarAIChat
              mode="workspace"
              isOpen
              studioSession={studioSession}
              onSessionChange={handleStudioSessionChange}
              uploadedMaterials={uploadedMaterials}
              onOpenStudio={() => navigateTo('studio')}
            />
          </section>
        )

      case 'planner':
        return (
          <StudyPlannerView
            analytics={analytics}
            onAddTask={(title, subject) => updateAnalytics((prev) => addUserTask(prev, title, subject))}
            onToggleTask={(id) => updateAnalytics((prev) => toggleUserTask(prev, id))}
            onDeleteTask={(id) => updateAnalytics((prev) => deleteUserTask(prev, id))}
          />
        )

      case 'profile':
        return (
          <section className="section" aria-labelledby="user-dashboard-heading" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--gutter-lg)' }}>
            <div className="card" style={{ padding: 'var(--gutter-xl)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--gutter-md)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--gutter-md)' }}>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  aria-label="Upload profile picture"
                  onChange={handleAvatarFileChange}
                />
                <UserAvatar
                  user={currentUser}
                  size={60}
                  showAddBadge
                  onAddClick={() => avatarInputRef.current?.click()}
                  disabled={isUpdatingAvatar}
                />
                <div>
                  <span className="t-mono c-primary">USER DASHBOARD</span>
                  <h1 id="user-dashboard-heading" className="t-headline-md c-surface">
                    {currentUser?.full_name || 'Student'}
                  </h1>
                  <p className="t-body-sm c-variant">{currentUser?.email || 'The Learning Studio'}</p>
                  {currentUser?.avatar_url && (
                    <button
                      type="button"
                      className="t-label-md c-primary focus-ring"
                      onClick={handleResetAvatar}
                      disabled={isUpdatingAvatar}
                      style={{
                        marginTop: '4px',
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                      }}
                    >
                      Use Gmail default photo
                    </button>
                  )}
                </div>
              </div>
              <button
                type="button"
                className="btn btn--secondary t-label-md focus-ring"
                onClick={handleLogout}
                disabled={isLoggingOut}
                style={{ color: '#c93b3b' }}
              >
                <span>{isLoggingOut ? 'Logging out...' : 'Log out'}</span>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--gutter-md)' }}>
              <div className="card" style={{ padding: 'var(--gutter-lg)', borderTop: '2px solid var(--primary)' }}>
                <span className="t-mono c-primary">LIBRARY</span>
                <h2 className="t-headline-md c-surface" style={{ marginTop: '6px' }}>{uploadedMaterials.length}</h2>
                <p className="t-body-sm c-variant">Uploaded study materials</p>
              </div>
              <div className="card" style={{ padding: 'var(--gutter-lg)', borderTop: '2px solid var(--primary)' }}>
                <span className="t-mono c-primary">WORKSPACE</span>
                <h2 className="t-headline-md c-surface" style={{ marginTop: '6px' }}>Active</h2>
                <p className="t-body-sm c-variant">The Learning Studio</p>
              </div>
              <div className="card" style={{ padding: 'var(--gutter-lg)', borderTop: '2px solid var(--primary)' }}>
                <span className="t-mono c-primary">QUICK ACCESS</span>
                <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn--primary t-label-md" onClick={() => navigateTo('summarizer')}>
                    Summarize Notes
                  </button>
                  <button type="button" className="btn btn--secondary t-label-md" onClick={() => navigateTo('studio')}>
                    AI Quiz &amp; Studio
                  </button>
                  <button type="button" className="btn btn--secondary t-label-md" onClick={() => navigateTo('library')}>
                    My Library
                  </button>
                </div>
              </div>
            </div>
          </section>
        )

      case 'home':
      default:
        return (
          <HomeOverview
            user={currentUser}
            analytics={analytics}
            onOpenSummarizer={() => navigateTo('summarizer')}
            onAddPdf={triggerAddPdf}
            onOpenStudio={() => navigateTo('studio')}
            onOpenLibrary={() => navigateTo('library')}
            onOpenPlanner={() => navigateTo('planner')}
          />
        )

    }
  }

  if (authLoading) {
    return <StrokeInterlockLogoPreloader fullScreen loop />
  }

  const introOverlay = showIntro ? (
    <StrokeInterlockLogoPreloader
      fullScreen
      durationMs={2500}
      onComplete={() => setShowIntro(false)}
    />
  ) : null

  const toastLayer = <NotificationToasts notifications={toasts} onDismiss={dismissToast} />

  if (view === 'landing') {
    return (
      <>
        {introOverlay}
        {toastLayer}
        <LandingPage
          onOpenLogin={() => switchView('login')}
          onOpenSignup={() => switchView('signup')}
        />
      </>
    )
  }

  if (view === 'signup') {
    return (
      <>
        {introOverlay}
        {toastLayer}
        <SignupPage
          onSignupSuccess={handleAuthSuccess}
          onGoLogin={() => switchView('login')}
          onBackLanding={() => switchView('landing')}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </>
    )
  }

  if (view === 'login' || !currentUser) {
    return (
      <>
        {introOverlay}
        {toastLayer}
        <LoginPage
          onLoginSuccess={handleAuthSuccess}
          onGoSignup={() => switchView('signup')}
          onBackLanding={() => switchView('landing')}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </>
    )
  }

  return (
    <div className={`app${sidebarExpanded ? ' app--sidebar-expanded' : ''}`}>
      {introOverlay}
      {toastLayer}
      <a href="#main-workspace" className="skip-link focus-ring">
        Skip to main content
      </a>

      <MobileTopBar
        isOpen={drawerOpen}
        onOpen={() => setDrawerOpen(true)}
        activeNav={activeSection}
        onNavigate={navigateTo}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
        uploadedMaterials={uploadedMaterials}
        studioSession={studioSession}
        onStudioSessionChange={handleStudioSessionChange}
        user={currentUser}
        theme={theme}
        onToggleTheme={toggleTheme}
        notifications={notificationHistory}
        onTestNotification={() =>
          pushNotification({
            purpose: 'Study Reminder',
            title: 'LUMETRIX Notifications Active',
            message: 'You will hear this alert whenever notes are summarized or study milestones complete.',
          })
        }
      />

      {drawerOpen && <div className="backdrop" aria-hidden="true" onClick={closeDrawer} />}

      <Sidebar
        isOpen={drawerOpen}
        isExpanded={sidebarExpanded}
        onToggleExpand={() => setSidebarExpanded((prev) => !prev)}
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

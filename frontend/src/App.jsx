import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell, ChevronDown, ChevronRight, CircleHelp, FileText, FolderOpen, LayoutDashboard,
  LogOut, Menu, Search, ShieldCheck, UserRound, Users, X,
} from 'lucide-react'
import { api, useApi, useSession } from './api'
import { Avatar, Badge, Brand, Empty, Loading, Notice, PageHeading } from './ui'
import { useHub } from './hub'
import { useFormAction } from './shared'
import { Access } from './pages/Access'
import { Dashboard } from './pages/Dashboard'
import { Projects, ProjectDetail } from './pages/Projects'
import { Notifications, Students, Submissions } from './pages/Workspace'


const routeTitle = { projects: 'Projects', submissions: 'Submissions', students: 'Students', verification: 'Verification', notifications: 'Notifications', account: 'My account' }
const roles = { admin: 'Administrator', teacher: 'Teacher', student: 'Student' }

function Shell({ user, onLogout }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [version, setVersion] = useState(0)
  const [query, setQuery] = useState('')
  const account = useRef(null)
  const closeMenu = useRef(null)
  const openMenu = useRef(null)
  const staff = user.role !== 'student'
  const approved = staff || user.verification_status === 'approved'
  const dashboard = useApi('/api/dashboard', version)
  const action = useFormAction(onLogout)
  const unread = dashboard.data?.unread || 0
  const pending = dashboard.data?.stats.pending_students || 0
  const refresh = () => setVersion(n => n + 1)
  const section = location.pathname.split('/')[1]

  useEffect(() => {
    if (!mobileOpen) return
    const media = window.matchMedia('(max-width: 760px)')
    const opener = openMenu.current
    closeMenu.current?.focus()
    function keydown(event) {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    function resize(event) {
      if (!event.matches) setMobileOpen(false)
    }
    window.addEventListener('keydown', keydown)
    media.addEventListener('change', resize)
    return () => {
      window.removeEventListener('keydown', keydown)
      media.removeEventListener('change', resize)
      if (media.matches) opener?.focus()
    }
  }, [mobileOpen])

  function nav(to, Icon, label, count, end = true) {
    return <NavLink className="nav-link" end={end} to={to} onClick={() => setMobileOpen(false)}><Icon size={19} strokeWidth={1.8} /><span>{label}</span>{count > 0 && <span className="nav-count">{count}</span>}</NavLink>
  }

  return <div className="app-shell">
    {!mobileOpen && <a className="skip-link" href="#main-content">Skip to content</a>}
    {mobileOpen && <button type="button" className="menu-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={'sidebar' + (mobileOpen ? ' open' : '')} id="main-nav">
      <Link to="/" className="brand-link" onClick={() => setMobileOpen(false)}><Brand /></Link>
      <button type="button" className="icon-button mobile-close" ref={closeMenu} aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={22} /></button>
      <nav className="sidebar-nav" aria-label="Main navigation">
        <p className="nav-label">WORKSPACE</p>
        {nav('/', LayoutDashboard, 'Dashboard')}
        {approved && nav('/projects', FolderOpen, 'Projects', 0, false)}
        {approved && nav('/submissions', FileText, 'Submissions')}
        {staff && nav('/students', Users, 'Students')}
        {user.role === 'admin' && nav('/verification', ShieldCheck, 'Verification', pending)}
        <p className="nav-label account-label">PERSONAL</p>
        {nav('/notifications', Bell, 'Notifications')}
        {nav('/account', UserRound, 'My account')}
      </nav>
      <div className="sidebar-bottom">
        <div className="workspace-stamp"><span><CircleHelp size={18} /></span><div><strong>CIT Workspace</strong><small>College of Information Technology</small></div></div>
      </div>
    </aside>
    <div className="main-shell" inert={mobileOpen}>
      <header className="topbar">
        <button type="button" className="icon-button mobile-menu" ref={openMenu} aria-label="Open navigation" aria-controls="main-nav" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Menu size={22} /></button>
        <div className="breadcrumb"><Link to="/">Workspace</Link><ChevronRight size={14} /><span>{routeTitle[section] || 'Dashboard'}</span></div>
        <div className="header-actions">
          {approved && <form className="header-search" onSubmit={e => { e.preventDefault(); navigate('/projects' + (query.trim() ? '?q=' + encodeURIComponent(query.trim()) : '')) }}>
            <Search size={17} /><input aria-label="Search workspace projects" placeholder="Search projects…" maxLength={100} value={query} onChange={e => setQuery(e.target.value)} />
          </form>}
          <Link className="icon-button header-bell" to="/notifications" aria-label={unread ? 'Notifications, ' + unread + ' unread' : 'Notifications'}><Bell size={20} />{unread > 0 && <i />}</Link>
          <span className="header-divider" />
          <details className="account-menu" ref={account}>
            <summary aria-label="Account menu"><Avatar name={user.name} /><span><strong>{user.name}</strong><small>{roles[user.role]}</small></span><ChevronDown className="account-chevron" size={15} /></summary>
            <div className="account-popover">
              <Link to="/account" onClick={() => { account.current.open = false }}><UserRound size={17} /> My account</Link>
              <button type="button" disabled={action.busy} onClick={() => action.run(() => api.post('/api/logout'))}><LogOut size={17} /> Sign out</button>
              {action.error && <Notice error>{action.error}</Notice>}
            </div>
          </details>
        </div>
      </header>
      <main className="workspace" id="main-content" tabIndex={-1}><Outlet context={{ user, staff, approved, dashboard, refresh }} /></main>
    </div>
  </div>
}

function Account() {
  const { user, approved } = useHub()
  return <><PageHeading title="My account" subtitle="View your profile and workspace access." />
    <section className="panel profile-panel">
      <div className="profile-person"><Avatar name={user.name} /><div><h2>{user.name}</h2><p>{roles[user.role]}</p></div></div>
      <dl className="profile-details">
        <dt>Email address</dt><dd>{user.email}</dd>
        {user.role === 'student' && <><dt>Student number</dt><dd>{user.student_number}</dd><dt>Verification</dt><dd><Badge value={user.verification_status} /></dd></>}
      </dl>
      {!approved && user.verification_note && <Notice>{user.verification_note}</Notice>}
    </section></>
}

function Protected({ allow, children }) {
  return allow ? children : <Navigate to="/" replace />
}

export default function App() {
  const [session, setSession] = useSession()
  const { user } = session
  if (session.loading) return <div className="app-loading"><Loading /></div>
  const approved = user && (user.role !== 'student' || user.verification_status === 'approved')
  const staff = user && user.role !== 'student'

  return <Routes>
    <Route path="/sign-in" element={user ? <Navigate to="/" replace /> : <Access onAuth={setSession} connectionError={session.error} />} />
    <Route path="/register" element={user ? <Navigate to="/" replace /> : <Access register onAuth={setSession} />} />
    <Route element={user ? <Shell user={user} onLogout={() => setSession(null)} /> : <Navigate to="/sign-in" replace />}>
      <Route index element={<Dashboard />} />
      <Route path="projects" element={<Protected allow={approved}><Projects /></Protected>} />
      <Route path="projects/:id" element={<Protected allow={approved}><ProjectDetail /></Protected>} />
      <Route path="students" element={<Protected allow={staff}><Students /></Protected>} />
      <Route path="verification" element={<Protected allow={user?.role === 'admin'}><Students key="verification" verification /></Protected>} />
      <Route path="submissions" element={<Protected allow={approved}><Submissions /></Protected>} />
      <Route path="notifications" element={<Notifications />} />
      <Route path="account" element={<Account />} />
      <Route path="*" element={<Empty title="Page not found"><Link to="/">Back to dashboard</Link></Empty>} />
    </Route>
  </Routes>
}

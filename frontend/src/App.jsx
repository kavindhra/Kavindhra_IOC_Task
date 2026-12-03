import React, { useEffect, useMemo, useState } from 'react'
import {
  Activity, AlertCircle, ArrowDown, ArrowUp, ArrowUpRight, BarChart3, Bell,
  Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  ClipboardList, Clock3, Command, FileBarChart2, Filter, LayoutDashboard,
  ListFilter, LogOut, Menu, Plus, RefreshCw, Search, Settings, Shield,
  ShieldCheck, Sparkles, Ticket, UserRound, Users, Workflow, X, Zap
} from 'lucide-react'
import api from './api'

const priorities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
const statuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']
const emptyForm = { title: '', description: '', priority: 'MEDIUM' }

const formatDate = value => value
  ? new Date(value).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
  : '—'

const initials = value => (value || '?').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
const readable = value => (value || '').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase())

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('opspulse_user') || 'null')
  } catch {
    return null
  }
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('opspulse_token'))
  const [user, setUser] = useState(readUser)
  const [incidents, setIncidents] = useState([])
  const [engineers, setEngineers] = useState([])
  const [mode, setMode] = useState('login')
  const [auth, setAuth] = useState({ name: '', email: '', password: '' })
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [priorityFilter, setPriorityFilter] = useState('ALL')
  const [sortOrder, setSortOrder] = useState('newest')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [nav, setNav] = useState('Dashboard')
  const [modal, setModal] = useState(false)
  const [detail, setDetail] = useState(null)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [aiForm, setAiForm] = useState({ title: '', description: '' })
  const [aiResult, setAiResult] = useState(null)
  const [toast, setToast] = useState('')
  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const role = user?.role || 'EMPLOYEE'
  const isAdmin = role === 'ADMIN'
  const canUpdateStatus = isAdmin || role === 'ENGINEER'

  const notify = message => {
    setToast(message)
    window.clearTimeout(notify.timeout)
    notify.timeout = window.setTimeout(() => setToast(''), 3500)
  }

  const logout = () => {
    localStorage.removeItem('opspulse_token')
    localStorage.removeItem('opspulse_user')
    setToken(null)
    setUser(null)
    setIncidents([])
    setEngineers([])
    setNav('Dashboard')
  }

  const loadIncidents = async (showLoading = false) => {
    if (!token) return
    if (showLoading) setPageLoading(true)
    try {
      const response = await api.get('/incidents')
      setIncidents(Array.isArray(response.data) ? response.data : [])
    } catch (error) {
      if (error.response?.status === 401) logout()
      else notify(error.response?.data?.message || 'Could not load incidents. Check your connection and try again.')
    } finally {
      setPageLoading(false)
    }
  }

  useEffect(() => {
    if (token) loadIncidents()
  }, [token])

  useEffect(() => {
    if (!token || !['ADMIN', 'ENGINEER'].includes(role)) return
    api.get('/users/engineers')
      .then(response => setEngineers(Array.isArray(response.data) ? response.data : []))
      .catch(error => {
        if (error.response?.status === 401) logout()
      })
  }, [token, role])

  const submitAuth = async event => {
    event.preventDefault()
    setLoading(true)
    try {
      const response = await api.post(`/auth/${mode}`, auth)
      localStorage.setItem('opspulse_token', response.data.token)
      localStorage.setItem('opspulse_user', JSON.stringify(response.data.user))
      setToken(response.data.token)
      setUser(response.data.user)
      notify(mode === 'login' ? 'Welcome back to OpsPulse.' : 'Your account is ready.')
    } catch (error) {
      notify(error.response?.data?.message || 'Unable to sign in. Check your details and try again.')
    } finally {
      setLoading(false)
    }
  }

  const analyze = async source => {
    const data = source === 'assistant' ? aiForm : form
    if (!data.title.trim() || !data.description.trim()) {
      notify('Add an incident title and description before requesting AI analysis.')
      return
    }
    setAiLoading(true)
    setAiResult(null)
    try {
      const response = await api.post('/incidents/ai/analyze', {
        title: data.title,
        description: data.description
      })
      setAiResult(response.data)
      if (source === 'assistant' && response.data.suggestedPriority) {
        setForm(current => ({ ...current, priority: response.data.suggestedPriority }))
      }
    } catch (error) {
      const message = error.response?.data?.message || 'AI analysis is temporarily unavailable. Please try again later.'
      notify(message.includes('quota') ? 'AI usage limit reached. Please try again later.' : message)
    } finally {
      setAiLoading(false)
    }
  }

  const openNew = () => {
    setEditing(null)
    setForm(emptyForm)
    setAiResult(null)
    setModal(true)
  }

  const openEdit = incident => {
    setEditing(incident)
    setForm({ title: incident.title || '', description: incident.description || '', priority: incident.priority || 'MEDIUM' })
    setAiResult(null)
    setModal(true)
  }

  const saveIncident = async event => {
    event.preventDefault()
    if (!form.title.trim() || !form.description.trim()) {
      notify('Complete the required fields before saving.')
      return
    }
    setLoading(true)
    try {
      if (editing) await api.put(`/incidents/${editing.id}`, form)
      else await api.post('/incidents', form)
      setModal(false)
      setEditing(null)
      setForm(emptyForm)
      setAiResult(null)
      await loadIncidents()
      notify(editing ? 'Incident updated.' : 'Incident created.')
    } catch (error) {
      notify(error.response?.data?.message || 'Could not save this incident. Check your permissions and try again.')
    } finally {
      setLoading(false)
    }
  }

  const changeStatus = async (incident, status) => {
    try {
      const response = await api.put(`/incidents/${incident.id}/status`, { status })
      setIncidents(current => current.map(item => item.id === incident.id ? response.data : item))
      if (detail?.id === incident.id) setDetail(response.data)
      notify('Incident status updated.')
    } catch (error) {
      notify(error.response?.data?.message || 'You do not have permission to change this status.')
      await loadIncidents()
    }
  }

  const assignIncident = async (incident, engineerId) => {
    if (!engineerId) return
    try {
      const response = await api.put(`/incidents/${incident.id}/assign/${engineerId}`)
      setIncidents(current => current.map(item => item.id === incident.id ? response.data : item))
      if (detail?.id === incident.id) setDetail(response.data)
      notify('Incident assignment updated.')
    } catch (error) {
      notify(error.response?.data?.message || 'Could not assign this incident.')
      await loadIncidents()
    }
  }

  const deleteIncident = async incident => {
    if (!window.confirm(`Delete “${incident.title}”? This action cannot be undone.`)) return
    try {
      await api.delete(`/incidents/${incident.id}`)
      setIncidents(current => current.filter(item => item.id !== incident.id))
      setDetail(null)
      notify('Incident deleted.')
    } catch (error) {
      notify(error.response?.data?.message || 'Could not delete this incident.')
    }
  }

  const myIncidents = useMemo(() => {
    if (isAdmin) return incidents
    if (role === 'ENGINEER') return incidents.filter(item => item.assigneeId === user?.id)
    return incidents.filter(item => item.reporterId === user?.id)
  }, [incidents, isAdmin, role, user?.id])

  const visibleIncidents = useMemo(() => {
    let rows = nav === 'My Incidents' ? myIncidents : incidents
    rows = rows.filter(item => {
      const matchesQuery = `${item.title || ''} ${item.description || ''} ${item.id || ''}`.toLowerCase().includes(query.toLowerCase())
      return matchesQuery &&
        (statusFilter === 'ALL' || item.status === statusFilter) &&
        (priorityFilter === 'ALL' || item.priority === priorityFilter)
    })
    return [...rows].sort((a, b) => sortOrder === 'newest'
      ? new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      : new Date(a.createdAt || 0) - new Date(b.createdAt || 0))
  }, [incidents, myIncidents, nav, priorityFilter, query, sortOrder, statusFilter])

  useEffect(() => setPage(1), [nav, query, priorityFilter, statusFilter, pageSize])

  const pageCount = Math.max(1, Math.ceil(visibleIncidents.length / pageSize))
  const pagedIncidents = visibleIncidents.slice((page - 1) * pageSize, page * pageSize)
  const count = status => incidents.filter(item => item.status === status).length
  const activeCount = count('OPEN') + count('IN_PROGRESS')
  const criticalCount = incidents.filter(item => item.priority === 'CRITICAL').length
  const completedCount = count('RESOLVED') + count('CLOSED')

  const navigation = [
    { label: 'Dashboard', icon: LayoutDashboard },
    { label: 'All Incidents', icon: Ticket },
    { label: 'My Incidents', icon: ClipboardList },
    { label: 'Create Incident', icon: Plus, action: openNew },
    { label: 'AI Analysis', icon: Sparkles },
    ...(isAdmin ? [{ label: 'Responders', icon: Users }] : []),
    { label: 'Reports & Analytics', icon: FileBarChart2 },
    { label: 'Settings', icon: Settings }
  ]

  if (!token) return <AuthScreen
    mode={mode}
    setMode={setMode}
    auth={auth}
    setAuth={setAuth}
    loading={loading}
    onSubmit={submitAuth}
    toast={toast}
  />

  const title = nav === 'Dashboard' ? 'Good morning' : nav
  const today = new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  return <div className={`app-shell ${sidebarOpen ? 'sidebar-open' : ''}`}>
    {sidebarOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
    <aside className="sidebar">
      <a className="side-brand" href="#dashboard" onClick={event => { event.preventDefault(); setNav('Dashboard'); setSidebarOpen(false) }}>
        <span className="brand-mark"><Activity size={21} strokeWidth={2.5} /></span>
        <span className="brand-name">OpsPulse<span>.</span></span>
      </a>
      <div className="workspace-switcher">
        <span className="workspace-symbol"><Command size={17} /></span>
        <span><b>Operations workspace</b><small>Incident response</small></span>
        <ChevronDown size={15} />
      </div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {navigation.map(({ label, icon: Icon, action }) => <button
          key={label}
          className={`nav-item ${nav === label ? 'active' : ''}`}
          onClick={() => {
            if (action) action()
            else setNav(label)
            setSidebarOpen(false)
          }}
          aria-current={nav === label ? 'page' : undefined}
        >
          <Icon size={18} strokeWidth={1.9} /><span>{label}</span>
          {label === 'All Incidents' && <span className="nav-count">{incidents.length}</span>}
        </button>)}
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-status">
        <span className="status-icon"><Activity size={17} /></span>
        <span><b>Incident service</b><small><i className="online-dot" /> Connected</small></span>
      </div>
      <div className="sidebar-profile">
        <span className="avatar">{initials(user?.name)}</span>
        <span className="profile-copy"><b>{user?.name || 'Workspace user'}</b><small>{readable(role)}</small></span>
        <button className="icon-button profile-logout" onClick={logout} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <div className="topbar-left">
          <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><b>{nav}</b></div>
        </div>
        <div className="topbar-actions">
          <span className="date-display">{today}</span>
          <button className="icon-button" title="Notifications are not configured for this workspace" onClick={() => notify('Notifications are not available in this workspace yet.')} aria-label="Notifications"><Bell size={18} /></button>
          <span className="top-avatar" title={`${user?.name || ''} · ${readable(role)}`}>{initials(user?.name)}</span>
        </div>
      </header>

      <section className="content">
        {nav === 'Dashboard' && <Dashboard
          name={user?.name}
          incidents={incidents}
          query={query}
          setQuery={setQuery}
          loading={pageLoading}
          activeCount={activeCount}
          criticalCount={criticalCount}
          completedCount={completedCount}
          onCreate={openNew}
          onNavigate={setNav}
          onRefresh={() => loadIncidents(true)}
          onOpen={setDetail}
        />}
        {(nav === 'All Incidents' || nav === 'My Incidents') && <IncidentList
          incidents={pagedIncidents}
          total={visibleIncidents.length}
          allTotal={incidents.length}
          page={page}
          pageCount={pageCount}
          pageSize={pageSize}
          query={query}
          setQuery={setQuery}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          priorityFilter={priorityFilter}
          setPriorityFilter={setPriorityFilter}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          setPage={setPage}
          setPageSize={setPageSize}
          loading={pageLoading}
          isAdmin={isAdmin}
          canUpdateStatus={canUpdateStatus}
          engineers={engineers}
          onCreate={openNew}
          onEdit={openEdit}
          onDelete={deleteIncident}
          onStatus={changeStatus}
          onAssign={assignIncident}
          onOpen={setDetail}
          onRefresh={() => loadIncidents(true)}
          myView={nav === 'My Incidents'}
          role={role}
        />}
        {nav === 'AI Analysis' && <AIWorkspace
          form={aiForm}
          setForm={setAiForm}
          result={aiResult}
          loading={aiLoading}
          onAnalyze={() => analyze('assistant')}
          onCreate={() => {
            setForm({ ...emptyForm, title: aiForm.title, description: aiForm.description, priority: aiResult?.suggestedPriority || 'MEDIUM' })
            setModal(true)
          }}
        />}
        {nav === 'Reports & Analytics' && <Analytics incidents={incidents} onNavigate={setNav} />}
        {nav === 'Responders' && isAdmin && <Responders engineers={engineers} incidents={incidents} />}
        {nav === 'Settings' && <SettingsPage user={user} role={role} onLogout={logout} />}
      </section>
      <footer className="app-footer"><span><span className="footer-mark">OP</span> OpsPulse · Incident operations</span><span>Secure workspace · {readable(role)}</span></footer>
    </main>

    {modal && <IncidentModal
      editing={editing}
      form={form}
      setForm={setForm}
      aiResult={aiResult}
      aiLoading={aiLoading}
      loading={loading}
      onAnalyze={() => analyze('incident')}
      onSubmit={saveIncident}
      onClose={() => { setModal(false); setAiResult(null) }}
      onClear={() => { setForm(emptyForm); setAiResult(null) }}
    />}
    {detail && <DetailModal
      incident={detail}
      isAdmin={isAdmin}
      canUpdateStatus={canUpdateStatus}
      onStatus={changeStatus}
      onAssign={assignIncident}
      engineers={engineers}
      onEdit={incident => { setDetail(null); openEdit(incident) }}
      onDelete={deleteIncident}
      onClose={() => setDetail(null)}
    />}
    {toast && <div className="toast" role="status"><CheckCircle2 size={18} /><span>{toast}</span><button aria-label="Dismiss notification" onClick={() => setToast('')}><X size={15} /></button></div>}
  </div>
}

function AuthScreen({ mode, setMode, auth, setAuth, loading, onSubmit, toast }) {
  const [showPassword, setShowPassword] = useState(false)
  return <div className="auth-shell">
    <aside className="auth-aside">
      <a className="auth-brand" href="#home"><span className="brand-mark"><Activity size={21} /></span><span>OpsPulse<span>.</span></span></a>
      <div className="auth-aside-content">
        <span className="auth-overline"><span className="auth-dot" /> INCIDENT RESPONSE, IN FOCUS</span>
        <h1>Clarity when<br />it matters <span>most.</span></h1>
        <p>A dependable workspace for reporting incidents, coordinating responders, and keeping operations moving.</p>
        <div className="auth-highlights">
          <div><ShieldCheck size={18} /><span><b>Role-aware access</b><small>Built around your team permissions</small></span></div>
          <div><Zap size={18} /><span><b>AI-assisted triage</b><small>Helpful context, ready when you are</small></span></div>
          <div><Activity size={18} /><span><b>One incident view</b><small>Stay aligned from report to resolution</small></span></div>
        </div>
      </div>
      <div className="auth-aside-footer">OPERATIONAL VISIBILITY, WITHOUT THE NOISE</div>
    </aside>
    <main className="auth-main">
      <div className="auth-mobile-brand"><span className="brand-mark"><Activity size={20} /></span> OpsPulse<span>.</span></div>
      <div className="auth-form-wrap">
        <div className="auth-eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</div>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create your workspace'}</h2>
        <p className="auth-intro">{mode === 'login' ? 'Sign in to continue to your operations workspace.' : 'Create an account to start managing incidents.'}</p>
        <form onSubmit={onSubmit}>
          {mode === 'register' && <label htmlFor="auth-name">Full name <span className="required" aria-hidden="true" /><input id="auth-name" autoComplete="name" required maxLength={80} value={auth.name} onChange={event => setAuth({ ...auth, name: event.target.value })} placeholder="Alex Morgan" /></label>}
          <label htmlFor="auth-email">Work email <span className="required" aria-hidden="true" /><input id="auth-email" type="email" autoComplete="email" required value={auth.email} onChange={event => setAuth({ ...auth, email: event.target.value })} placeholder="you@company.com" /></label>
          <label htmlFor="auth-password">Password <span className="required" aria-hidden="true" />
            <span className="password-wrap"><input id="auth-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required value={auth.password} onChange={event => setAuth({ ...auth, password: event.target.value })} placeholder="At least 8 characters" /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide' : 'Show'}</button></span>
          </label>
          <button className="button button-primary auth-submit" disabled={loading}>{loading && <span className="spinner" />}{loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}<ArrowUpRight size={17} /></button>
        </form>
        <div className="auth-switch">{mode === 'login' ? 'New to OpsPulse?' : 'Already have an account?'} <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create account' : 'Sign in'}</button></div>
        <div className="auth-security"><ShieldCheck size={16} /><span>Protected with JWT authentication and encrypted passwords.</span></div>
      </div>
      <div className="auth-copyright">OPSPULSE · INCIDENT MANAGEMENT</div>
      {toast && <div className="toast" role="status"><AlertCircle size={18} /><span>{toast}</span></div>}
    </main>
  </div>
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading">
    <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>
    {action}
  </div>
}

function Dashboard({ name, incidents, query, setQuery, loading, activeCount, criticalCount, completedCount, onCreate, onNavigate, onRefresh, onOpen }) {
  const cards = [
    { label: 'Total incidents', value: incidents.length, note: 'Visible in your workspace', icon: Ticket, color: 'blue' },
    { label: 'Open & in progress', value: activeCount, note: 'Require attention', icon: Workflow, color: 'amber' },
    { label: 'Critical priority', value: criticalCount, note: 'Highest-priority incidents', icon: AlertCircle, color: 'red' },
    { label: 'Resolved & closed', value: completedCount, note: 'Completed incidents', icon: CheckCircle2, color: 'green' }
  ]
  const recentIncidents = [...incidents].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
  const recent = query
    ? recentIncidents.filter(item => `${item.title || ''} ${item.description || ''} ${item.id || ''}`.toLowerCase().includes(query.toLowerCase()))
    : recentIncidents.slice(0, 5)
  const priorityData = priorities.map(priority => ({ label: readable(priority), value: incidents.filter(item => item.priority === priority).length, key: priority.toLowerCase() }))
  const statusData = statuses.map(status => ({ label: readable(status), value: incidents.filter(item => item.status === status).length, key: status.toLowerCase() }))
  const maximum = Math.max(1, ...priorityData.map(item => item.value), ...statusData.map(item => item.value))
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return <>
    <PageHeading eyebrow="OPERATIONS OVERVIEW" title={`${greeting}${name ? `, ${name.split(' ')[0]}` : ''}`} description="A clear view of your incident workload and what needs attention." action={<button className="button button-primary" onClick={onCreate}><Plus size={17} /> Create incident</button>} />
    <div className="dashboard-toolbar"><span><span className="live-dot" /> Incident data from your workspace</span><button className="button button-secondary button-small" onClick={onRefresh}><RefreshCw size={15} /> Refresh</button></div>
    <div className="stats-grid">{cards.map(({ label, value, note, icon: Icon, color }) => <article className="stat-card" key={label}>
      <div className="stat-card-top"><span className={`stat-icon ${color}`}><Icon size={18} /></span><span className="stat-context">{note}</span></div><div className="stat-value">{loading ? <span className="skeleton skeleton-number" /> : value}</div><div className="stat-label">{label}</div>
    </article>)}</div>
    <div className="dashboard-grid">
      <section className="panel distribution-panel">
        <div className="panel-heading"><div><h2>Incident distribution</h2><p>Breakdown of incidents currently available to you</p></div><button className="text-button" onClick={() => onNavigate('Reports & Analytics')}>View reports <ArrowUpRight size={15} /></button></div>
        <div className="distribution-columns">
          <div className="distribution-group"><h3>By priority</h3>{priorityData.map(item => <BarRow key={item.label} item={item} maximum={maximum} />)}</div>
          <div className="distribution-group"><h3>By status</h3>{statusData.map(item => <BarRow key={item.label} item={item} maximum={maximum} />)}</div>
        </div>
      </section>
      <section className="panel quick-panel">
        <div className="panel-heading"><div><h2>Quick actions</h2><p>Common tasks for your response workflow</p></div></div>
        <button className="quick-action" onClick={onCreate}><span className="quick-icon"><Plus size={17} /></span><span><b>Report an incident</b><small>Capture a new issue</small></span><ChevronRight size={17} /></button>
        <button className="quick-action" onClick={() => onNavigate('My Incidents')}><span className="quick-icon"><ClipboardList size={17} /></span><span><b>Review my incidents</b><small>Track your work</small></span><ChevronRight size={17} /></button>
        <button className="quick-action" onClick={() => onNavigate('AI Analysis')}><span className="quick-icon"><Sparkles size={17} /></span><span><b>Analyze with AI</b><small>Get triage suggestions</small></span><ChevronRight size={17} /></button>
      </section>
    </div>
    <section className="panel recent-panel">
      <div className="panel-heading"><div><h2>Recent incidents</h2><p>Latest activity from your incident queue</p></div><div className="recent-heading-actions"><div className="search-field dashboard-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search incidents…" aria-label="Search incidents" /></div><button className="text-button" onClick={() => onNavigate('All Incidents')}>View all <ArrowUpRight size={15} /></button></div></div>
      {loading ? <LoadingRows /> : recent.length ? <IncidentTable incidents={recent} compact onOpen={onOpen} /> : <EmptyState title="No incidents yet" description="New incidents reported to your workspace will appear here." />}
    </section>
    <div className="dashboard-note"><Shield size={16} /><span>Incident visibility follows your account permissions. Numbers reflect the records available to your role.</span></div>
  </>
}

function BarRow({ item, maximum }) {
  return <div className="bar-row"><span>{item.label}</span><div className="bar-track"><i className={item.key} style={{ width: `${Math.max(item.value ? 7 : 0, (item.value / maximum) * 100)}%` }} /></div><b>{item.value}</b></div>
}

function IncidentList(props) {
  const { incidents, total, allTotal, page, pageCount, pageSize, query, setQuery, statusFilter, setStatusFilter, priorityFilter, setPriorityFilter, sortOrder, setSortOrder, setPage, setPageSize, loading, isAdmin, canUpdateStatus, engineers, onCreate, onEdit, onDelete, onStatus, onAssign, onOpen, onRefresh, myView, role } = props
  const heading = myView ? (role === 'ENGINEER' ? 'Assigned to me' : 'Reported by me') : 'All incidents'
  return <>
    <PageHeading eyebrow="INCIDENT MANAGEMENT" title={heading} description={myView ? 'Review and track incidents connected to your account.' : 'Search, prioritize, and coordinate incident response.'} action={<button className="button button-primary" onClick={onCreate}><Plus size={17} /> Create incident</button>} />
    <section className="panel incident-panel">
      <div className="list-toolbar">
        <div className="search-field"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search title, description or ID" aria-label="Search incidents" /><kbd>⌘ K</kbd></div>
        <div className="filter-controls">
          <label className="select-control"><ListFilter size={15} /><select aria-label="Filter by status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="ALL">All statuses</option>{statuses.map(status => <option key={status} value={status}>{readable(status)}</option>)}</select></label>
          <label className="select-control"><Filter size={15} /><select aria-label="Filter by priority" value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)}><option value="ALL">All priorities</option>{priorities.map(priority => <option key={priority} value={priority}>{readable(priority)}</option>)}</select></label>
          <label className="select-control sort-control"><select aria-label="Sort by created date" value={sortOrder} onChange={event => setSortOrder(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
          <button className="icon-button refresh-button" onClick={onRefresh} title="Refresh incidents" aria-label="Refresh incidents"><RefreshCw size={16} /></button>
        </div>
      </div>
      <IncidentTable incidents={incidents} loading={loading} onOpen={onOpen} isAdmin={isAdmin} canUpdateStatus={canUpdateStatus} engineers={engineers} onEdit={onEdit} onDelete={onDelete} onStatus={onStatus} onAssign={onAssign} />
      <div className="table-pagination"><span>Showing <b>{total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)}</b> of <b>{total}</b> {total === 1 ? 'incident' : 'incidents'} <span className="pagination-total">· {allTotal} total</span></span>
        <div className="pagination-actions"><label>Rows <select aria-label="Rows per page" value={pageSize} onChange={event => setPageSize(Number(event.target.value))}><option value={8}>8</option><option value={15}>15</option><option value={25}>25</option></select></label><button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={17} /></button><span>Page {page} of {pageCount}</span><button aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage(page + 1)}><ChevronRight size={17} /></button></div>
      </div>
    </section>
  </>
}

function IncidentTable({ incidents, loading, compact = false, onOpen, isAdmin = false, canUpdateStatus = false, engineers = [], onEdit, onDelete, onStatus, onAssign }) {
  if (loading) return <LoadingRows />
  if (!incidents.length) return <EmptyState title="No incidents found" description="Try adjusting your filters, or create a new incident to get started." />
  return <div className="table-scroll"><table className={`incidents-table ${compact ? 'compact-table' : ''}`}>
    <thead><tr><th>INCIDENT</th><th>PRIORITY</th><th>STATUS</th><th>ASSIGNED TO</th><th>CREATED</th><th className="actions-heading">ACTIONS</th></tr></thead>
    <tbody>{incidents.map(incident => <tr key={incident.id}>
      <td><button className="incident-link" onClick={() => onOpen(incident)}><span className={`priority-mark ${String(incident.priority || '').toLowerCase()}`} /><span><b>{incident.title}</b><small>INC-{String(incident.id).padStart(4, '0')} · {incident.reporterName || 'Reporter unavailable'}</small></span></button></td>
      <td><PriorityBadge value={incident.priority} /></td>
      <td><StatusBadge value={incident.status} /></td>
      <td><span className="assignee-cell"><span className="assignee-avatar">{initials(incident.assigneeName)}</span>{incident.assigneeName || <span className="unassigned">Unassigned</span>}</span></td>
      <td><span className="date-cell">{formatDate(incident.createdAt)}</span></td>
      <td><div className="row-actions">
        <button className="row-action-button" onClick={() => onOpen(incident)} aria-label={`View ${incident.title}`} title="View details"><Search size={15} /></button>
        {!compact && isAdmin && <button className="row-action-button" onClick={() => onEdit(incident)} aria-label={`Edit ${incident.title}`} title="Edit incident"><Settings size={15} /></button>}
        {!compact && isAdmin && <button className="row-action-button danger-action" onClick={() => onDelete(incident)} aria-label={`Delete ${incident.title}`} title="Delete incident"><X size={15} /></button>}
        {!compact && canUpdateStatus && <select className="row-status-select" aria-label={`Update status for ${incident.title}`} value={incident.status} onChange={event => onStatus(incident, event.target.value)}>{statuses.map(status => <option key={status} value={status}>{readable(status)}</option>)}</select>}
        {!compact && isAdmin && engineers.length > 0 && <select className="row-status-select assignment-select" aria-label={`Assign ${incident.title}`} value={incident.assigneeId || ''} onChange={event => onAssign(incident, event.target.value)}><option value="">Assign engineer</option>{engineers.map(engineer => <option key={engineer.id} value={engineer.id}>{engineer.name}</option>)}</select>}
      </div></td>
    </tr>)}</tbody>
  </table></div>
}

function PriorityBadge({ value }) {
  return <span className={`priority-badge ${String(value || 'MEDIUM').toLowerCase()}`}><i />{readable(value || 'MEDIUM')}</span>
}

function StatusBadge({ value }) {
  return <span className={`status-badge ${String(value || 'OPEN').toLowerCase()}`}><i />{readable(value || 'OPEN')}</span>
}

function LoadingRows() {
  return <div className="loading-rows" aria-label="Loading incidents">{[0, 1, 2, 3].map(row => <div key={row}><span className="skeleton skeleton-title" /><span className="skeleton skeleton-badge" /><span className="skeleton skeleton-badge" /><span className="skeleton skeleton-date" /></div>)}</div>
}

function EmptyState({ title, description }) {
  return <div className="empty-state"><span className="empty-icon"><CircleHelp size={22} /></span><b>{title}</b><p>{description}</p></div>
}

function AIWorkspace({ form, setForm, result, loading, onAnalyze, onCreate }) {
  return <>
    <PageHeading eyebrow="AI-ASSISTED TRIAGE" title="Incident analysis" description="Get a structured starting point from Gemini before you create an incident." />
    <div className="ai-workspace">
      <section className="panel ai-input-panel"><div className="panel-heading"><div><h2>Describe the incident</h2><p>Include the affected service, symptoms, and observed impact.</p></div><span className="ai-spark"><Sparkles size={18} /></span></div>
        <label className="field-label" htmlFor="ai-title">Incident title <span className="required" aria-hidden="true" /><input id="ai-title" maxLength={140} value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="e.g. Increased latency on checkout API" /></label>
        <label className="field-label" htmlFor="ai-description">Description <span className="required" aria-hidden="true" /><textarea id="ai-description" rows={7} maxLength={3000} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="Describe the impact, affected service, and what you have observed…" /></label>
        <button className="button button-primary" onClick={onAnalyze} disabled={loading}>{loading ? <span className="spinner" /> : <Sparkles size={17} />}{loading ? 'Analyzing incident…' : 'Analyze with Gemini AI'}</button>
        <p className="form-hint"><ShieldCheck size={14} /> AI suggestions are advisory. Review the output before taking action.</p>
      </section>
      <section className="panel ai-result-panel"><div className="panel-heading"><div><h2>Analysis</h2><p>AI-generated triage suggestions</p></div></div>
        {loading ? <div className="ai-loading"><span className="spinner large-spinner" /><b>Reviewing incident details</b><span>Generating a suggested classification and next steps…</span></div>
          : result ? <AIResult result={result} onCreate={onCreate} />
            : <div className="ai-placeholder"><span className="ai-placeholder-icon"><Zap size={22} /></span><b>Analysis appears here</b><p>Enter incident details and select Analyze to receive a suggested priority, likely cause, and troubleshooting steps.</p></div>}
      </section>
    </div>
  </>
}

function AIResult({ result, onCreate }) {
  return <div className="ai-result-content">
    <div className="ai-result-label"><Sparkles size={15} /> GEMINI SUGGESTION</div>
    <div className="ai-suggestion-grid"><div><small>SUGGESTED CATEGORY</small><b>{readable(result.category) || 'Not provided'}</b></div><div><small>SUGGESTED PRIORITY</small><PriorityBadge value={result.suggestedPriority} /></div></div>
    <div className="analysis-section"><h3>Analysis</h3><p>{result.analysis || 'No analysis was provided.'}</p></div>
    <div className="analysis-section"><h3>Likely cause</h3><p>{result.likelyCause || 'No likely cause was provided.'}</p></div>
    <div className="analysis-section"><h3>Recommended troubleshooting</h3>{result.troubleshootingSteps?.length ? <ol>{result.troubleshootingSteps.map((step, index) => <li key={`${step}-${index}`}>{step}</li>)}</ol> : <p>No troubleshooting steps were provided.</p>}</div>
    {onCreate && <button className="button button-primary" onClick={onCreate}><Plus size={16} /> Create incident with these details</button>}
    <p className="ai-disclaimer">AI-generated content can be inaccurate. Confirm suggestions with your response team.</p>
  </div>
}

function IncidentModal({ editing, form, setForm, aiResult, aiLoading, loading, onAnalyze, onSubmit, onClose, onClear }) {
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="modal incident-modal" role="dialog" aria-modal="true" aria-labelledby="incident-modal-title">
      <div className="modal-heading"><div><div className="eyebrow">{editing ? 'UPDATE RECORD' : 'NEW INCIDENT'}</div><h2 id="incident-modal-title">{editing ? 'Edit incident' : 'Create an incident'}</h2><p>Provide clear details to help your team respond.</p></div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></div>
      <form onSubmit={onSubmit}>
        <div className="form-section-title"><span>01</span><div><b>Incident information</b><small>Describe what happened and its impact.</small></div></div>
        <label className="field-label" htmlFor="incident-title">Incident title <span className="required" aria-hidden="true" /><input id="incident-title" maxLength={140} required value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="e.g. Production database connection errors" /></label>
        <label className="field-label" htmlFor="incident-description">Description <span className="required" aria-hidden="true" /><textarea id="incident-description" rows={4} maxLength={3000} required value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="Describe the impact, affected service, and what you have observed…" /><small className="field-count">{form.description.length}/3000</small></label>
        <div className="form-section-title"><span>02</span><div><b>Classification</b><small>Set an initial priority for response.</small></div></div>
        <label className="field-label" htmlFor="incident-priority">Priority<select id="incident-priority" value={form.priority} onChange={event => setForm({ ...form, priority: event.target.value })}>{priorities.slice().reverse().map(priority => <option value={priority} key={priority}>{readable(priority)}</option>)}</select></label>
        <div className="ai-inline-box"><div><span className="ai-inline-icon"><Sparkles size={17} /></span><span><b>Need a triage suggestion?</b><small>Gemini can recommend a category and priority.</small></span></div><button type="button" className="button button-secondary button-small" onClick={onAnalyze} disabled={aiLoading}>{aiLoading ? <span className="spinner" /> : <Zap size={15} />}{aiLoading ? 'Analyzing…' : 'Analyze'}</button></div>
        {aiResult && <AIResult result={aiResult} />}
        <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClear}>Clear form</button><span /><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={loading}>{loading && <span className="spinner" />}{loading ? 'Saving…' : editing ? 'Save changes' : 'Create incident'} {!loading && <ArrowUpRight size={16} />}</button></div>
      </form>
    </section>
  </div>
}

function DetailModal({ incident, isAdmin, canUpdateStatus, engineers, onStatus, onAssign, onEdit, onDelete, onClose }) {
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
      <div className="modal-heading"><div><div className="eyebrow">INC-{String(incident.id).padStart(4, '0')} · INCIDENT DETAILS</div><h2 id="detail-title">{incident.title}</h2><p>Reported by {incident.reporterName || 'Unknown reporter'}</p></div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></div>
      <div className="detail-badges"><PriorityBadge value={incident.priority} /><StatusBadge value={incident.status} /></div>
      <div className="detail-section"><h3>Description</h3><p className="detail-description">{incident.description || 'No description was provided.'}</p></div>
      <div className="detail-meta-grid"><div><small>REPORTED BY</small><b>{incident.reporterName || '—'}</b></div><div><small>ASSIGNED ENGINEER</small><b>{incident.assigneeName || 'Unassigned'}</b></div><div><small>CREATED</small><b>{formatDate(incident.createdAt)}</b></div><div><small>LAST UPDATED</small><b>{formatDate(incident.updatedAt)}</b></div></div>
      {(isAdmin || canUpdateStatus) && <div className="detail-controls">
        {canUpdateStatus && <label className="field-label">Update status<select value={incident.status} onChange={event => onStatus(incident, event.target.value)}>{statuses.map(status => <option key={status} value={status}>{readable(status)}</option>)}</select></label>}
        {isAdmin && engineers.length > 0 && <label className="field-label">Assign engineer<select value={incident.assigneeId || ''} onChange={event => onAssign(incident, event.target.value)}><option value="">Unassigned</option>{engineers.map(engineer => <option key={engineer.id} value={engineer.id}>{engineer.name}</option>)}</select></label>}
      </div>}
      <div className="modal-actions">{isAdmin && <><button className="button button-danger" onClick={() => onDelete(incident)}>Delete</button><button className="button button-secondary" onClick={() => onEdit(incident)}>Edit incident</button></>}<span /><button className="button button-primary" onClick={onClose}>Done</button></div>
    </section>
  </div>
}

function Analytics({ incidents, onNavigate }) {
  const priorityData = priorities.map(priority => ({ label: readable(priority), value: incidents.filter(item => item.priority === priority).length, key: priority.toLowerCase() }))
  const statusData = statuses.map(status => ({ label: readable(status), value: incidents.filter(item => item.status === status).length, key: status.toLowerCase() }))
  const workload = Object.entries(incidents.reduce((accumulator, item) => {
    if (item.assigneeName) accumulator[item.assigneeName] = (accumulator[item.assigneeName] || 0) + 1
    return accumulator
  }, {})).map(([label, value]) => ({ label, value, key: 'blue' })).sort((a, b) => b.value - a.value).slice(0, 6)
  const monthBuckets = Array.from({ length: 6 }, (_, index) => {
    const date = new Date()
    date.setDate(1)
    date.setMonth(date.getMonth() - (5 - index))
    return { label: date.toLocaleDateString([], { month: 'short' }), month: date.getMonth(), year: date.getFullYear(), value: 0 }
  })
  incidents.forEach(item => {
    if (!item.createdAt) return
    const date = new Date(item.createdAt)
    const bucket = monthBuckets.find(month => month.month === date.getMonth() && month.year === date.getFullYear())
    if (bucket) bucket.value += 1
  })
  const max = Math.max(1, ...priorityData.map(item => item.value), ...statusData.map(item => item.value), ...workload.map(item => item.value), ...monthBuckets.map(item => item.value))
  const totalResolved = incidents.filter(item => ['RESOLVED', 'CLOSED'].includes(item.status)).length
  const resolutionRate = incidents.length ? Math.round((totalResolved / incidents.length) * 100) : 0
  return <>
    <PageHeading eyebrow="REPORTING" title="Reports & analytics" description="Operational summaries derived from the incident records available to your account." action={<button className="button button-secondary" onClick={() => onNavigate('All Incidents')}><Ticket size={16} /> View incidents</button>} />
    <div className="analytics-summary"><div><span className="summary-icon"><Ticket size={18} /></span><span><small>INCIDENTS IN VIEW</small><b>{incidents.length}</b></span></div><div><span className="summary-icon summary-green"><Check size={18} /></span><span><small>RESOLVED OR CLOSED</small><b>{totalResolved} <small className="summary-rate">({resolutionRate}%)</small></b></span></div><div><span className="summary-icon summary-blue"><Clock3 size={18} /></span><span><small>OPEN WORK</small><b>{incidents.filter(item => ['OPEN', 'IN_PROGRESS'].includes(item.status)).length}</b></span></div></div>
    <div className="analytics-grid">
      <AnalyticsPanel title="Incidents created" description="Monthly count over the last six months" className="timeline-panel"><div className="chart-bars">{monthBuckets.map(month => <div key={`${month.label}-${month.year}`}><span className="chart-value">{month.value}</span><i style={{ height: `${Math.max(month.value ? 12 : 3, (month.value / max) * 100)}%` }} /><small>{month.label}</small></div>)}</div></AnalyticsPanel>
      <AnalyticsPanel title="By priority" description="Distribution across priority levels"><AnalyticsRows items={priorityData} max={max} /></AnalyticsPanel>
      <AnalyticsPanel title="By status" description="Current incident lifecycle"><AnalyticsRows items={statusData} max={max} /></AnalyticsPanel>
      <AnalyticsPanel title="Engineer workload" description="Assigned incident count by engineer">{workload.length ? <AnalyticsRows items={workload} max={max} /> : <p className="analytics-empty">No assigned incidents are available in this view.</p>}</AnalyticsPanel>
    </div>
    <p className="analytics-disclaimer"><CircleHelp size={15} /> Trend and workload views are calculated from available incident records. Category analytics and historical snapshots are not provided by the current API.</p>
  </>
}

function AnalyticsPanel({ title, description, children, className = '' }) {
  return <section className={`panel analytics-panel ${className}`}><div className="panel-heading"><div><h2>{title}</h2><p>{description}</p></div><BarChart3 size={17} className="analytics-panel-icon" /></div>{children}</section>
}

function AnalyticsRows({ items, max }) {
  return <div className="analytics-rows">{items.map(item => <BarRow key={item.label} item={item} maximum={max} />)}</div>
}

function Responders({ engineers, incidents }) {
  const assignedCount = engineer => incidents.filter(item => item.assigneeId === engineer.id).length
  return <>
    <PageHeading eyebrow="TEAM DIRECTORY" title="Responders" description="Available engineer accounts and their current assigned incident count." />
    <div className="responder-note"><ShieldCheck size={17} /><span>This directory is read-only. User creation and account administration are not supported by the current API.</span></div>
    <section className="panel responders-panel"><div className="panel-heading"><div><h2>Engineers</h2><p>{engineers.length} engineer accounts available for assignment</p></div><Users size={18} className="analytics-panel-icon" /></div>
      {engineers.length ? <div className="responder-grid">{engineers.map(engineer => <article className="responder-card" key={engineer.id}><span className="responder-avatar">{initials(engineer.name)}</span><div className="responder-info"><b>{engineer.name}</b><span>{engineer.email}</span></div><span className="workload-count"><b>{assignedCount(engineer)}</b><small>assigned</small></span></article>)}</div> : <EmptyState title="No engineers available" description="Engineer accounts will appear here when the directory contains them." />}
    </section>
  </>
}

function SettingsPage({ user, role, onLogout }) {
  return <>
    <PageHeading eyebrow="ACCOUNT PREFERENCES" title="Settings" description="View your account details and access level." />
    <section className="panel settings-panel"><div className="settings-section-head"><span className="settings-icon"><UserRound size={19} /></span><div><h2>Profile information</h2><p>Your OpsPulse account details</p></div></div>
      <div className="settings-fields"><div><small>FULL NAME</small><b>{user?.name || '—'}</b></div><div><small>EMAIL ADDRESS</small><b>{user?.email || '—'}</b></div><div><small>ACCOUNT ROLE</small><b><span className="role-pill">{readable(role)}</span></b></div></div>
      <div className="settings-section-head access-section"><span className="settings-icon"><ShieldCheck size={19} /></span><div><h2>Access and security</h2><p>Your role determines the incident actions available in this workspace.</p></div></div>
      <div className="settings-access-note"><Shield size={17} /><span>Authentication is managed by the OpsPulse API using your existing secure session.</span></div>
      <div className="settings-actions"><button className="button button-danger" onClick={() => { if (window.confirm('Sign out of OpsPulse?')) onLogout() }}><LogOut size={16} /> Sign out</button></div>
    </section>
  </>
}

export default App

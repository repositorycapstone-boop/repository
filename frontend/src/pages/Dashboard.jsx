import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowRight, CalendarDays, CircleCheck, FileText, FolderOpen, Plus, ShieldCheck, Sparkles } from 'lucide-react'
import { useHub } from '../hub'
import { Badge, Empty, EventRow, HeroArt, Loading, Notice, PageHeading, ProjectCard, Tile } from '../ui'

export function Dashboard() {
  const { user, staff, approved, dashboard } = useHub()
  const first = user.name.trim().split(/\s+/)[0]
  const [today] = useState(() => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()))
  const stats = dashboard.data?.stats
  const metrics = stats && [
    ['Total Projects', stats.projects, FolderOpen, 'indigo', 'Projects in your workspace', '/projects'],
    ['In Progress', stats.in_progress, Activity, 'blue', 'Active project work', '/projects?status=in_progress'],
    ['Completed', stats.completed, CircleCheck, 'mint', 'Projects that have wrapped up', '/projects?status=completed'],
    ['Submissions', stats.submissions, FileText, 'lavender', 'Work submitted for review', '/submissions'],
  ]
  return <>
    <PageHeading title="Dashboard" subtitle="Here’s what’s happening across your academic workspace." action={<span className="today"><CalendarDays size={16} />{today}</span>} />
    <section className="hero">
      <HeroArt />
      <div className="hero-content">
        <span className="hero-kicker"><Sparkles size={14} /> ACADEMIC WORKSPACE</span>
        <h2>Welcome back, {first}!</h2>
        <p>{approved ? 'Manage projects, track submissions, and stay connected with your CIT community in one place.' : 'Check the status of your account as you get started with ProjectHub.'}</p>
        <Link className="button hero-button" to={approved ? '/projects' : '/account'}>{approved ? 'Browse projects' : 'View my account'} <ArrowRight size={17} /></Link>
      </div>
    </section>
    {!approved && <section className="panel verification-summary">
      <Tile icon={ShieldCheck} tone="amber" /><div><h2>Student verification</h2><p>{user.verification_status === 'pending' ? 'An administrator will review your student ID. You’ll receive an email once a decision is made.' : user.verification_note || 'Your verification request was rejected. Contact your administrator for help.'}</p></div><Badge value={user.verification_status} />
    </section>}
    {dashboard.error && <Notice error>{dashboard.error}</Notice>}
    {dashboard.loading && <Loading />}
    {approved && metrics && <>
      <div className="stats-grid">{metrics.map(([label, number, icon, tone, description, to]) => <Link key={label} to={to} className="stat-card">
        <Tile icon={icon} tone={tone} /><div className="stat-body"><p>{label}</p><strong>{number}</strong></div>
        <span className="stat-caption">{description}</span>
      </Link>)}</div>
      <div className="dashboard-columns">
        <section>
          <div className="section-heading"><div><h2>Recent projects</h2><p>Pick up where your workspace left off.</p></div><Link className="text-link" to="/projects">View all projects <ArrowRight size={16} /></Link></div>
          {dashboard.data.projects.length ? <div className="project-grid">{dashboard.data.projects.map(project => <ProjectCard key={project.id} project={project} />)}</div>
            : <Empty icon={FolderOpen} title="No projects yet">{staff && <Link className="text-link" to="/projects?new=1"><Plus size={16} /> Create a project</Link>}</Empty>}
        </section>
        <section>
          <div className="section-heading"><div><h2>Recent activity</h2><p>The latest from your workspace.</p></div></div>
          <div className="panel activity-panel">
            {dashboard.data.activity.length ? dashboard.data.activity.map(event => <EventRow key={event.id} event={event} />)
              : <Empty icon={Activity} title="No activity yet">Workspace updates will appear here.</Empty>}
            <Link className="activity-all" to="/notifications">View notifications <ArrowRight size={16} /></Link>
          </div>
        </section>
      </div>
    </>}
    <footer className="workspace-footer"><span>CIT ProjectHub</span><span>College of Information Technology</span></footer>
  </>
}

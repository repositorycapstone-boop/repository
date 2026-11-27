import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, ArrowDownToLine, ArrowLeft, ArrowRight, BarChart3, Bell, CalendarDays, Check,
  ChevronLeft, ChevronRight, Code2, FileText, FolderOpen, GraduationCap, Inbox, Layers3,
  MessageSquare, Network, Palette, Search, ShieldCheck, Smartphone, Users, X,
} from 'lucide-react'
import { api } from './api'
import { dateLabel, projectStatuses, submissionStatuses, useFormAction, verificationStatuses } from './shared'

const categoryStyle = {
  'Web Development': [Code2, 'indigo'], 'Mobile Development': [Smartphone, 'mint'],
  'UI/UX Design': [Palette, 'lavender'], 'Data & Analytics': [BarChart3, 'amber'],
  Networking: [Network, 'blue'], Other: [Layers3, 'slate'],
}
const eventStyle = {
  student_registered: [Users, 'lavender', 'applied for verification'],
  submission_created: [FileText, 'blue', 'submitted work for'],
  submission_reviewed: [Check, 'mint', 'reviewed a submission for'],
  project_status_changed: [Check, 'mint', 'updated the status of'],
  project_updated: [Activity, 'indigo', 'updated'],
  project_created: [FolderOpen, 'amber', 'created'],
  comment_created: [MessageSquare, 'lavender', 'commented on'],
  verification_approved: [ShieldCheck, 'mint', 'approved your verification'],
  verification_rejected: [ShieldCheck, 'amber', 'reviewed your verification'],
}

function relativeTime(date) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(date)) / 60000))
  if (minutes < 60) return minutes + 'm ago'
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h ago'
  if (minutes < 10080) return Math.floor(minutes / 1440) + 'd ago'
  return dateLabel(date)
}

export function Brand() {
  return <div className="brand"><span className="brand-mark"><GraduationCap size={25} strokeWidth={1.8} /></span><span><strong>CIT ProjectHub</strong><small>ACADEMIC WORKSPACE</small></span></div>
}

export function Avatar({ name, tone = 'indigo' }) {
  return <span className={'avatar ' + tone} aria-hidden="true">{name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('')}</span>
}

export function Tile({ icon: Icon, tone = 'indigo' }) {
  return <span className={'icon-tile ' + tone}><Icon size={21} strokeWidth={1.85} /></span>
}

export function CategoryTile({ category }) {
  const [icon, tone] = categoryStyle[category] || categoryStyle.Other
  return <Tile icon={icon} tone={tone} />
}

export function Badge({ value }) {
  return <span className={'badge ' + value}><i />{projectStatuses[value] || submissionStatuses[value] || verificationStatuses[value] || value}</span>
}

export function ProjectCard({ project }) {
  return <Link className="project-card" to={'/projects/' + project.id}>
    <div className="project-card-top"><CategoryTile category={project.category} /><Badge value={project.status} /></div>
    <span className="project-category">{project.category}</span>
    <h3>{project.title}</h3>
    <p>{project.description}</p>
    <div className="project-meta">
      <span><CalendarDays size={15} />{dateLabel(project.due_date)}</span>
      <span title="Submissions"><Users size={16} /><span className="sr-only">Submissions: </span>{project.submissions_count}</span>
      <ArrowRight size={16} className="card-arrow" />
    </div>
  </Link>
}

export function EventRow({ event, action }) {
  const [Icon, tone, verb] = eventStyle[event.type] || [Bell, 'indigo', 'updated']
  return <div className={'event-row' + (event.pivot && !event.pivot.read_at ? ' unread' : '')}>
    <span className={'event-icon ' + tone}><Icon size={17} strokeWidth={1.85} /></span>
    <div className="event-copy">
      <p><strong>{event.actor?.name || 'ProjectHub'}</strong> {verb}{event.project_id ? <> <Link to={'/projects/' + event.project_id}>{event.subject}</Link></> : '.'}</p>
      <time dateTime={event.created_at}>{relativeTime(event.created_at)}</time>
    </div>
    {action}
  </div>
}

export function Notice({ children, error = false }) {
  return <p className={'notice' + (error ? ' error' : '')} role={error ? 'alert' : 'status'}>{children}</p>
}

export function Loading() {
  return <div className="empty loading" role="status"><span className="spinner" /> Loading workspace…</div>
}

export function Empty({ icon: Icon = Inbox, title, children }) {
  return <div className="empty"><Tile icon={Icon} /><strong>{title}</strong>{children && <p>{children}</p>}</div>
}

export function PageHeading({ title, subtitle, action, back }) {
  return <div className="page-heading">
    <div>{back && <Link className="back-link" to={back}><ArrowLeft size={15} /> Back to projects</Link>}
      <h1>{title}</h1><p>{subtitle}</p>
    </div>{action}
  </div>
}

export function SearchBox({ value, onChange, placeholder = 'Search projects…', label = 'Search projects' }) {
  const id = useId()
  return <label className="search-box" htmlFor={id}><Search size={18} /><span className="sr-only">{label}</span>
    <input id={id} type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} maxLength={100} />
  </label>
}

export function DataTable({ label, headings, children }) {
  return <div className="panel table-scroll" tabIndex={0} role="region" aria-label={label}>
    <table><thead><tr>{headings.map(heading => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>
}

export function Pager({ data, onPage }) {
  if (!data || data.last_page <= 1) return null
  return <nav className="pager" aria-label="Pagination">
    <button className="button secondary small" disabled={data.current_page <= 1} onClick={() => onPage(data.current_page - 1)}><ChevronLeft size={16} /> Previous</button>
    <span>Page {data.current_page} of {data.last_page}</span>
    <button className="button secondary small" disabled={data.current_page >= data.last_page} onClick={() => onPage(data.current_page + 1)}>Next <ChevronRight size={16} /></button>
  </nav>
}

export function Modal({ title, children, onClose }) {
  const ref = useRef(null)
  const label = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-labelledby={label} onCancel={e => { e.preventDefault(); onClose() }}>
    <div className="modal-header"><h2 id={label}>{title}</h2><button type="button" className="icon-button" aria-label="Close" onClick={onClose}><X size={20} /></button></div>
    {children}
  </dialog>
}

export function Download({ path, name, label }) {
  const task = useFormAction()
  return <span className="download-wrap">
    <button className="button secondary small" type="button" disabled={task.busy} onClick={() => task.run(async () => {
      try {
        const { data, headers } = await api.get(path, { responseType: 'blob' })
        const disposition = headers['content-disposition'] || ''
        const fallback = disposition.match(/(?:^|;\s*)filename=(?:"([^"]+)"|([^;]+))/i)
        const encoded = disposition.match(/(?:^|;\s*)filename\*=UTF-8''([^;]+)/i)
        const filename = name || (encoded && decodeURIComponent(encoded[1])) || fallback?.[1] || fallback?.[2] || 'attachment'
        const url = URL.createObjectURL(data)
        const anchor = document.createElement('a')
        anchor.href = url; anchor.download = filename; anchor.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      } catch (error) {
        if (error.response?.data instanceof Blob) {
          const body = await error.response.data.text()
          try { error.response.data = JSON.parse(body) } catch { /* A non-JSON response uses the generic error. */ }
        }
        throw error
      }
    })}><ArrowDownToLine size={16} /> {label}</button>
    {task.error && <Notice error>{task.error}</Notice>}
  </span>
}

export function HeroArt() {
  return <svg className="hero-art" viewBox="0 0 490 228" fill="none" aria-hidden="true">
    <defs>
      <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0v24" stroke="#92a8ef" stroke-opacity=".15" /></pattern>
      <radialGradient id="art-fade"><stop stopColor="white" /><stop offset="1" stopColor="white" stopOpacity="0" /></radialGradient>
      <linearGradient id="art-card" x1="150" y1="45" x2="370" y2="201" gradientUnits="userSpaceOnUse"><stop stopColor="#4d68b0" /><stop offset="1" stopColor="#283f78" /></linearGradient>
      <linearGradient id="art-folder" x1="190" y1="91" x2="269" y2="155" gradientUnits="userSpaceOnUse"><stop stopColor="#aebcff" /><stop offset="1" stopColor="#768bed" /></linearGradient>
      <mask id="art-mask"><ellipse cx="275" cy="114" rx="247" ry="144" fill="url(#art-fade)"/></mask>
    </defs>
    <path d="M0 0h490v228H0z" fill="url(#grid)" mask="url(#art-mask)" />
    <circle cx="285" cy="111" r="104" stroke="#a1b1f5" stroke-opacity=".19" />
    <circle cx="285" cy="111" r="131" stroke="#a1b1f5" stroke-opacity=".12" stroke-dasharray="5 6" />
    <path d="M102 151h49m241-81h44M354 188h74M120 64h35m-22-13v26m260 78h14m-7-7v14" stroke="#8fa6f2" stroke-opacity=".55" stroke-linecap="round" />
    <circle cx="105" cy="151" r="3" fill="#aebcf9" /><circle cx="428" cy="188" r="3" fill="#aebcf9" />
    <circle cx="438" cy="70" r="3" fill="#aebcf9" /><circle cx="361" cy="29" r="3" fill="#aebcf9" />
    <g transform="rotate(-7 269 113)">
      <rect x="163" y="55" width="211" height="135" rx="15" fill="#101e41" fill-opacity=".52" />
      <rect x="153" y="48" width="211" height="135" rx="15" fill="url(#art-card)" stroke="#728de2" />
      <path d="M153 77h211" stroke="#8ba1ee" stroke-opacity=".62" />
      <circle cx="171" cy="63" r="2.5" fill="#a5b6ff" /><circle cx="181" cy="63" r="2.5" fill="#a5b6ff" /><circle cx="191" cy="63" r="2.5" fill="#a5b6ff" />
      <rect x="168" y="88" width="89" height="77" rx="9" fill="#1e376c" fill-opacity=".72" />
      <path d="M187 114a5 5 0 0 1 5-5h13l7 7h22a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5h-42a5 5 0 0 1-5-5z" fill="url(#art-folder)" />
      <path d="M188 125h50" stroke="#ced7ff" stroke-opacity=".7" />
      <rect x="268" y="88" width="80" height="22" rx="5" fill="#263d73" />
      <rect x="268" y="116" width="80" height="22" rx="5" fill="#263d73" />
      <rect x="268" y="144" width="80" height="21" rx="5" fill="#263d73" />
      <path d="M285 99h38m-38 28h48m-48 28h32" stroke="#94a9ec" stroke-opacity=".78" stroke-width="3" stroke-linecap="round" />
      <circle cx="277" cy="99" r="2" fill="#b8c7ff" /><circle cx="277" cy="127" r="2" fill="#b8c7ff" /><circle cx="277" cy="155" r="2" fill="#b8c7ff" />
    </g>
    <g transform="rotate(9 384 110)"><rect x="360" y="84" width="48" height="48" rx="12" fill="#637cdf" stroke="#9faef5" /><path d="m371 107 7 7 16-16" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></g>
    <g transform="rotate(-8 154 172)"><rect x="130" y="150" width="45" height="45" rx="10" fill="#3b538f" stroke="#7f98e9" /><path d="M144 176v7m9-14v14m9-22v22" stroke="#b6c7ff" stroke-width="2.5" stroke-linecap="round" /></g>
    <path d="M382 51h16m-8-8v16M113 105h10m-5-5v10m226 102h14m-7-7v14" stroke="#b1bfff" stroke-width="1.5" stroke-linecap="round" />
  </svg>
}

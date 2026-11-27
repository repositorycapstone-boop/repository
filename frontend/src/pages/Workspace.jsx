import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Check, FileText, ShieldCheck, Users } from 'lucide-react'
import { useHub } from '../hub'
import { api, pagePath, useApi } from '../api'
import {
  Avatar, Badge, DataTable, Download, Empty, EventRow, Loading, Modal, Notice, PageHeading,
  Pager, SearchBox,
} from '../ui'
import { dateLabel, submissionStatuses, useFormAction, verificationStatuses } from '../shared'

export function Students({ verification = false }) {
  const { user, refresh } = useHub()
  const admin = user.role === 'admin'
  const [filters, setFilters] = useState({ page: 1, q: '', status: verification ? 'pending' : '' })
  const [version, setVersion] = useState(0)
  const [reviewing, setReviewing] = useState(null)
  const [notice, setNotice] = useState('')
  const roster = useApi(pagePath('/api/students', filters), version)
  return <>
    <PageHeading title={verification ? 'Student verification' : 'Students'} subtitle={verification ? 'Review student applications and confirm workspace access.' : 'Browse the student roster for your academic workspace.'} />
    <div className="filter-bar"><SearchBox value={filters.q} label="Search students" placeholder="Search students…" onChange={q => setFilters({ ...filters, page: 1, q })} />
      {admin && <select aria-label="Verification status" value={filters.status} onChange={e => setFilters({ ...filters, page: 1, status: e.target.value })}>
        <option value="">All statuses</option>{Object.entries(verificationStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>}
    </div>
    {notice && <Notice>{notice}</Notice>}
    {roster.loading && <Loading />}
    {roster.error && <Notice error>{roster.error}</Notice>}
    {roster.data && <>
      <p className="results-count">{roster.data.total} {roster.data.total === 1 ? 'student' : 'students'}</p>
      {roster.data.data.length ? <DataTable label="Student roster" headings={['Student', 'Student number', 'Verification', 'Joined', ...(admin ? ['Actions'] : [])]}>
          {roster.data.data.map(student => <tr key={student.id}>
            <td><div className="table-person"><Avatar name={student.name} /><span><strong>{student.name}</strong><small>{student.email}</small></span></div></td>
            <td>{student.student_number || '—'}</td><td><Badge value={student.verification_status} /></td><td>{dateLabel(student.created_at)}</td>
            {admin && <td>{student.verification_status === 'pending' ? <button className="button secondary small" onClick={() => setReviewing(student)}>Review</button> : student.has_identification ? <Download path={'/api/students/' + student.id + '/identification'} label="Download ID" /> : '—'}</td>}
          </tr>)}
      </DataTable> : <Empty icon={verification ? ShieldCheck : Users} title="No students found">Try another search or change the status filter.</Empty>}
      <Pager data={roster.data} onPage={page => setFilters({ ...filters, page })} />
    </>}
    {reviewing && <VerifyDialog student={reviewing} onClose={() => setReviewing(null)} onSave={user => {
      setNotice(user.name + ' was ' + user.verification_status + '.')
      setReviewing(null); setFilters({ ...filters, page: 1 }); setVersion(n => n + 1); refresh()
    }} />}
  </>
}

function VerifyDialog({ student, onClose, onSave }) {
  const [status, setStatus] = useState('approved')
  const action = useFormAction(result => onSave(result.data.user))
  return <Modal title="Review student verification" onClose={onClose}>
    <form className="form-stack modal-form" onSubmit={event => {
      event.preventDefault()
      const data = Object.fromEntries(new FormData(event.currentTarget))
      action.run(() => api.patch('/api/students/' + student.id + '/verification', { status, ...data }))
    }}>
      {action.error && <Notice error>{action.error}</Notice>}
      <div className="table-person"><Avatar name={student.name} /><span><strong>{student.name}</strong><small>{student.email} · {student.student_number}</small></span></div>
      {student.has_identification ? <Download path={'/api/students/' + student.id + '/identification'} label="Download student ID" /> : <Notice>No student ID was uploaded for this record.</Notice>}
      <label>Decision<select value={status} onChange={e => setStatus(e.target.value)}><option value="approved">Approve access</option><option value="rejected">Reject application</option></select></label>
      {status === 'rejected' && <label>Reason for rejection<textarea name="note" required maxLength={1000} rows={3} /></label>}
      <div className="modal-actions"><button className="button secondary" type="button" onClick={onClose}>Cancel</button><button className="button primary" disabled={action.busy}>Save decision</button></div>
    </form>
  </Modal>
}

export function Submissions() {
  const { staff, refresh } = useHub()
  const [filters, setFilters] = useState({ page: 1, status: '' })
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const results = useApi(pagePath('/api/submissions', filters), version)
  return <>
    <PageHeading title={staff ? 'Submissions' : 'My submissions'} subtitle={staff ? 'Track and review student work across your projects.' : 'See the status of your work and read feedback.'} />
    <div className="filter-bar"><select aria-label="Submission status" value={filters.status} onChange={e => setFilters({ page: 1, status: e.target.value })}>
      <option value="">All statuses</option>{Object.entries(submissionStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></div>
    {notice && <Notice>{notice}</Notice>}
    <SubmissionList results={results} staff={staff} onPage={page => setFilters({ ...filters, page })} onChange={message => { setNotice(message); setFilters({ ...filters, page: 1 }); setVersion(n => n + 1); refresh() }} />
  </>
}

export function SubmissionList({ results, staff, onPage, onChange, inProject }) {
  const [selected, setSelected] = useState(null)
  if (results.loading || !results.data && !results.error) return <Loading />
  if (results.error) return <Notice error>{results.error}</Notice>
  const { data } = results
  return <>
    {data.data.length ? <DataTable label="Submissions" headings={[inProject && staff ? 'Student' : 'Project', ...(!inProject && staff ? ['Student'] : []), 'Status', 'Updated', 'Actions']}>
        {data.data.map(submission => <tr key={submission.id}>
          <td>{inProject && staff ? <strong>{submission.student.name}</strong> : <Link className="text-link" to={'/projects/' + submission.project_id}>{submission.project.title}</Link>}</td>
          {!inProject && staff && <td>{submission.student.name}</td>}
          <td><Badge value={submission.status} /></td><td>{dateLabel(submission.updated_at)}</td>
          <td><button className="button secondary small" onClick={() => setSelected(submission)}>{staff && submission.status === 'submitted' ? 'Review' : 'View details'}</button></td>
        </tr>)}
    </DataTable> : <Empty icon={FileText} title="No submissions yet">Submitted work will appear here.</Empty>}
    <Pager data={data} onPage={onPage} />
    {selected && <SubmissionDialog submission={selected} staff={staff} onClose={() => setSelected(null)} onSave={() => { setSelected(null); onChange('Submission review saved.') }} />}
  </>
}

function SubmissionDialog({ submission, staff, onClose, onSave }) {
  const [status, setStatus] = useState('accepted')
  const action = useFormAction(onSave)
  const review = staff && submission.status === 'submitted'
  return <Modal title={review ? 'Review submission' : 'Submission details'} onClose={onClose}>
    <form className="form-stack modal-form" onSubmit={event => {
      event.preventDefault()
      if (!review) return
      const data = Object.fromEntries(new FormData(event.currentTarget))
      action.run(() => api.patch('/api/submissions/' + submission.id + '/review', { status, ...data }))
    }}>
      {action.error && <Notice error>{action.error}</Notice>}
      <div className="inline-split"><strong>{submission.project.title}</strong><Badge value={submission.status} /></div>
      <p className="preserve-lines">{submission.summary}</p>
      <Download path={'/api/submissions/' + submission.id + '/attachment'} name={submission.file_name} label="Download submission" />
      {submission.feedback && <div className="feedback"><strong>Teacher feedback</strong><p className="preserve-lines">{submission.feedback}</p></div>}
      {review && <>
        <label>Decision<select value={status} onChange={e => setStatus(e.target.value)}><option value="accepted">Accept submission</option><option value="revision_requested">Request revision</option></select></label>
        <label>Feedback{status === 'accepted' ? ' (optional)' : ''}<textarea name="feedback" rows={3} maxLength={3000} required={status === 'revision_requested'} /></label>
      </>}
      <div className="modal-actions"><button className="button secondary" type="button" onClick={onClose}>{review ? 'Cancel' : 'Close'}</button>{review && <button className="button primary" disabled={action.busy}>Save review</button>}</div>
    </form>
  </Modal>
}

export function Notifications() {
  const { dashboard, refresh } = useHub()
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const results = useApi(pagePath('/api/notifications', { page }), version)
  const action = useFormAction(() => { setVersion(n => n + 1); refresh() })
  const mark = endpoint => action.run(() => api.patch('/api/notifications/' + endpoint))
  return <>
    <PageHeading title="Notifications" subtitle="Stay up to date on changes that affect your workspace." action={dashboard.data?.unread > 0 && <button className="button secondary" disabled={action.busy} onClick={() => mark('read-all')}><Check size={17} /> Mark all as read</button>} />
    {action.error && <Notice error>{action.error}</Notice>}
    {results.loading && <Loading />}
    {results.error && <Notice error>{results.error}</Notice>}
    {results.data && <>
      {results.data.data.length ? <div className="panel inbox-panel">{results.data.data.map(event => <EventRow key={event.id} event={event}
        action={!event.pivot.read_at && <button className="button secondary small" disabled={action.busy} onClick={() => mark(event.id + '/read')}>Mark as read</button>} />)}</div>
        : <Empty icon={Bell} title="No notifications yet">Project and verification updates will appear here.</Empty>}
      <Pager data={results.data} onPage={setPage} />
    </>}
  </>
}

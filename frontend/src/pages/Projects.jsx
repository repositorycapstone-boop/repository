import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CalendarDays, FileText, FolderOpen, MessageSquare, Pencil, Plus, Send, Trash2, UserRound, Users } from 'lucide-react'
import { useHub } from '../hub'
import { api, pagePath, useApi } from '../api'
import {
  Avatar, Badge, CategoryTile, Download, Empty, Loading, Modal, Notice,
  PageHeading, Pager, ProjectCard, SearchBox,
} from '../ui'
import { categories, dateLabel, projectStatuses, useFormAction } from '../shared'
import { SubmissionList } from './Workspace'

export function Projects() {
  const { staff, refresh } = useHub()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const page = params.get('page') || 1
  const q = params.get('q') || ''
  const status = params.get('status') || ''
  const category = params.get('category') || ''
  const showCreate = staff && params.get('new') === '1'
  const results = useApi(pagePath('/api/projects', { page, q, status, category, per_page: 9 }))
  function update(changes, replace = false) {
    const next = new URLSearchParams(params)
    if (!Object.hasOwn(changes, 'page') && !Object.hasOwn(changes, 'new')) next.delete('page')
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace })
  }
  return <>
    <PageHeading title="Projects" subtitle="Find, explore, and manage academic projects." action={staff && <button className="button primary" onClick={() => update({ new: '1' })}><Plus size={18} /> New project</button>} />
    <div className="filter-bar">
      <SearchBox value={q} onChange={q => update({ q }, true)} />
      <select aria-label="Project status" value={status} onChange={e => update({ status: e.target.value })}><option value="">All statuses</option>{Object.entries(projectStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      <select aria-label="Project category" value={category} onChange={e => update({ category: e.target.value })}><option value="">All categories</option>{categories.map(value => <option key={value}>{value}</option>)}</select>
    </div>
    {results.loading && <Loading />}
    {results.error && <Notice error>{results.error}</Notice>}
    {results.data && <>
      <p className="results-count">{results.data.total} {results.data.total === 1 ? 'project' : 'projects'}</p>
      {results.data.data.length ? <div className="project-grid full-grid">{results.data.data.map(project => <ProjectCard key={project.id} project={project} />)}</div>
        : <Empty icon={FolderOpen} title="No projects found">Try a different search or filter.</Empty>}
      <Pager data={results.data} onPage={page => update({ page })} />
    </>}
    {showCreate && <ProjectForm onClose={() => update({ new: null }, true)} onSave={project => { refresh(); navigate('/projects/' + project.id, { replace: true }) }} />}
  </>
}

function ProjectForm({ project, onClose, onSave }) {
  const action = useFormAction(result => onSave(result.data.project))
  return <Modal title={project ? 'Edit project' : 'New project'} onClose={onClose}>
    <form className="form-stack modal-form" onSubmit={event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      if (!data.get('attachment')?.size) data.delete('attachment')
      if (project) data.set('_method', 'PUT')
      action.run(() => api.post('/api/projects' + (project ? '/' + project.id : ''), data))
    }}>
      {action.error && <Notice error>{action.error}</Notice>}
      <label>Project title<input name="title" defaultValue={project?.title} maxLength={180} required /></label>
      <label>Description<textarea name="description" rows={4} defaultValue={project?.description} maxLength={5000} required /></label>
      <div className="form-row">
        <label>Category<select name="category" defaultValue={project?.category || categories[0]}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
        <label>Status<select name="status" defaultValue={project?.status || 'planned'}>{Object.entries(projectStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      </div>
      <label>Due date<input name="due_date" type="date" defaultValue={project?.due_date} /></label>
      <label>{project?.file_name ? 'Replace attachment' : 'Attachment (optional)'}<input name="attachment" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.zip" /><small>PDF, image, text, or ZIP. Up to 10 MB.</small></label>
      <div className="modal-actions"><button className="button secondary" type="button" onClick={onClose}>Cancel</button><button className="button primary" disabled={action.busy}>{action.busy ? 'Saving…' : 'Save project'}</button></div>
    </form>
  </Modal>
}

export function ProjectDetail() {
  const { id } = useParams()
  return <Detail key={id} id={id} />
}

function Detail({ id }) {
  const { staff, refresh } = useHub()
  const navigate = useNavigate()
  const [version, setVersion] = useState(0)
  const [commentPage, setCommentPage] = useState(1)
  const [submissionPage, setSubmissionPage] = useState(1)
  const [mode, setMode] = useState('')
  const [notice, setNotice] = useState('')
  const projectResult = useApi('/api/projects/' + id, version)
  const submissions = useApi(projectResult.data && pagePath('/api/projects/' + id + '/submissions', { page: submissionPage }), version)
  const comments = useApi(projectResult.data && pagePath('/api/projects/' + id + '/comments', { page: commentPage, per_page: 6 }), version)
  const reload = (message) => { setMode(''); setNotice(message); setVersion(n => n + 1); refresh() }
  const deletion = useFormAction(() => { refresh(); navigate('/projects', { replace: true }) })

  if (projectResult.loading) return <Loading />
  if (projectResult.error) return <><PageHeading title="Project details" back="/projects" /><Notice error>{projectResult.error}</Notice></>
  const { project, permissions } = projectResult.data
  const own = !staff && submissions.data?.data[0]
  return <>
    <PageHeading title={project.title} subtitle={project.category} back="/projects" action={permissions.manage && <div className="button-group">
      <button className="button secondary" onClick={() => setMode('edit')}><Pencil size={17} /> Edit project</button>
      <button className="button secondary icon-button" aria-label="Delete project" onClick={() => setMode('delete')}><Trash2 size={18} /></button>
    </div>} />
    {notice && <Notice>{notice}</Notice>}
    <section className="panel project-overview">
      <div className="project-overview-top"><CategoryTile category={project.category} /><Badge value={project.status} /></div>
      <h2>Project overview</h2>
      <p className="preserve-lines">{project.description}</p>
      <div className="overview-meta"><span><UserRound size={17} /> {project.owner?.name}</span><span><CalendarDays size={17} /> {dateLabel(project.due_date, { day: 'numeric', month: 'long', year: 'numeric' })}</span><span><Users size={17} /> {project.submissions_count} submissions</span></div>
      {project.file_name && <Download path={'/api/projects/' + id + '/attachment'} name={project.file_name} label={project.file_name} />}
    </section>
    <section className="detail-section">
      <div className="section-heading"><div><h2>{staff ? 'Submissions' : 'Your submission'}</h2><p>{staff ? 'Review student work for this project.' : 'Send your work to the project owner for review.'}</p></div>
        {permissions.submit && submissions.data && (!own || own.status === 'revision_requested') && <button className="button primary" onClick={() => setMode('submit')}><Plus size={17} /> {own ? 'Submit revision' : 'Submit work'}</button>}
      </div>
      <SubmissionList results={submissions} staff={staff} onPage={setSubmissionPage} onChange={reload} inProject />
    </section>
    <ProjectDiscussion comments={comments} onPage={setCommentPage} endpoint={'/api/projects/' + id + '/comments'} onPost={() => { setCommentPage(1); reload('Comment posted.') }} />
    {mode === 'edit' && <ProjectForm project={project} onClose={() => setMode('')} onSave={() => reload('Project updated.')} />}
    {mode === 'delete' && <Modal title="Delete project?" onClose={() => setMode('')}>
      <div className="modal-form"><p>This will remove {project.title} and its submissions, files, and comments.</p>
        {deletion.error && <Notice error>{deletion.error}</Notice>}
        <div className="modal-actions"><button className="button secondary" onClick={() => setMode('')}>Cancel</button><button className="button danger" disabled={deletion.busy} onClick={() => deletion.run(() => api.delete('/api/projects/' + id))}>Delete project</button></div>
      </div>
    </Modal>}
    {mode === 'submit' && <SubmitForm id={id} onClose={() => setMode('')} onSave={() => reload('Work submitted for review.')} />}
  </>
}

function SubmitForm({ id, onClose, onSave }) {
  const action = useFormAction(onSave)
  return <Modal title="Submit project work" onClose={onClose}>
    <form className="form-stack modal-form" onSubmit={event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      action.run(() => api.post('/api/projects/' + id + '/submissions', data))
    }}>
      {action.error && <Notice error>{action.error}</Notice>}
      <label>Summary<textarea name="summary" rows={4} required maxLength={3000} placeholder="Tell the reviewer what you completed." /></label>
      <label>Submission file<input name="attachment" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.zip" required /><small>PDF, image, text, or ZIP. Up to 10 MB.</small></label>
      <div className="modal-actions"><button className="button secondary" type="button" onClick={onClose}>Cancel</button><button className="button primary" disabled={action.busy}><FileText size={16} /> Submit work</button></div>
    </form>
  </Modal>
}

function ProjectDiscussion({ comments, endpoint, onPage, onPost }) {
  return <section className="detail-section">
      <div className="section-heading"><div><h2>Project discussion</h2><p>Ask questions and share updates with your workspace.</p></div></div>
      <div className="panel discussion-panel">
        <CommentForm onPost={onPost} endpoint={endpoint} />
        {comments.loading && <Loading />}
        {comments.error && <Notice error>{comments.error}</Notice>}
        {comments.data && <>
          {comments.data.data.length ? <div className="comments">{comments.data.data.map(comment => <article className="comment" key={comment.id}>
            <Avatar name={comment.author.name} tone={comment.author.role === 'student' ? 'mint' : 'indigo'} />
            <div><h3>{comment.author.name} <time dateTime={comment.created_at}>{dateLabel(comment.created_at)}</time></h3><p className="preserve-lines">{comment.body}</p></div>
          </article>)}</div> : <Empty icon={MessageSquare} title="No comments yet">Start the conversation with a comment.</Empty>}
          <Pager data={comments.data} onPage={onPage} />
        </>}
      </div>
    </section>
}

function CommentForm({ endpoint, onPost }) {
  const [body, setBody] = useState('')
  const action = useFormAction(() => { setBody(''); onPost() })
  return <form className="form-stack comment-form" onSubmit={event => {
    event.preventDefault()
    action.run(() => api.post(endpoint, { body }))
  }}>
    {action.error && <Notice error>{action.error}</Notice>}
    <label>Write a comment<textarea value={body} onChange={e => setBody(e.target.value)} rows={2} maxLength={2000} required placeholder="Share an update or ask a question…" /></label>
    <button className="button primary" disabled={action.busy || !body.trim()}><Send size={16} /> Post comment</button>
  </form>
}

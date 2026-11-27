import { useState } from 'react'
import { apiError } from './api'

export const categories = ['Web Development', 'Mobile Development', 'UI/UX Design', 'Data & Analytics', 'Networking', 'Other']
export const projectStatuses = { planned: 'Planned', in_progress: 'In Progress', completed: 'Completed' }
export const submissionStatuses = { submitted: 'Submitted', revision_requested: 'Revision Requested', accepted: 'Accepted' }
export const verificationStatuses = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' }
export function dateLabel(value, options = { month: 'short', day: 'numeric' }) {
  if (!value) return 'No due date'
  return new Intl.DateTimeFormat(undefined, options).format(new Date(value.length === 10 ? value + 'T00:00:00' : value))
}

export function useFormAction(success) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(action) {
    if (busy) return
    setBusy(true); setError('')
    try {
      const result = await action()
      success?.(result)
    } catch (exc) {
      setError(apiError(exc))
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}

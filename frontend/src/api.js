import axios from 'axios'
import { useEffect, useRef, useState } from 'react'

export const api = axios.create({ headers: { Accept: 'application/json' } })

export async function authenticate(endpoint, data) {
  await api.get('/sanctum/csrf-cookie')
  return (await api.post('/api/' + endpoint, data)).data.user
}

export function apiError(error) {
  const response = error.response?.data
  if (error.response?.status === 419) return 'Your session expired. Refresh the page and try again.'
  return Object.values(response?.errors || {}).flat()[0] || response?.message || 'Could not connect to ProjectHub. Please try again.'
}

export function useApi(path, version = 0) {
  const key = path && path + '::' + version
  const [result, setResult] = useState({})
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    api.get(path, { signal: controller.signal }).then(
      ({ data }) => setResult({ key, data }),
      (error) => {
        if (!controller.signal.aborted) setResult({ key, error: apiError(error), status: error.response?.status })
      },
    )
    return () => controller.abort()
  }, [key, path])
  return result.key === key ? result : { loading: Boolean(path) }
}

export function pagePath(path, filters = {}) {
  const args = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== '' && value != null))
  return args.size ? path + '?' + args : path
}

export function useSession() {
  const [session, setSession] = useState({ loading: true, user: null })
  const latest = useRef(0)

  useEffect(() => {
    let active = true
    async function check() {
      const request = ++latest.current
      try {
        const { data } = await api.get('/api/me')
        if (active && request === latest.current) setSession({ user: data.user })
      } catch (error) {
        if (!active || request !== latest.current) return
        if (error.response?.status === 401) setSession({ user: null })
        else setSession(current => ({ ...current, loading: false, error: apiError(error) }))
      }
    }
    check()
    window.addEventListener('focus', check)
    return () => {
      active = false
      window.removeEventListener('focus', check)
    }
  }, [])

  function updateSession(user) {
    latest.current++
    setSession({ user })
  }

  return [session, updateSession]
}

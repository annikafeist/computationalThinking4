import type { User } from '~/types/user'

// Who is logged in. The login itself happens in the backend, which keeps the tokens in cookies
// the frontend cannot read; the frontend only asks the backend who is logged in.
export function useAuth() {
  const { apiBase } = useRuntimeConfig().public
  // credentials: the browser sends the backend's cookies along.
  const api = $fetch.create({ baseURL: apiBase, credentials: 'include' })
  const user = useState<User | null>('user', () => null)

  // Login is a full page visit: the backend sends the browser on to Google and back again.
  const loginUrl = `${apiBase}/auth/login`

  async function load() {
    user.value = await api<User>('/auth/me').catch(() => null)
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    user.value = null
  }

  return { user: readonly(user), loginUrl, load, logout }
}

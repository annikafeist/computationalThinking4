import { createServerClient } from '@supabase/ssr'
import { Hono, type Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import { profileOf } from './storage.js'

export const FRONTEND_URL = 'http://localhost:3000'

// Login with Google through Supabase Auth. The backend does the whole login;
// the frontend never talks to Supabase.
export const auth = new Hono()

// Each request gets its own Supabase client that keeps the session (the tokens) in cookies.
// The cookies are httpOnly: the browser sends them along, but the frontend cannot read them.
function supabaseFor(c: Context) {
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => Object.entries(getCookie(c)).map(([name, value]) => ({ name, value })),
      setAll: cookies => cookies.forEach(({ name, value, options }) =>
        setCookie(c, name, value, { ...options, sameSite: 'Lax', httpOnly: true })),
    },
  })
}

// Sends the browser to Google; afterwards Google and Supabase send it back to /auth/callback.
auth.get('/login', async (c) => {
  const { data, error } = await supabaseFor(c).auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: new URL('/auth/callback', c.req.url).href },
  })
  if (error) throw error
  return c.redirect(data.url)
})

// Swaps the one-time code from Supabase for the tokens, stores them in cookies and returns to the overview.
auth.get('/callback', async (c) => {
  const code = c.req.query('code')
  if (code) await supabaseFor(c).auth.exchangeCodeForSession(code)
  return c.redirect(FRONTEND_URL)
})

// Who is logged in, or null. Expired tokens are renewed on the way.
export async function currentUser(c: Context) {
  const { data } = await supabaseFor(c).auth.getUser()
  return data.user
}

auth.get('/me', async (c) => {
  const user = await currentUser(c)
  if (!user) return c.json({ error: 'Not logged in' }, 401)
  return c.json(profileOf(user))
})

// Ends the session at Supabase and removes the cookies.
auth.post('/logout', async (c) => {
  await supabaseFor(c).auth.signOut()
  return c.body(null, 204)
})

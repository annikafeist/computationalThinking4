import { serve } from '@hono/node-server'
import { cors } from 'hono/cors'
import { app, injectWebSocket } from './app.js'
import { auth, FRONTEND_URL } from './auth.js'
import { boards } from './boards.js'
import { requireLogin } from './middleware.js'

const PORT = 3001

// The frontend runs on another port, so the browser needs permission to call this API.
// credentials: the browser may send the login cookies along.
app.use('*', cors({ origin: FRONTEND_URL, credentials: true }))

app.get('/', c => c.json({ status: 'ok' }))
app.route('/auth', auth)

// One place, before all board and object routes: without a login, nothing gets through.
app.use('/boards/*', requireLogin)
app.route('/boards', boards)

const server = serve({ fetch: app.fetch, port: PORT }, info => {
  console.log(`Backend running on http://localhost:${info.port}`)
})
// WebSocket handshakes arrive at the HTTP server; this hands them to the app.
injectWebSocket(server)

import { createNodeWebSocket } from '@hono/node-ws'
import { Hono } from 'hono'

// The one app of the backend. It lives in its own module because the WebSocket helper
// needs it to answer handshakes, and the board routes (boards.ts) need that helper.
export const app = new Hono()
export const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app })

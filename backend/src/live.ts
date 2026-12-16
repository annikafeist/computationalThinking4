import type { WSContext } from 'hono/ws'
import { upgradeWebSocket } from './app.js'
import { type Peer, updatePeer } from './presence.js'
import { type BoardObject, deleteObject, insertObject, type Member, updateObject } from './storage.js'

// What a client sends over the WebSocket: one change to the objects of its board.
type Command =
  | { type: 'add'; object: BoardObject }
  | { type: 'update'; id: string; changes: Record<string, unknown> }
  | { type: 'remove'; id: string }

// Only these fields may be changed, otherwise "board_id" would move an object onto another board.
const EDITABLE = ['x', 'y', 'width', 'height', 'text', 'fontSize', 'bold', 'color']

// Updates are saved once an object has been still for SAVE_DELAY, so dragging or typing
// does not write to the database for every pixel or letter.
const SAVE_DELAY = 300
const pendingUpdates = new Map<string, { changes: Record<string, unknown>; timer: ReturnType<typeof setTimeout> }>()

// One room per board: every browser that has the board open right now, and what we know about it.
const rooms = new Map<string, Map<WSContext, Peer>>()

// For the overview: who has this board open right now (each user once).
export function onlineUserIds(boardId: string) {
  return [...new Set([...(rooms.get(boardId)?.values() ?? [])].map(peer => peer.user.id))]
}

function sendToOthers(boardId: string, sender: WSContext, message: object) {
  for (const other of rooms.get(boardId)?.keys() ?? []) {
    if (other !== sender) other.send(JSON.stringify(message))
  }
}

// Writes run one after another, so a remove never overtakes the add of the same object.
let writing = Promise.resolve()
function write(task: () => Promise<unknown>) {
  writing = writing.then(task).then(() => undefined, error => console.error(error))
}

// Anyone in the room can send anything, so only well-formed commands with editable fields get through.
function parse(data: unknown): Command | undefined {
  try {
    const command = JSON.parse(String(data))
    if (command.type === 'add' && typeof command.object?.id === 'string') return command
    if (command.type === 'remove' && typeof command.id === 'string') return command
    if (command.type === 'update' && typeof command.id === 'string') {
      const editable = Object.entries(command.changes ?? {}).filter(([key]) => EDITABLE.includes(key))
      return { type: 'update', id: command.id, changes: Object.fromEntries(editable) }
    }
  }
  catch {}
  return undefined
}

function save(boardId: string, command: Command) {
  if (command.type === 'add') return write(() => insertObject(boardId, command.object))
  const pending = pendingUpdates.get(command.id)
  clearTimeout(pending?.timer)
  pendingUpdates.delete(command.id)
  if (command.type === 'remove') return write(() => deleteObject(boardId, command.id))

  const changes = { ...pending?.changes, ...command.changes }
  const timer = setTimeout(() => {
    pendingUpdates.delete(command.id)
    write(() => updateObject(boardId, command.id, changes))
  }, SAVE_DELAY)
  pendingUpdates.set(command.id, { changes, timer })
}

// GET /boards/:id/live. The middleware in front of it has already checked login and membership.
// Every command goes straight to everyone else in the room (not back to the sender) and is saved here.
// Presence: a newcomer hears who is already there; everyone else hears who comes, moves and goes.
export const live = upgradeWebSocket((c) => {
  const boardId = c.req.param('id')!
  const peer: Peer = { connectionId: crypto.randomUUID(), user: c.get('user') as Member, selectedId: null }
  return {
    onOpen(_event, ws) {
      if (!rooms.has(boardId)) rooms.set(boardId, new Map())
      const room = rooms.get(boardId)!
      ws.send(JSON.stringify({ type: 'welcome', peers: [...room.values()] }))
      room.set(ws, peer)
      sendToOthers(boardId, ws, { type: 'peer', peer })
    },
    onMessage(event, ws) {
      if (updatePeer(peer, event.data)) return sendToOthers(boardId, ws, { type: 'peer', peer })
      const command = parse(event.data)
      if (!command) return
      sendToOthers(boardId, ws, command)
      save(boardId, command)
    },
    onClose(_event, ws) {
      const room = rooms.get(boardId)
      room?.delete(ws)
      if (room?.size === 0) rooms.delete(boardId)
      sendToOthers(boardId, ws, { type: 'leave', connectionId: peer.connectionId })
    },
  }
})

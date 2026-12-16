import type { BoardObject, ObjectChanges } from '~/types/canvas-object'
import type { PresenceMessage, PresenceUpdate } from '~/types/presence'

// One change to the objects of a board, as it travels over the WebSocket.
export type Command =
  | { type: 'add'; object: BoardObject }
  | { type: 'update'; id: string; changes: ObjectChanges }
  | { type: 'remove'; id: string }

export type LiveMessage = Command | PresenceMessage
type Listener = (message: LiveMessage) => void

// The only place that knows the WebSocket. There is one at a time: the board that is open.
let socket: WebSocket | null = null
// Messages sent before the connection is open wait here.
let waiting: string[] = []
// Everyone who wants to hear what arrives: the objects (useBoard) and the presence (usePresence).
const listeners = new Set<Listener>()

export function useLive() {
  // The browser sends the login cookies along with the handshake, so the backend knows who connects.
  function connect(boardId: string) {
    disconnect()
    const url = `${useRuntimeConfig().public.apiBase.replace(/^http/, 'ws')}/boards/${boardId}/live`
    const current = new WebSocket(url)
    current.onmessage = (event) => {
      const message = JSON.parse(event.data)
      listeners.forEach(listener => listener(message))
    }
    current.onopen = () => {
      waiting.forEach(message => current.send(message))
      waiting = []
    }
    socket = current
  }

  // Returns a function that stops listening again.
  function listen(listener: Listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  function send(message: Command | PresenceUpdate) {
    const text = JSON.stringify(message)
    if (socket?.readyState === WebSocket.OPEN) socket.send(text)
    else waiting.push(text)
  }

  function disconnect() {
    socket?.close()
    socket = null
    waiting = []
  }

  return { connect, listen, send, disconnect }
}

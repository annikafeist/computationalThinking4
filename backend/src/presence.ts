import type { Member } from './storage.js'

type Point = { x: number; y: number }

// One open browser window on a board: who it is, and where they are.
// cursor: the mouse pointer, in canvas coordinates.
// viewport: the middle of what they see, in canvas coordinates, plus their zoom (for following).
// selectedId: the object they have selected; nobody else may edit it meanwhile.
export type Peer = {
  connectionId: string
  user: Member
  cursor?: Point
  viewport?: Point & { scale: number }
  selectedId: string | null
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

// Applies a presence message from the browser to its peer.
// Returns false if the message is not about presence (or not well-formed), so it can be read as a command.
export function updatePeer(peer: Peer, data: unknown) {
  let message
  try {
    message = JSON.parse(String(data))
  }
  catch {
    return false
  }
  const { type, x, y, scale, id } = message
  if (type === 'cursor' && isNumber(x) && isNumber(y)) peer.cursor = { x, y }
  else if (type === 'viewport' && isNumber(x) && isNumber(y) && isNumber(scale)) peer.viewport = { x, y, scale }
  else if (type === 'select' && (typeof id === 'string' || id === null)) peer.selectedId = id
  else return false
  return true
}

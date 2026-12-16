import type { Member } from '~/types/board'

export interface Point { x: number; y: number }

// One open browser window on the board: who it is, and where they are.
// cursor: the mouse pointer, in canvas coordinates.
// viewport: the middle of what they see, in canvas coordinates, plus their zoom (for following).
// selectedId: the object they have selected; nobody else may edit it meanwhile.
export interface Peer {
  connectionId: string
  user: Member
  cursor?: Point
  viewport?: Point & { scale: number }
  selectedId: string | null
}

// What the server tells us about the others.
export type PresenceMessage =
  | { type: 'welcome'; peers: Peer[] }
  | { type: 'peer'; peer: Peer }
  | { type: 'leave'; connectionId: string }

// What we tell the server about ourselves.
export type PresenceUpdate =
  | { type: 'cursor' } & Point
  | { type: 'viewport'; scale: number } & Point
  | { type: 'select'; id: string | null }

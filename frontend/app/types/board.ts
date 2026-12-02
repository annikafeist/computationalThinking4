// A board holds objects; every object belongs to exactly one board.
export interface Board {
  id: string
  name: string
  createdAt: string
  // Only the overview list includes the members.
  members?: Member[]
}

// Someone who may see a board. Name and avatar are only known once they have logged in.
export interface Member {
  email: string
  name?: string
  avatarUrl?: string
}

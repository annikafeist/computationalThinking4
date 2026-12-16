import type { Peer, Point } from '~/types/presence'
import type { LiveMessage } from './useLive'

// Each person gets the same color on every screen, derived from their user id.
const PEER_COLORS = ['#e11d48', '#2563eb', '#16a34a', '#d97706', '#9333ea', '#0891b2', '#db2777', '#4f46e5']
export function peerColor(userId: string) {
  const sum = [...userId].reduce((total, char) => total + char.charCodeAt(0), 0)
  return PEER_COLORS[sum % PEER_COLORS.length]
}

// While a board is open, usePresence listens to the live messages; this stops it again.
let stopListening = () => {}

// Who else has this board open, where their mouse is, what they see and what they have selected.
// Like useBoard for the objects, it only talks to the server through useLive.
export function usePresence() {
  const live = useLive()
  const peers = useState<Peer[]>('peers', () => [])
  // The window we follow: our view moves along with theirs.
  const following = useState<string | null>('following', () => null)

  function start() {
    peers.value = []
    following.value = null
    stopListening = live.listen(apply)
  }

  function stop() {
    stopListening()
  }

  function apply(message: LiveMessage) {
    if (message.type === 'welcome') peers.value = message.peers
    if (message.type === 'peer') {
      const known = peers.value.some(peer => peer.connectionId === message.peer.connectionId)
      peers.value = known
        ? peers.value.map(peer => (peer.connectionId === message.peer.connectionId ? message.peer : peer))
        : [...peers.value, message.peer]
    }
    if (message.type === 'leave') {
      peers.value = peers.value.filter(peer => peer.connectionId !== message.connectionId)
      if (following.value === message.connectionId) following.value = null
    }
  }

  // An object someone else has selected is locked: only they may edit it.
  function lockedBy(objectId: string) {
    return peers.value.find(peer => peer.selectedId === objectId)
  }

  function moveCursor(point: Point) {
    live.send({ type: 'cursor', ...point })
  }

  function select(id: string | null) {
    live.send({ type: 'select', id })
  }

  // Clicking the same person again stops following.
  function follow(userId: string) {
    const peer = peers.value.find(peer => peer.user.id === userId && peer.viewport)
    following.value = !peer || following.value === peer.connectionId ? null : peer.connectionId
  }

  function unfollow() {
    following.value = null
  }

  // Tells the others what we see (the middle of the window, in canvas coordinates),
  // and moves our view along with the person we follow.
  function track(scale: Ref<number>, offset: Ref<Point>) {
    watch([scale, offset], () => {
      const x = (window.innerWidth / 2 - offset.value.x) / scale.value
      const y = (window.innerHeight / 2 - offset.value.y) / scale.value
      live.send({ type: 'viewport', x, y, scale: scale.value })
    }, { immediate: true })

    watch(() => peers.value.find(peer => peer.connectionId === following.value)?.viewport, (viewport) => {
      if (!viewport) return
      scale.value = viewport.scale
      offset.value = {
        x: window.innerWidth / 2 - viewport.x * viewport.scale,
        y: window.innerHeight / 2 - viewport.y * viewport.scale,
      }
    })
  }

  return { peers: readonly(peers), following: readonly(following), start, stop, lockedBy, moveCursor, select, follow, unfollow, track }
}

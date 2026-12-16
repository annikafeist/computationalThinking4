<script setup lang="ts">
import type { Member } from '~/types/board'

// Top right on the board: who else is here (each person once, even with several windows open),
// then ourselves. Clicking someone follows them; the one we follow is shown a bit larger.
const { user, load } = useAuth()
if (!user.value) load()
const { peers, following, follow } = usePresence()

const others = computed(() => {
  const seen = new Set<string>()
  return peers.value
    .filter(peer => peer.user.id !== user.value?.id && !seen.has(peer.user.id) && seen.add(peer.user.id))
    .map(peer => peer.user)
})

const followedUserId = computed(() => peers.value.find(peer => peer.connectionId === following.value)?.user.id)

// A white gap, then a ring in the person's color.
function ring(member: Member) {
  return { boxShadow: `0 0 0 2px white, 0 0 0 4px ${peerColor(member.id)}` }
}
</script>

<template>
  <div v-if="user" class="fixed top-6 right-6 flex items-center gap-3 rounded-2xl border bg-white px-4 py-2 shadow-lg">
    <button
      v-for="member in others"
      :key="member.id"
      :title="`${member.name} folgen`"
      class="rounded-full transition-transform"
      :class="followedUserId === member.id && 'scale-115'"
      :style="ring(member)"
      @click="follow(member.id)"
    >
      <Avatar :member="member" />
    </button>

    <div v-if="others.length" class="mx-1 h-8 w-px bg-border" />

    <Avatar :member="user" />
    <span class="text-sm text-muted-foreground">Du</span>
  </div>
</template>

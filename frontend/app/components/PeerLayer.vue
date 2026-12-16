<script setup lang="ts">
import type { BoardObject } from '~/types/canvas-object'

// The others on the canvas: a frame around what they have selected, and their mouse pointer with their name.
// It lives inside the canvas (canvas coordinates); 1 / scale keeps pointers and names the same size at every zoom.
const props = defineProps<{ objects: readonly BoardObject[]; scale: number }>()
const { peers } = usePresence()

const selections = computed(() => peers.value.flatMap((peer) => {
  const object = props.objects.find(object => object.id === peer.selectedId)
  return object ? [{ peer, object }] : []
}))
</script>

<template>
  <div class="pointer-events-none">
    <div
      v-for="{ peer, object } in selections"
      :key="peer.connectionId"
      class="absolute rounded-sm"
      :style="{
        left: `${object.x}px`, top: `${object.y}px`, width: `${object.width}px`, height: `${object.height}px`,
        outline: `${2 / scale}px solid ${peerColor(peer.user.id)}`,
      }"
    >
      <span
        class="absolute bottom-full left-0 origin-bottom-left rounded-sm px-1.5 py-0.5 text-xs whitespace-nowrap text-white"
        :style="{ background: peerColor(peer.user.id), transform: `scale(${1 / scale})` }"
      >
        {{ peer.user.name }}
      </span>
    </div>

    <template v-for="peer in peers" :key="peer.connectionId">
      <div
        v-if="peer.cursor"
        class="absolute top-0 left-0 origin-top-left"
        :style="{ transform: `translate(${peer.cursor.x}px, ${peer.cursor.y}px) scale(${1 / scale})` }"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" class="drop-shadow">
          <path d="M1 1 L1 15 L5 11 L8 17 L10.5 16 L7.5 10 L13 10 Z" :fill="peerColor(peer.user.id)" stroke="white" stroke-width="1.5" />
        </svg>
        <span
          class="ml-3 rounded-sm px-1.5 py-0.5 text-xs whitespace-nowrap text-white"
          :style="{ background: peerColor(peer.user.id) }"
        >
          {{ peer.user.name }}
        </span>
      </div>
    </template>
  </div>
</template>

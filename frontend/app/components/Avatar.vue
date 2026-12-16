<script setup lang="ts">
import type { Member } from '~/types/board'

// A round profile picture, or the first letter in the person's color when there is no picture.
defineProps<{ member: Member }>()
</script>

<template>
  <img
    v-if="member.avatarUrl"
    referrerpolicy="no-referrer"
    :src="member.avatarUrl"
    :alt="member.name"
    class="size-9 rounded-full"
  >
  <span
    v-else
    class="flex size-9 items-center justify-center rounded-full text-sm font-semibold text-white"
    :style="{ background: peerColor(member.id) }"
  >{{ member.name[0] }}</span>
</template>

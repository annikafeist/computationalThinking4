<script setup lang="ts">
// A round profile picture, or the first letter when there is no picture.
defineProps<{ name: string; avatarUrl?: string }>()
</script>

<template>
  <!-- Google avatars are only served without a referrer. -->
  <img v-if="avatarUrl" :src="avatarUrl" :alt="name" :title="name" referrerpolicy="no-referrer" class="size-8 rounded-full">
  <span v-else :title="name" class="flex size-8 items-center justify-center rounded-full bg-amber-500 text-sm font-semibold text-white uppercase">
    {{ name[0] }}
  </span>
</template>

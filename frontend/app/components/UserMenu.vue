<script setup lang="ts">
import { LogIn as LogInIcon, LogOut as LogOutIcon } from '@lucide/vue'

// Shows who is logged in (avatar, name, logout) or the button to log in.
const { user, loginUrl, logout } = useAuth()
</script>

<template>
  <div v-if="user" class="flex items-center gap-2">
    <Avatar :name="user.name" :avatar-url="user.avatarUrl" />
    <span class="text-sm font-medium">{{ user.name }}</span>
    <Button variant="ghost" size="icon-sm" aria-label="Log out" @click="logout">
      <LogOutIcon />
    </Button>
  </div>
  <Button v-else as-child variant="outline">
    <a :href="loginUrl">
      <LogInIcon />
      Mit Google anmelden
    </a>
  </Button>
</template>

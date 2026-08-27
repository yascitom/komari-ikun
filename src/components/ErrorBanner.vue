<script setup lang="ts">
defineProps<{ message: string; retryText: string }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <div class="flex items-center justify-between gap-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-400">
    <span class="truncate">{{ message }}</span>
    <button class="shrink-0 rounded border border-red-500/60 px-2 py-0.5 hover:bg-red-500/20" @click="$emit('retry')">
      {{ retryText }}
    </button>
  </div>
</template>

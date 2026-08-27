<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import type { NodeStatus } from '../lib/live';

const props = defineProps<{ status: NodeStatus; meme: boolean }>();

const label = computed(() =>
  props.status === 'online'
    ? t('statusOnline', props.meme)
    : props.status === 'offline'
      ? t('statusOffline', props.meme)
      : t('statusLoading', props.meme),
);
const dotClass = computed(() =>
  props.status === 'online' ? 'bg-green-500' : props.status === 'offline' ? 'bg-red-500' : 'bg-zinc-500 animate-pulse',
);
</script>

<template>
  <span class="inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-xs text-mute">
    <i class="h-2 w-2 rounded-full" :class="dotClass" />{{ label }}
  </span>
</template>

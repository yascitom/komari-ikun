<script setup lang="ts">
import { computed } from 'vue';
import { usePublicInfo } from '../composables/usePublicInfo';
import { t } from '../lib/copy';

const { settings } = usePublicInfo();
const meme = computed(() => settings.value.meme_mode);
</script>

<template>
  <main class="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-4 text-center">
    <div class="text-6xl">🏀</div>
    <p class="text-xl font-bold">404 · {{ t('notFound', meme) }}</p>
    <router-link to="/" class="rounded-lg border border-line bg-card px-4 py-2 text-sm hover:border-accent">
      {{ t('detailBack', meme) }}
    </router-link>
  </main>
</template>

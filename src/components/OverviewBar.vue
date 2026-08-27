<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import { formatBytes } from '../lib/format';

const props = defineProps<{ total: number; online: number; trafficBytes: number; meme: boolean }>();
const traffic = computed(() => formatBytes(props.trafficBytes));
</script>

<template>
  <section class="grid grid-cols-3 gap-3">
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold text-accent">{{ online }}<span class="text-sm text-mute"> / {{ total }}</span></div>
      <div class="text-xs text-mute">{{ t('overviewDebuted', meme) }} / {{ t('overviewTrainees', meme) }}</div>
    </div>
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold">{{ traffic }}</div>
      <div class="text-xs text-mute">{{ t('overviewTraffic', meme) }}</div>
    </div>
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold">{{ online === total && total > 0 ? '💯' : '🏀' }}</div>
      <div class="text-xs text-mute">{{ online === total && total > 0 ? t('loadNormal', meme) : t('loadingData', meme) }}</div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import { formatBytes } from '../lib/format';
import { useCountUp } from '../composables/useCountUp';

const props = defineProps<{
  total: number;
  online: number;
  trafficBytes: number;
  meme: boolean;
  extras?: { key: string; label: string; value: string }[];
}>();

const traffic = computed(() => formatBytes(props.trafficBytes));
// 出道数滚动动画（§4.2），total 保持原样
const onlineDisplay = useCountUp(computed(() => props.online));
const mood = computed(() => {
  if (props.total === 0) return { icon: '🏀', text: t('noNodes', props.meme) };
  if (props.online === props.total) return { icon: '💯', text: t('loadNormal', props.meme) };
  return { icon: '🏚️', text: t('offlineCount', props.meme, { n: props.total - props.online }) };
});
</script>

<template>
  <section class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold text-accent">{{ onlineDisplay }}<span class="text-sm text-mute"> / {{ total }}</span></div>
      <div class="text-xs text-mute">{{ t('overviewDebuted', meme) }} / {{ t('overviewTrainees', meme) }}</div>
    </div>
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold">{{ traffic }}</div>
      <div class="text-xs text-mute">{{ t('overviewTraffic', meme) }}</div>
    </div>
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold">{{ mood.icon }}</div>
      <div class="text-xs text-mute">{{ mood.text }}</div>
    </div>
    <div v-for="e in extras ?? []" :key="e.key" class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold">{{ e.value }}</div>
      <div class="text-xs text-mute">{{ e.label }}</div>
    </div>
  </section>
</template>

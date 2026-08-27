<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { usePingSummary } from '../composables/usePingSummary';
import { t } from '../lib/copy';

const props = defineProps<{ uuid: string; meme: boolean }>();
const { states, ensure } = usePingSummary();

const el = ref<HTMLDivElement | null>(null);
let io: IntersectionObserver | null = null;

const state = computed(() => states[props.uuid]);
const lossRate = computed(() => {
  const boxes = state.value?.boxes ?? [];
  if (boxes.length === 0) return null;
  return Math.round((boxes.filter((b) => b === 'loss').length / boxes.length) * 100);
});

onMounted(() => {
  io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        ensure(props.uuid);
        io?.disconnect();
      }
    },
    { rootMargin: '100px' },
  );
  if (el.value) io.observe(el.value);
});
onBeforeUnmount(() => io?.disconnect());
</script>

<template>
  <div ref="el" class="flex items-center gap-1.5" :class="{ 'mt-2': state && state.boxes.length > 0 }" :title="`Ping · ${lossRate === null ? '-' : lossRate + '% 丢包'}`">
    <template v-if="state && state.boxes.length > 0">
      <span
        v-for="(b, i) in state.boxes"
        :key="i"
        class="h-2.5 w-1 rounded-sm"
        :class="b === 'ok' ? 'bg-green-500' : 'bg-red-500'"
      />
      <span class="ml-1 text-xs text-mute">
        {{ state.avg === null ? '-' : state.avg + 'ms' }}
        <template v-if="lossRate !== null && lossRate >= 20"> · {{ t('pingLossy', meme) }}</template>
        <template v-else-if="lossRate === 0 && state.avg !== null && state.avg < 50"> · {{ t('pingFast', meme) }}</template>
      </span>
    </template>
  </div>
</template>

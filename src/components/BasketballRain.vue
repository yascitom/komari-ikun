<script setup lang="ts">
import { onMounted } from 'vue';
import { t } from '../lib/copy';

const props = defineProps<{ meme: boolean; audioUrl: string }>();
const emit = defineEmits<{ done: [] }>();

const balls = Array.from({ length: 30 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 10) * 0.25,
  size: 20 + ((i * 13) % 28),
  duration: 2.5 + (i % 5) * 0.4,
}));

onMounted(() => {
  if (props.audioUrl) new Audio(props.audioUrl).play().catch(() => {});
  setTimeout(() => emit('done'), 5000);
});
</script>

<template>
  <div class="pointer-events-none fixed inset-0 z-50 overflow-hidden">
    <span
      v-for="(b, i) in balls"
      :key="i"
      class="absolute -top-10 animate-basket-fall"
      :style="{ left: `${b.left}%`, animationDelay: `${b.delay}s`, animationDuration: `${b.duration}s`, fontSize: `${b.size}px` }"
      >🏀</span
    >
    <div class="absolute left-1/2 top-1/3 -translate-x-1/2 text-center">
      <div class="whitespace-nowrap text-4xl font-black text-accent drop-shadow-lg">{{ meme ? t('eggBanner', true) : '🏀' }}</div>
      <div v-if="meme" class="mt-2 text-sm text-mute">{{ t('eggCourt', true) }}</div>
    </div>
  </div>
</template>

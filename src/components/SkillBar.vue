<script setup lang="ts">
import { computed } from 'vue';
import { formatPercent, toKun } from '../lib/format';

const props = defineProps<{
  icon: string;
  label: string;
  percent: number; // 0-100
  detail: string;
  highText: string; // percent > 90 时替换 detail 显示
}>();

const high = computed(() => props.percent > 90);
const width = computed(() => `${Math.min(100, Math.max(0, props.percent)).toFixed(1)}%`);
const tooltip = computed(() => `${formatPercent(props.percent)} ≈ ${toKun(props.percent)}`);
</script>

<template>
  <div class="flex items-center gap-2 text-xs" :title="tooltip">
    <span class="w-4 shrink-0 text-center">{{ icon }}</span>
    <span class="w-24 shrink-0 truncate text-mute">{{ label }}</span>
    <span class="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-line">
      <span
        class="skillbar-fill absolute inset-y-0 left-0 rounded-full transition-all duration-500"
        :class="high ? 'bg-red-500' : 'bg-accent'"
        :style="{ width }"
      />
    </span>
    <span class="w-28 shrink-0 truncate text-right" :class="high ? 'text-red-400' : 'text-mute'">
      {{ high ? highText : detail }}
    </span>
  </div>
</template>

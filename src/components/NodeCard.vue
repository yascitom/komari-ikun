<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import { formatBytes, formatSpeed, formatUptime } from '../lib/format';
import { expiryLevel, netPercent, type NodeStatus } from '../lib/live';
import type { LiveNodeData, NodeInfo } from '../types/komari';
import StatusBadge from './StatusBadge.vue';
import SkillBar from './SkillBar.vue';
import PingMini from './PingMini.vue';

const props = defineProps<{
  node: NodeInfo;
  live?: LiveNodeData;
  status: NodeStatus;
  meme: boolean;
  seal: string;
  fav: boolean;
  expiryDays: number | null;
  showExpiry: boolean;
  showPing: boolean;
  index: number; // 入场动画 stagger 序号
}>();

defineEmits<{ toggleFav: [] }>();

const pct = (used: number, total: number) => (total > 0 ? (used / total) * 100 : 0);

const cpu = computed(() => props.live?.cpu.usage ?? 0);
const memPct = computed(() => (props.live ? pct(props.live.ram.used, props.live.ram.total) : 0));
const diskPct = computed(() => (props.live ? pct(props.live.disk.used, props.live.disk.total) : 0));
const netPct = computed(() => (props.live ? netPercent(props.live.network.up + props.live.network.down) : 0));
const netDetail = computed(() =>
  props.live ? `↑${formatSpeed(props.live.network.up)} ↓${formatSpeed(props.live.network.down)}` : '-',
);
const memDetail = computed(() =>
  props.live ? `${formatBytes(props.live.ram.used)}/${formatBytes(props.live.ram.total)}` : '-',
);
const diskDetail = computed(() =>
  props.live ? `${formatBytes(props.live.disk.used)}/${formatBytes(props.live.disk.total)}` : '-',
);
const cpuDetail = computed(() => (props.live ? `${props.live.cpu.usage.toFixed(1)}%` : '-'));
const offline = computed(() => props.status === 'offline');

const expiryInfo = computed(() => expiryLevel(props.expiryDays));
const expiryClass = computed(
  () =>
    ({
      expired: 'text-red-400',
      danger: 'text-red-400',
      warning: 'text-yellow-400',
      safe: 'text-mute',
      none: 'text-mute',
    })[expiryInfo.value],
);
const expiryText = computed(() => {
  if (props.expiryDays === null) return '';
  return props.expiryDays < 0
    ? t('contractExpired', props.meme)
    : t('detailContract', props.meme, { days: props.expiryDays });
});
</script>

<template>
  <router-link
    :to="`/instance/${node.uuid}`"
    class="overalls card-enter block rounded-xl bg-card p-4 pl-5 transition hover:border-accent hover:-translate-y-0.5 hover:shadow-lg hover:shadow-accent/10 border border-line"
    :class="{ 'opacity-60 grayscale': offline }"
    :style="{ '--i': index }"
  >
    <div class="mb-3 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="truncate font-bold">{{ node.region }} {{ node.name }}</div>
        <div class="truncate text-xs text-mute">{{ node.os }} · {{ node.cpu_cores }}C</div>
      </div>
      <button
        class="shrink-0 text-base leading-none"
        :class="fav ? 'text-accent' : 'text-mute/40 hover:text-accent'"
        :title="fav ? '取消收藏' : '收藏'"
        @click.prevent.stop="$emit('toggleFav')"
      >{{ fav ? '★' : '☆' }}</button>
      <StatusBadge :status="status" :meme="meme" />
    </div>

    <p
      v-if="!offline && showExpiry && expiryDays !== null"
      class="mb-2 text-xs"
      :class="expiryClass"
    >{{ expiryText }}</p>

    <div v-if="offline" class="py-2 text-center">
      <span class="inline-block -rotate-12 rounded border-2 border-red-500 px-3 py-1 text-base font-bold text-red-500">
        {{ seal }}
      </span>
    </div>

    <div v-else class="flex flex-col gap-2">
      <SkillBar icon="🏀" :label="t('skillCpu', meme)" :percent="cpu" :detail="cpuDetail" :high-text="t('skillCpuHigh', meme)" />
      <SkillBar icon="🎤" :label="t('skillMem', meme)" :percent="memPct" :detail="memDetail" :high-text="t('skillMemHigh', meme)" />
      <SkillBar icon="🎧" :label="t('skillNet', meme)" :percent="netPct" :detail="netDetail" :high-text="t('skillNetHigh', meme)" />
      <SkillBar icon="💃" :label="t('skillDisk', meme)" :percent="diskPct" :detail="diskDetail" :high-text="t('skillDiskHigh', meme)" />
      <div class="mt-1 flex items-center justify-between text-xs text-mute">
        <span>{{ live ? formatUptime(live.uptime, meme) : t('statusLoading', meme) }}</span>
        <span v-if="live && cpu > 90" class="text-red-400">{{ t('loadHigh', meme) }}</span>
      </div>
      <PingMini v-if="showPing" :uuid="node.uuid" :meme="meme" />
    </div>
  </router-link>
</template>

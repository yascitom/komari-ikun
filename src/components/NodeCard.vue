<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import { formatBytes, formatSpeed, formatUptime } from '../lib/format';
import { netPercent, type NodeStatus } from '../lib/live';
import type { LiveNodeData, NodeInfo } from '../types/komari';
import StatusBadge from './StatusBadge.vue';
import SkillBar from './SkillBar.vue';

const props = defineProps<{
  node: NodeInfo;
  live?: LiveNodeData;
  status: NodeStatus;
  meme: boolean;
  seal: string;
}>();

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
</script>

<template>
  <router-link
    :to="`/instance/${node.uuid}`"
    class="overalls block rounded-xl bg-card p-4 pl-5 transition hover:border-accent hover:-translate-y-0.5 hover:shadow-lg hover:shadow-accent/10 border border-line"
    :class="{ 'opacity-60 grayscale': offline }"
  >
    <div class="mb-3 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="truncate font-bold">{{ node.region }} {{ node.name }}</div>
        <div class="truncate text-xs text-mute">{{ node.os }} · {{ node.cpu_cores }}C</div>
      </div>
      <StatusBadge :status="status" :meme="meme" />
    </div>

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
    </div>
  </router-link>
</template>

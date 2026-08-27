<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import { formatBytes, formatSpeed, formatUptime } from '../lib/format';
import type { LiveNodeData, NodeInfo } from '../types/komari';

const props = defineProps<{
  nodes: NodeInfo[];
  liveMap: Record<string, LiveNodeData>;
  online: string[] | null;
  meme: boolean;
}>();
defineEmits<{ close: [] }>();

const pct = (used: number, total: number) => (total > 0 ? `${((used / total) * 100).toFixed(1)}%` : '-');

const rows = computed(() => [
  { label: t('statusOnline', props.meme) + ' / ' + t('statusOffline', props.meme), get: (n: NodeInfo) => (props.online === null ? '-' : props.online.includes(n.uuid) ? t('statusOnline', props.meme) : t('statusOffline', props.meme)) },
  { label: t('skillCpu', props.meme), get: (n: NodeInfo) => (props.liveMap[n.uuid] ? `${props.liveMap[n.uuid].cpu.usage.toFixed(1)}%` : '-') },
  { label: t('skillMem', props.meme), get: (n: NodeInfo) => (props.liveMap[n.uuid] ? pct(props.liveMap[n.uuid].ram.used, props.liveMap[n.uuid].ram.total) : '-') },
  { label: t('skillDisk', props.meme), get: (n: NodeInfo) => (props.liveMap[n.uuid] ? pct(props.liveMap[n.uuid].disk.used, props.liveMap[n.uuid].disk.total) : '-') },
  { label: t('skillNet', props.meme), get: (n: NodeInfo) => (props.liveMap[n.uuid] ? `↑${formatSpeed(props.liveMap[n.uuid].network.up)} ↓${formatSpeed(props.liveMap[n.uuid].network.down)}` : '-') },
  { label: t('overviewTraffic', props.meme), get: (n: NodeInfo) => (props.liveMap[n.uuid] ? formatBytes(props.liveMap[n.uuid].network.totalUp + props.liveMap[n.uuid].network.totalDown) : '-') },
  { label: 'Uptime', get: (n: NodeInfo) => (props.liveMap[n.uuid] ? formatUptime(props.liveMap[n.uuid].uptime, props.meme) : '-') },
  { label: t('ovCost', props.meme), get: (n: NodeInfo) => (n.price === -1 ? t('free', props.meme) : n.price > 0 ? `${n.currency}${n.price}/${n.billing_cycle}d` : '-') },
]);
</script>

<template>
  <div class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" @click.self="$emit('close')">
    <div class="max-h-[85vh] w-full max-w-3xl overflow-auto rounded-xl border border-line bg-bg p-4">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-lg font-bold">{{ t('compareTitle', meme) }}</h2>
        <button class="rounded border border-line px-2 py-0.5 text-sm text-mute hover:border-accent" @click="$emit('close')">✕</button>
      </div>
      <table class="w-full text-sm">
        <thead>
          <tr class="text-left text-xs text-mute">
            <th class="px-2 py-1"></th>
            <th v-for="n in nodes" :key="n.uuid" class="px-2 py-1 font-bold text-ink">{{ n.region }} {{ n.name }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.label" class="border-t border-line">
            <td class="px-2 py-1.5 text-mute">{{ r.label }}</td>
            <td v-for="n in nodes" :key="n.uuid" class="px-2 py-1.5">{{ r.get(n) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

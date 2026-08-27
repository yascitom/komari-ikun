<script setup lang="ts">
import { t } from '../lib/copy';
import { formatSpeed, formatUptime } from '../lib/format';
import type { NodeStatus } from '../lib/live';
import type { LiveNodeData, NodeInfo } from '../types/komari';
import StatusBadge from './StatusBadge.vue';

defineProps<{
  nodes: NodeInfo[];
  liveMap: Record<string, LiveNodeData>;
  statusOf: (uuid: string) => NodeStatus;
  meme: boolean;
}>();
</script>

<template>
  <div class="overflow-x-auto rounded-xl border border-line">
    <table class="w-full min-w-[720px] text-sm">
      <thead class="bg-card text-left text-xs text-mute">
        <tr>
          <th class="px-3 py-2">{{ t('overviewTrainees', meme) }}</th>
          <th class="px-3 py-2">状态</th>
          <th class="px-3 py-2">{{ t('skillCpu', meme) }}</th>
          <th class="px-3 py-2">{{ t('skillMem', meme) }}</th>
          <th class="px-3 py-2">{{ t('skillNet', meme) }}</th>
          <th class="px-3 py-2">{{ t('skillDisk', meme) }}</th>
          <th class="px-3 py-2">Uptime</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="n in nodes"
          :key="n.uuid"
          class="cursor-pointer border-t border-line hover:bg-card"
          :class="{ 'opacity-60 grayscale': statusOf(n.uuid) === 'offline' }"
          @click="$router.push(`/instance/${n.uuid}`)"
        >
          <td class="px-3 py-2 font-medium">{{ n.region }} {{ n.name }}</td>
          <td class="px-3 py-2"><StatusBadge :status="statusOf(n.uuid)" :meme="meme" /></td>
          <td class="px-3 py-2">{{ liveMap[n.uuid] ? liveMap[n.uuid].cpu.usage.toFixed(1) + '%' : '-' }}</td>
          <td class="px-3 py-2">
            {{ liveMap[n.uuid] && liveMap[n.uuid].ram.total > 0 ? ((liveMap[n.uuid].ram.used / liveMap[n.uuid].ram.total) * 100).toFixed(1) + '%' : '-' }}
          </td>
          <td class="px-3 py-2">
            <template v-if="liveMap[n.uuid]">↑{{ formatSpeed(liveMap[n.uuid].network.up) }} ↓{{ formatSpeed(liveMap[n.uuid].network.down) }}</template>
            <template v-else>-</template>
          </td>
          <td class="px-3 py-2">
            {{ liveMap[n.uuid] && liveMap[n.uuid].disk.total > 0 ? ((liveMap[n.uuid].disk.used / liveMap[n.uuid].disk.total) * 100).toFixed(1) + '%' : '-' }}
          </td>
          <td class="px-3 py-2 text-mute">{{ liveMap[n.uuid] ? formatUptime(liveMap[n.uuid].uptime, meme) : '-' }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

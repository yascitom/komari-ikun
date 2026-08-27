<script setup lang="ts">
import { computed, ref } from 'vue';
import { t } from '../lib/copy';
import { computeHealth, type HealthReason } from '../lib/health';
import { computeValue } from '../lib/value';
import { buildSnapshot, toCSV, toJSON } from '../lib/snapshot';
import type { LiveNodeData, NodeInfo } from '../types/komari';

const props = defineProps<{
  nodes: NodeInfo[];
  liveMap: Record<string, LiveNodeData>;
  online: string[] | null;
  meme: boolean;
}>();
defineEmits<{ close: [] }>();

type Tab = 'health' | 'value' | 'export' | 'matrix';
const tab = ref<Tab>('health');

const reasonText = (r: HealthReason): string =>
  ({ offline: t('statusOffline', props.meme), cpu: t('skillCpuHigh', props.meme), mem: t('skillMemHigh', props.meme), disk: t('skillDiskHigh', props.meme), expiry: t('expirySoon', props.meme) })[r];

const issues = computed(() => computeHealth(props.nodes, props.liveMap, props.online, new Date()));
const value = computed(() => computeValue(props.nodes));

const groups = computed(() => {
  const m = new Map<string, NodeInfo[]>();
  for (const n of props.nodes) {
    const g = n.group || t('ungrouped', props.meme);
    m.set(g, [...(m.get(g) ?? []), n]);
  }
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
});

function dotClass(uuid: string): string {
  if (props.online === null) return 'bg-zinc-500';
  return props.online.includes(uuid) ? 'bg-green-500' : 'bg-red-500';
}

function download(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  // 延迟回收：部分浏览器在 click 同步流程中立即 revoke 会导致下载失败
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function exportCSV() {
  // BOM 避免 Windows Excel 打开中文乱码（仅 CSV，JSON 不加）
  download(`komari-snapshot-${Date.now()}.csv`, '\uFEFF' + toCSV(buildSnapshot(props.nodes, props.liveMap, props.online)), 'text/csv;charset=utf-8');
}
function exportJSON() {
  download(`komari-snapshot-${Date.now()}.json`, toJSON(buildSnapshot(props.nodes, props.liveMap, props.online)), 'application/json');
}

const tabs: { key: Tab; label: () => string }[] = [
  { key: 'health', label: () => t('healthTitle', props.meme) },
  { key: 'value', label: () => t('valueTitle', props.meme) },
  { key: 'export', label: () => t('exportTitle', props.meme) },
  { key: 'matrix', label: () => t('matrixTitle', props.meme) },
];
</script>

<template>
  <div class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" @click.self="$emit('close')">
    <div class="max-h-[85vh] w-full max-w-2xl overflow-auto rounded-xl border border-line bg-bg p-4">
      <div class="mb-3 flex items-center justify-between">
        <div class="flex gap-1">
          <button
            v-for="tb in tabs"
            :key="tb.key"
            class="rounded-lg border px-3 py-1 text-sm"
            :class="tab === tb.key ? 'border-accent text-accent' : 'border-line text-mute'"
            @click="tab = tb.key"
          >{{ tb.label() }}</button>
        </div>
        <button class="rounded border border-line px-2 py-0.5 text-sm text-mute hover:border-accent" @click="$emit('close')">✕</button>
      </div>

      <!-- 塌房预警 -->
      <div v-if="tab === 'health'">
        <p v-if="issues.length === 0" class="py-8 text-center text-sm text-mute">✅ {{ t('healthy', meme) }}</p>
        <div v-for="i in issues" :key="i.uuid" class="mb-2 flex items-center justify-between rounded-lg border border-line bg-card px-3 py-2 text-sm">
          <router-link :to="`/instance/${i.uuid}`" class="font-medium hover:text-accent" @click="$emit('close')">{{ i.name }}</router-link>
          <span class="flex gap-1">
            <span v-for="r in i.reasons" :key="r" class="rounded bg-red-500/15 px-1.5 py-0.5 text-xs text-red-400">{{ reasonText(r) }}</span>
          </span>
        </div>
      </div>

      <!-- 身价排行 -->
      <div v-else-if="tab === 'value'">
        <table class="w-full text-sm">
          <thead><tr class="text-left text-xs text-mute"><th class="px-2 py-1">#</th><th class="px-2 py-1">{{ t('overviewTrainees', meme) }}</th><th class="px-2 py-1">{{ t('ovCost', meme) }}</th><th class="px-2 py-1">Score</th></tr></thead>
          <tbody>
            <tr v-for="(r, i) in value.paid" :key="r.uuid" class="border-t border-line">
              <td class="px-2 py-1.5 text-mute">{{ i + 1 }}</td>
              <td class="px-2 py-1.5">{{ r.region }} {{ r.name }}</td>
              <td class="px-2 py-1.5">{{ r.currency }}{{ r.price }}/{{ r.cycle }}d</td>
              <td class="px-2 py-1.5 text-accent">{{ r.score.toFixed(2) }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="value.free.length > 0" class="mt-3 text-xs text-mute">
          {{ t('free', meme) }}：{{ value.free.map((n) => n.name).join('、') }}
        </p>
      </div>

      <!-- 全家福导出 -->
      <div v-else-if="tab === 'export'" class="flex flex-col items-center gap-3 py-8">
        <p class="text-sm text-mute">{{ nodes.length }} {{ t('overviewTrainees', meme) }}</p>
        <div class="flex gap-2">
          <button class="rounded-lg border border-line px-4 py-2 text-sm hover:border-accent" @click="exportCSV">CSV</button>
          <button class="rounded-lg border border-line px-4 py-2 text-sm hover:border-accent" @click="exportJSON">JSON</button>
        </div>
      </div>

      <!-- 厂牌战力图 -->
      <div v-else>
        <div v-for="[g, list] in groups" :key="g" class="mb-3 rounded-lg border border-line bg-card p-3">
          <div class="mb-2 flex items-center justify-between text-sm">
            <span class="font-medium">{{ g }}</span>
            <span class="text-xs text-mute">{{ list.filter((n) => online?.includes(n.uuid)).length }} / {{ list.length }}</span>
          </div>
          <div class="flex flex-wrap gap-1">
            <span v-for="n in list" :key="n.uuid" class="h-3 w-3 rounded-sm" :class="dotClass(n.uuid)" :title="n.name" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

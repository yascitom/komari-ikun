<script setup lang="ts">
import { computed, ref } from 'vue';
import { useNodes } from '../composables/useNodes';
import { useLiveData } from '../composables/useLiveData';
import { useLoadRecords } from '../composables/useLoadRecords';
import { usePingRecords } from '../composables/usePingRecords';
import { usePublicInfo } from '../composables/usePublicInfo';
import { t } from '../lib/copy';
import { daysToExpiry, formatBytes, formatSpeed, formatUptime } from '../lib/format';
import StatusBadge from '../components/StatusBadge.vue';
import SkillBar from '../components/SkillBar.vue';
import ErrorBanner from '../components/ErrorBanner.vue';
import LineChart from '../components/LineChart.vue';
import { deriveNodeStatus, NET_FULL_SCALE } from '../lib/live';

const props = defineProps<{ uuid: string }>();

const { byUuid, nodes, load: loadNodes } = useNodes();
const { online, data: liveMap } = useLiveData(() => [props.uuid]);
const { settings } = usePublicInfo();

const uuidRef = computed(() => props.uuid);
const hours = ref(4);
const { points, error: loadErr, reload } = useLoadRecords(uuidRef, hours);
const { series: pingSeries, error: pingErr, reload: reloadPing } = usePingRecords(uuidRef, hours);

const meme = computed(() => settings.value.meme_mode);
const node = computed(() => byUuid(props.uuid));
const live = computed(() => liveMap.value[props.uuid]);
const status = computed(() => deriveNodeStatus(online.value, props.uuid));

if (nodes.value.length === 0) loadNodes();

const pct = (used: number, total: number) => (total > 0 ? (used / total) * 100 : 0);
const expiryDays = computed(() => daysToExpiry(node.value?.expired_at ?? null, new Date()));

const hourOptions = [
  { label: '4h', value: 4 },
  { label: '24h', value: 24 },
  { label: '7d', value: 168 },
];

const loadCharts = computed(() => {
  if (!points.value) return [];
  const p = points.value;
  return [
    { title: t('skillCpu', meme.value), percent: true, series: [{ name: 'CPU %', data: p.cpu }] },
    { title: 'Load', percent: false, series: [{ name: 'Load', data: p.load }] },
    { title: t('skillMem', meme.value), percent: true, series: [{ name: 'RAM %', data: p.ramPercent }] },
    { title: t('skillDisk', meme.value), percent: true, series: [{ name: 'Disk %', data: p.diskPercent }] },
    { title: t('skillNet', meme.value), percent: false, series: [{ name: '↓ B/s', data: p.netIn }, { name: '↑ B/s', data: p.netOut }] },
  ];
});

// pairs 模式下 categories 仅用于空态判断：任一序列有 points 即视为有数据
const pingCategories = computed(() => pingSeries.value.find((s) => s.points.length > 0)?.points.map(([time]) => time) ?? []);
</script>

<template>
  <main class="mx-auto flex max-w-6xl flex-col gap-4 p-4">
    <router-link to="/" class="text-sm text-mute hover:text-accent">← {{ t('detailBack', meme) }}</router-link>

    <ErrorBanner v-if="loadErr" :message="t('errorLoad', meme)" :retry-text="t('errorRetry', meme)" @retry="reload" />

    <section v-if="node" class="overalls rounded-xl border border-line bg-card p-4 pl-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h1 class="text-xl font-bold">{{ node.region }} {{ node.name }}</h1>
        <StatusBadge :status="status" :meme="meme" />
      </div>
      <p class="mt-1 text-sm text-mute">
        {{ t('detailTitle', meme) }} · {{ node.os }} · {{ node.kernel_version }} · {{ node.arch }}
        · {{ node.cpu_name }} ({{ node.cpu_cores }}C)<template v-if="node.virtualization"> · {{ node.virtualization }}</template><template v-if="node.gpu_name && node.gpu_name !== 'None'"> · {{ node.gpu_name }}</template>
        · {{ formatBytes(node.mem_total) }} / {{ formatBytes(node.disk_total) }}
      </p>
      <p v-if="expiryDays !== null" class="mt-1 text-sm" :class="expiryDays <= 5 ? 'text-red-400' : 'text-mute'">
        {{ expiryDays < 0 ? t('contractExpired', meme) : t('detailContract', meme, { days: expiryDays }) }}
      </p>
    </section>

    <section v-if="live" class="rounded-xl border border-line bg-card p-4">
      <h2 class="mb-3 text-sm font-medium">{{ t('realtime', meme) }}</h2>
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <SkillBar icon="🏀" :label="t('skillCpu', meme)" :percent="live.cpu.usage" :detail="`${live.cpu.usage.toFixed(1)}%`" :high-text="t('skillCpuHigh', meme)" />
        <SkillBar icon="🎤" :label="t('skillMem', meme)" :percent="pct(live.ram.used, live.ram.total)" :detail="`${formatBytes(live.ram.used)}/${formatBytes(live.ram.total)}`" :high-text="t('skillMemHigh', meme)" />
        <SkillBar icon="🎧" :label="t('skillNet', meme)" :percent="Math.min(100, ((live.network.up + live.network.down) / NET_FULL_SCALE) * 100)" :detail="`↑${formatSpeed(live.network.up)} ↓${formatSpeed(live.network.down)}`" :high-text="t('skillNetHigh', meme)" />
        <SkillBar icon="💃" :label="t('skillDisk', meme)" :percent="pct(live.disk.used, live.disk.total)" :detail="`${formatBytes(live.disk.used)}/${formatBytes(live.disk.total)}`" :high-text="t('skillDiskHigh', meme)" />
      </div>
      <p class="mt-3 text-xs text-mute">
        {{ formatUptime(live.uptime, meme) }} · {{ t('connections', meme) }} TCP {{ live.connections.tcp }} / UDP {{ live.connections.udp }}
        · {{ t('processes', meme) }} {{ live.process }}
      </p>
    </section>

    <div class="flex gap-2">
      <button
        v-for="o in hourOptions"
        :key="o.value"
        class="rounded-lg border px-3 py-1 text-sm"
        :class="hours === o.value ? 'border-accent text-accent' : 'border-line text-mute'"
        @click="hours = o.value"
      >
        {{ o.label }}
      </button>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <LineChart
        v-for="c in loadCharts"
        :key="c.title"
        :title="c.title"
        :categories="points?.times ?? []"
        :series="c.series"
        :percent="c.percent"
        :meme="meme"
      />
      <LineChart
        :title="t('pingTitle', meme)"
        :categories="pingCategories"
        :series="pingSeries"
        :pairs="true"
        :meme="meme"
      />
    </div>
    <ErrorBanner v-if="pingErr" :message="t('errorLoad', meme)" :retry-text="t('errorRetry', meme)" @retry="reloadPing" />
  </main>
</template>

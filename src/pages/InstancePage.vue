<script setup lang="ts">
import { computed, ref } from 'vue';
import { useNodes } from '../composables/useNodes';
import { useLiveData } from '../composables/useLiveData';
import { useLoadRecords } from '../composables/useLoadRecords';
import { usePingRecords } from '../composables/usePingRecords';
import { usePublicInfo } from '../composables/usePublicInfo';
import { t } from '../lib/copy';
import { daysToExpiry, formatBytes, formatSpeed, formatUptime } from '../lib/format';
import { predictDiskFull } from '../lib/predict';
import StatusBadge from '../components/StatusBadge.vue';
import SkillBar from '../components/SkillBar.vue';
import ErrorBanner from '../components/ErrorBanner.vue';
import LineChart from '../components/LineChart.vue';
import { deriveNodeStatus, expiryLevel, netPercent } from '../lib/live';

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
// 与 NodeCard 对齐：expired/danger 红、warning 黄、safe/none 灰
const expiryClass = computed(() => {
  const lvl = expiryLevel(expiryDays.value);
  if (lvl === 'expired' || lvl === 'danger') return 'text-red-400';
  if (lvl === 'warning') return 'text-yellow-400';
  return 'text-mute';
});

const hourOptions = [
  { label: '1h', value: 1 },
  { label: '4h', value: 4 },
  { label: '12h', value: 12 },
  { label: '24h', value: 24 },
  { label: '3d', value: 72 },
  { label: '7d', value: 168 },
];

// 磁盘图从 v-for 拆出单独渲染（下方挂耗尽预测行），此处仅 CPU/Load/内存/网络
const loadCharts = computed(() => {
  if (!points.value) return [];
  const p = points.value;
  return [
    { title: t('skillCpu', meme.value), percent: true, series: [{ name: 'CPU %', data: p.cpu }] },
    { title: 'Load', percent: false, series: [{ name: 'Load', data: p.load }] },
    { title: t('skillMem', meme.value), percent: true, series: [{ name: 'RAM %', data: p.ramPercent }] },
    { title: t('skillNet', meme.value), percent: false, series: [{ name: '↓ B/s', data: p.netIn }, { name: '↑ B/s', data: p.netOut }] },
  ];
});

// LoadRecord.gpu 类型必填但 API 对无 GPU 节点可能省略，元素判空用 ?? 0
const hasGpu = computed(() => (points.value?.gpu ?? []).some((v) => (v ?? 0) > 0));

const diskDays = computed(() => {
  const p = points.value;
  if (!p || p.times.length < 10) return null;
  return predictDiskFull(p.times, p.diskBytes, node.value?.disk_total ?? 0);
});
// 三态：null 不展示；'stable' 稳如老狗；number 预计写满天数
const diskText = computed(() =>
  diskDays.value === 'stable'
    ? t('diskStable', meme.value)
    : diskDays.value === null
      ? ''
      : t('diskFull', meme.value, { days: diskDays.value }),
);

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
      <p v-if="expiryDays !== null" class="mt-1 text-sm" :class="expiryClass">
        {{ expiryDays < 0 ? t('contractExpired', meme) : t('detailContract', meme, { days: expiryDays }) }}
      </p>
    </section>

    <section v-if="live" class="rounded-xl border border-line bg-card p-4">
      <h2 class="mb-3 text-sm font-medium">{{ t('realtime', meme) }}</h2>
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <SkillBar icon="🏀" :label="t('skillCpu', meme)" :percent="live.cpu.usage" :detail="`${live.cpu.usage.toFixed(1)}%`" :high-text="t('skillCpuHigh', meme)" />
        <SkillBar icon="🎤" :label="t('skillMem', meme)" :percent="pct(live.ram.used, live.ram.total)" :detail="`${formatBytes(live.ram.used)}/${formatBytes(live.ram.total)}`" :high-text="t('skillMemHigh', meme)" />
        <SkillBar icon="🎧" :label="t('skillNet', meme)" :percent="netPercent(live.network.up + live.network.down)" :detail="`↑${formatSpeed(live.network.up)} ↓${formatSpeed(live.network.down)}`" :high-text="t('skillNetHigh', meme)" />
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
      <div v-if="points" :key="'disk-wrap'">
        <LineChart
          :title="t('skillDisk', meme)"
          :categories="points?.times ?? []"
          :series="[{ name: 'Disk %', data: points?.diskPercent ?? [] }]"
          :percent="true"
          :meme="meme"
        />
        <p v-if="diskDays !== null" class="-mt-2 pb-1 pr-3 text-right text-xs text-mute">💽 {{ diskText }}</p>
      </div>
      <LineChart
        v-if="hasGpu"
        title="GPU %"
        :categories="points?.times ?? []"
        :series="[{ name: 'GPU %', data: points?.gpu ?? [] }]"
        :percent="true"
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

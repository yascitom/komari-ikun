<script setup lang="ts">
import { computed } from 'vue';
import { useNodes } from '../composables/useNodes';
import { useLiveData } from '../composables/useLiveData';
import { useFilter } from '../composables/useFilter';
import { usePublicInfo } from '../composables/usePublicInfo';
import { deriveNodeStatus } from '../lib/live';
import { dailySeal } from '../lib/easterEgg';
import OverviewBar from '../components/OverviewBar.vue';
import NodeCard from '../components/NodeCard.vue';
import NodeTable from '../components/NodeTable.vue';

const { nodes, load: loadNodes } = useNodes();
const { settings } = usePublicInfo();
const { online, data: liveMap } = useLiveData(() => nodes.value.map((n) => n.uuid));
const { search, group, view } = useFilter();

const meme = computed(() => settings.value.meme_mode);
const seal = computed(() => dailySeal(new Date()));

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return nodes.value.filter((n) => {
    if (group.value && n.group !== group.value) return false;
    if (!q) return true;
    return [n.name, n.region, n.cpu_name, n.group].some((s) => s.toLowerCase().includes(q));
  });
});

const onlineCount = computed(() => filtered.value.filter((n) => online.value?.includes(n.uuid)).length);
const trafficTotal = computed(() =>
  filtered.value.reduce((sum, n) => {
    const l = liveMap.value[n.uuid];
    return sum + (l ? l.network.totalUp + l.network.totalDown : 0);
  }, 0),
);
const statusOf = (uuid: string) => deriveNodeStatus(online.value, uuid);

const densityClass = computed(
  () => ({ compact: 'gap-2', comfortable: 'gap-4', large: 'gap-6' })[settings.value.card_density],
);

if (nodes.value.length === 0) loadNodes();
</script>

<template>
  <main class="mx-auto flex max-w-6xl flex-col gap-4 p-4">
    <div v-if="settings.banner_text" class="rounded-xl border border-accent/50 bg-accent/10 px-4 py-2 text-sm">
      {{ settings.banner_text }}
    </div>
    <OverviewBar :total="filtered.length" :online="onlineCount" :traffic-bytes="trafficTotal" :meme="meme" />

    <div v-if="view === 'card'" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" :class="densityClass">
      <NodeCard
        v-for="n in filtered"
        :key="n.uuid"
        :node="n"
        :live="liveMap[n.uuid]"
        :status="statusOf(n.uuid)"
        :meme="meme"
        :seal="seal"
      />
    </div>
    <NodeTable v-else :nodes="filtered" :live-map="liveMap" :status-of="statusOf" :meme="meme" />
  </main>
</template>

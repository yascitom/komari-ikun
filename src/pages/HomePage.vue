<script setup lang="ts">
import { computed } from 'vue';
import { useNodes } from '../composables/useNodes';
import { useLiveData } from '../composables/useLiveData';
import { useFilter } from '../composables/useFilter';
import { usePublicInfo } from '../composables/usePublicInfo';
import { useFavorites } from '../composables/useFavorites';
import { deriveNodeStatus } from '../lib/live';
import { dailySeal } from '../lib/easterEgg';
import { t } from '../lib/copy';
import { matchNode } from '../lib/search';
import { daysToExpiry } from '../lib/format';
import OverviewBar from '../components/OverviewBar.vue';
import NodeCard from '../components/NodeCard.vue';
import NodeTable from '../components/NodeTable.vue';

const { nodes, loaded, load: loadNodes } = useNodes();
const { settings } = usePublicInfo();
const { online, data: liveMap } = useLiveData(() => nodes.value.map((n) => n.uuid));
const { search, group, view } = useFilter();
const { onlyFavorites, has, toggle } = useFavorites();

const meme = computed(() => settings.value.meme_mode);
const seal = computed(() => dailySeal(new Date()));

const filtered = computed(() => {
  return nodes.value.filter((n) => {
    if (group.value && n.group !== group.value) return false;
    if (onlyFavorites.value && !has(n.uuid)) return false;
    return matchNode(n, search.value);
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
    <div class="flex flex-wrap items-center gap-2 text-sm">
      <button
        class="rounded-lg border px-3 py-1"
        :class="onlyFavorites ? 'border-accent text-accent' : 'border-line text-mute'"
        @click="onlyFavorites = !onlyFavorites"
      >★ {{ t('favoriteOnly', meme) }}</button>
    </div>
    <OverviewBar :total="filtered.length" :online="onlineCount" :traffic-bytes="trafficTotal" :meme="meme" />

    <div v-if="!loaded" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="i in 6" :key="i" class="skeleton h-44" />
    </div>
    <template v-else>
      <div v-if="view === 'card'" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" :class="densityClass">
        <NodeCard
          v-for="(n, i) in filtered"
          :key="n.uuid"
          :node="n"
          :live="liveMap[n.uuid]"
          :status="statusOf(n.uuid)"
          :meme="meme"
          :seal="seal"
          :fav="has(n.uuid)"
          :expiry-days="daysToExpiry(n.expired_at, new Date())"
          :show-expiry="settings.show_expiry_on_card"
          :show-ping="settings.ping_summary"
          :index="Math.min(i, 20)"
          @toggle-fav="toggle(n.uuid)"
        />
      </div>
      <NodeTable v-else :nodes="filtered" :live-map="liveMap" :status-of="statusOf" :meme="meme" />
    </template>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useNodes } from '../composables/useNodes';
import { useLiveData } from '../composables/useLiveData';
import { useFilter } from '../composables/useFilter';
import { usePublicInfo } from '../composables/usePublicInfo';
import { useFavorites } from '../composables/useFavorites';
import { useMe } from '../composables/useMe';
import { deriveNodeStatus } from '../lib/live';
import { dailySeal } from '../lib/easterEgg';
import { t } from '../lib/copy';
import { matchNode } from '../lib/search';
import { daysToExpiry } from '../lib/format';
import OverviewBar from '../components/OverviewBar.vue';
import NodeCard from '../components/NodeCard.vue';
import NodeTable from '../components/NodeTable.vue';
import ComparePanel from '../components/ComparePanel.vue';
import ToolsPanel from '../components/ToolsPanel.vue';

const { nodes, loaded, load: loadNodes, byUuid } = useNodes();
const { settings } = usePublicInfo();
const { online, data: liveMap } = useLiveData(() => nodes.value.map((n) => n.uuid));
const { search, group, view } = useFilter();
const { onlyFavorites, has, toggle } = useFavorites();
const { me, load: loadMe } = useMe();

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

const offlineCount = computed(() => filtered.value.filter((n) => online.value !== null && !online.value.includes(n.uuid)).length);
const highLoadCount = computed(
  () => filtered.value.filter((n) => (liveMap.value[n.uuid]?.cpu.usage ?? 0) > 90).length,
);
const expiringCount = computed(
  () =>
    filtered.value.filter((n) => {
      const d = daysToExpiry(n.expired_at, new Date());
      return d !== null && d >= 0 && d <= 10;
    }).length,
);
const costText = computed(() => {
  const byCurrency = new Map<string, number>();
  for (const n of filtered.value) {
    if (n.price > 0 && n.billing_cycle > 0) {
      byCurrency.set(n.currency, (byCurrency.get(n.currency) ?? 0) + (n.price / n.billing_cycle) * 30);
    }
  }
  const first = [...byCurrency.entries()][0];
  return first ? `${first[0]}${first[1].toFixed(2)}` : '-';
});

const overviewExtras = computed(() => {
  const s = settings.value;
  const out: { key: string; label: string; value: string }[] = [];
  if (s.ov_offline) out.push({ key: 'offline', label: t('ovOffline', meme.value), value: String(offlineCount.value) });
  if (s.ov_highload) out.push({ key: 'highload', label: t('ovHighload', meme.value), value: String(highLoadCount.value) });
  if (s.ov_expiring) out.push({ key: 'expiring', label: t('ovExpiring', meme.value), value: String(expiringCount.value) });
  if (s.ov_cost) out.push({ key: 'cost', label: t('ovCost', meme.value), value: costText.value });
  return out;
});

const densityClass = computed(
  () => ({ compact: 'gap-2', comfortable: 'gap-4', large: 'gap-6' })[settings.value.card_density],
);

const compareMode = ref(false);
const compareSel = ref<string[]>([]);
const showCompare = ref(false);

const showTools = ref(false);
const toolsMsg = ref('');

async function openTools() {
  if (me.value === null) await loadMe();
  if (me.value?.logged_in) {
    showTools.value = true;
  } else {
    toolsMsg.value = t('toolsNeedLogin', meme.value);
    setTimeout(() => (toolsMsg.value = ''), 2500);
  }
}

function toggleCompareMode() {
  compareMode.value = !compareMode.value;
  compareSel.value = [];
}
function onCardClick(uuid: string) {
  if (!compareMode.value) return;
  compareSel.value = compareSel.value.includes(uuid)
    ? compareSel.value.filter((u) => u !== uuid)
    : compareSel.value.length < 4
      ? [...compareSel.value, uuid]
      : compareSel.value;
}
const compareNodes = computed(() => compareSel.value.map((u) => byUuid(u)).filter((n): n is NonNullable<typeof n> => n !== null));

function onCardClickCapture(uuid: string, ev: MouseEvent) {
  if (!compareMode.value) return;
  if ((ev.target as HTMLElement).closest('button')) return;
  onCardClick(uuid);
  ev.preventDefault();
}

if (nodes.value.length === 0) loadNodes();
</script>

<template>
  <main class="mx-auto flex max-w-6xl flex-col gap-4 p-4">
    <div v-if="settings.banner_text" class="rounded-xl border border-accent/50 bg-accent/10 px-4 py-2 text-sm">
      {{ settings.banner_text }}
    </div>
    <div class="flex flex-wrap items-center gap-2 text-sm">
      <button
        v-if="settings.enable_tools"
        class="rounded-lg border border-line px-3 py-1 text-mute hover:border-accent"
        @click="openTools"
      >🧰 {{ t('tools', meme) }}</button>
      <span v-if="toolsMsg" class="text-xs text-red-400">{{ toolsMsg }}</span>
      <button
        class="rounded-lg border px-3 py-1"
        :class="onlyFavorites ? 'border-accent text-accent' : 'border-line text-mute'"
        @click="onlyFavorites = !onlyFavorites"
      >★ {{ t('favoriteOnly', meme) }}</button>
      <button
        class="rounded-lg border px-3 py-1"
        :class="compareMode ? 'border-accent text-accent' : 'border-line text-mute'"
        @click="toggleCompareMode"
      >⚖ {{ t('compareTitle', meme) }}</button>
      <button
        v-if="compareMode"
        class="rounded-lg border border-accent bg-accent/10 px-3 py-1 text-accent disabled:opacity-40"
        :disabled="compareSel.length < 2"
        @click="showCompare = true"
      >{{ t('comparePick', meme, { n: compareSel.length }) }} · {{ t('compareStart', meme) }}</button>
    </div>
    <OverviewBar :total="filtered.length" :online="onlineCount" :traffic-bytes="trafficTotal" :meme="meme" :extras="overviewExtras" />

    <div v-if="!loaded" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="i in 6" :key="i" class="skeleton h-44" />
    </div>
    <template v-else>
      <div v-if="view === 'card'" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" :class="densityClass">
        <div
          v-for="(n, i) in filtered"
          :key="n.uuid"
          :class="{ 'rounded-xl ring-2 ring-accent': compareSel.includes(n.uuid) }"
          @click.capture="onCardClickCapture(n.uuid, $event)"
        >
          <NodeCard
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
      </div>
      <NodeTable v-else :nodes="filtered" :live-map="liveMap" :status-of="statusOf" :meme="meme" />
    </template>
    <ComparePanel v-if="showCompare" :nodes="compareNodes" :live-map="liveMap" :online="online" :meme="meme" @close="showCompare = false" />
    <ToolsPanel v-if="showTools" :nodes="filtered" :live-map="liveMap" :online="online" :meme="meme" @close="showTools = false" />
  </main>
</template>

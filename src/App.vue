<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import SiteHeader from './components/SiteHeader.vue';
import SiteFooter from './components/SiteFooter.vue';
import ErrorBanner from './components/ErrorBanner.vue';
import BasketballRain from './components/BasketballRain.vue';
import { usePublicInfo } from './composables/usePublicInfo';
import { useAppearance } from './composables/useAppearance';
import { useNodes } from './composables/useNodes';
import { useLiveData } from './composables/useLiveData';
import { t } from './lib/copy';
import { isChickenChristmas } from './lib/easterEgg';
import { eggTrigger } from './lib/eggState';

const { info, error, load, settings } = usePublicInfo();
const { current, toggle } = useAppearance(settings);
const { nodes, load: loadNodes } = useNodes();
const live = useLiveData(() => nodes.value.map((n) => n.uuid));

const meme = computed(() => settings.value.meme_mode);
const christmas = computed(() => settings.value.meme_mode && settings.value.easter_egg && isChickenChristmas(new Date()));
const showRain = ref(false);

onMounted(async () => {
  await Promise.allSettled([load(), loadNodes()]);
  live.start();
});

watch(eggTrigger, (v) => {
  if (!v) return;
  eggTrigger.value = false;
  if (settings.value.easter_egg) showRain.value = true;
});

const headerGroups = computed(() => [...new Set(nodes.value.map((n) => n.group).filter(Boolean))]);
</script>

<template>
  <div class="min-h-screen bg-bg text-ink">
    <div v-if="christmas" class="bg-accent px-4 py-1 text-center text-sm font-bold text-white">
      🎂 {{ t('christmasBanner', true) }} 🎈
    </div>

    <SiteHeader
      :sitename="info?.sitename ?? 'Komari'"
      :meme="meme"
      :egg-enabled="settings.easter_egg && settings.meme_mode"
      :groups="headerGroups"
      :appearance="current"
      @toggle-appearance="toggle"
    />

    <div class="mx-auto max-w-6xl px-4 pt-4">
      <ErrorBanner v-if="error" :message="t('errorLoad', meme)" :retry-text="t('errorRetry', meme)" @retry="load" />
    </div>

    <router-view />
    <SiteFooter :meme="meme" />
    <BasketballRain v-if="showRain" :meme="meme" :audio-url="settings.easter_egg_audio" @done="showRain = false" />
  </div>
</template>

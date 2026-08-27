<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { t } from '../lib/copy';
import { createClickCounter, matchSecretCode } from '../lib/easterEgg';
import { eggTrigger, shakeTrigger } from '../lib/eggState';
import { useFilter } from '../composables/useFilter';

const props = defineProps<{
  sitename: string;
  meme: boolean;
  eggEnabled: boolean;
  groups: string[];
  appearance: 'dark' | 'light' | 'system';
}>();
const emit = defineEmits<{ toggleAppearance: [] }>();

const router = useRouter();
const { search, group, view } = useFilter();
const counter = createClickCounter(() => Date.now());

const placeholder = computed(() => t('searchPlaceholder', props.meme));
const viewIcon = computed(() => (view.value === 'card' ? '☰' : '▦'));

function onLogoClick() {
  if (props.eggEnabled && counter.click()) eggTrigger.value = true;
}

watch(search, (v) => {
  if (props.eggEnabled && matchSecretCode(v)) {
    shakeTrigger.value = true;
    search.value = '';
    setTimeout(() => (shakeTrigger.value = false), 1600);
  }
});
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-line bg-bg/80 backdrop-blur">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
      <button
        class="flex items-center gap-2 text-lg font-bold select-none"
        :class="{ 'animate-tsk': shakeTrigger }"
        title="坤"
        @click="onLogoClick(); router.push('/')"
      >
        <span class="text-2xl">🏀</span>
        <span>{{ sitename }}</span>
      </button>
      <span v-if="meme" class="hidden text-xs text-mute sm:inline">{{ t('siteTagline', true) }}</span>

      <input
        v-model="search"
        :placeholder="placeholder"
        class="min-w-0 flex-1 rounded-lg border border-line bg-card px-3 py-1.5 text-sm outline-none focus:border-accent"
      />
      <select v-model="group" class="rounded-lg border border-line bg-card px-2 py-1.5 text-sm">
        <option value="">{{ t('groupAll', meme) }}</option>
        <option v-for="g in groups" :key="g" :value="g">{{ g }}</option>
      </select>
      <button class="rounded-lg border border-line bg-card px-2 py-1.5 text-sm" title="卡片/列表" @click="view = view === 'card' ? 'list' : 'card'">
        {{ viewIcon }}
      </button>
      <button class="rounded-lg border border-line bg-card px-2 py-1.5 text-sm" title="明暗切换" @click="emit('toggleAppearance')">
        {{ appearance === 'light' ? '🌞' : '🌙' }}
      </button>
      <a href="/admin" class="rounded-lg border border-line bg-card px-2 py-1.5 text-sm hover:border-accent">
        {{ t('login', meme) }}
      </a>
    </div>
  </header>
</template>

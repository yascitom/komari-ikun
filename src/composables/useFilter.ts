import { ref, watch } from 'vue';

export type ViewMode = 'card' | 'list';

const search = ref('');
const group = ref(''); // '' = 全部厂牌
const stored = localStorage.getItem('ikun_view');
const view = ref<ViewMode>(stored === 'card' || stored === 'list' ? stored : 'card');

watch(view, (v) => localStorage.setItem('ikun_view', v));

export function useFilter() {
  return { search, group, view };
}

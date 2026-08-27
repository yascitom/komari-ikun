import { computed, ref } from 'vue';
import { getNodes } from '../lib/api';
import type { NodeInfo } from '../types/komari';

const nodes = ref<NodeInfo[]>([]);
const error = ref<string | null>(null);
const loaded = ref(false);

export function useNodes() {
  async function load() {
    error.value = null;
    try {
      nodes.value = (await getNodes()).filter((n) => !n.hidden).slice().sort((a, b) => b.weight - a.weight);
      loaded.value = true;
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
    }
  }
  const groups = computed(() => [...new Set(nodes.value.map((n) => n.group).filter(Boolean))]);
  const byUuid = (uuid: string) => nodes.value.find((n) => n.uuid === uuid) ?? null;
  return { nodes, error, loaded, load, groups, byUuid };
}

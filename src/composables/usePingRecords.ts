import { ref, watch, type Ref } from 'vue';
import { getPingRecords } from '../lib/api';
import { toPingSeries, type PingSeries } from '../lib/live';

export function usePingRecords(uuid: Readonly<Ref<string>>, hours: Ref<number>) {
  const series = ref<PingSeries[]>([]);
  const error = ref<string | null>(null);
  const loading = ref(false);
  let seq = 0;

  async function load() {
    const my = ++seq;
    loading.value = true;
    error.value = null;
    try {
      const resp = await getPingRecords(uuid.value, hours.value);
      if (my !== seq) return;
      series.value = toPingSeries(resp.records ?? [], resp.tasks ?? []);
    } catch (e) {
      if (my !== seq) return;
      error.value = e instanceof Error ? e.message : String(e);
      series.value = [];
    } finally {
      if (my === seq) loading.value = false;
    }
  }

  watch([uuid, hours], load, { immediate: true });
  return { series, error, loading, reload: load };
}

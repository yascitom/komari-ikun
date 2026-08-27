import { ref, watch, type Ref } from 'vue';
import { getPingRecords } from '../lib/api';
import { toPingSeries, type PingSeries } from '../lib/live';

export function usePingRecords(uuid: Readonly<Ref<string>>, hours: Ref<number>) {
  const series = ref<PingSeries[]>([]);
  const error = ref<string | null>(null);
  const loading = ref(false);

  async function load() {
    loading.value = true;
    error.value = null;
    try {
      const resp = await getPingRecords(uuid.value, hours.value);
      series.value = toPingSeries(resp.records ?? [], resp.tasks ?? []);
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
      series.value = [];
    } finally {
      loading.value = false;
    }
  }

  watch([uuid, hours], load, { immediate: true });
  return { series, error, loading, reload: load };
}

import { ref, watch, type Ref } from 'vue';
import { getLoadRecords } from '../lib/api';
import { toLoadPoints, type LoadPoints } from '../lib/live';

export function useLoadRecords(uuid: Readonly<Ref<string>>, hours: Ref<number>) {
  const points = ref<LoadPoints | null>(null);
  const error = ref<string | null>(null);
  const loading = ref(false);

  async function load() {
    loading.value = true;
    error.value = null;
    try {
      const resp = await getLoadRecords(uuid.value, hours.value);
      points.value = toLoadPoints(resp.records ?? []);
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
      points.value = null;
    } finally {
      loading.value = false;
    }
  }

  watch([uuid, hours], load, { immediate: true });
  return { points, error, loading, reload: load };
}

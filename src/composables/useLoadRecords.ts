import { ref, watch, type Ref } from 'vue';
import { getLoadRecords } from '../lib/api';
import { toLoadPoints, type LoadPoints } from '../lib/live';

export function useLoadRecords(uuid: Readonly<Ref<string>>, hours: Ref<number>) {
  const points = ref<LoadPoints | null>(null);
  const error = ref<string | null>(null);
  const loading = ref(false);
  let seq = 0;

  async function load() {
    const my = ++seq;
    loading.value = true;
    error.value = null;
    try {
      const resp = await getLoadRecords(uuid.value, hours.value);
      if (my !== seq) return;
      points.value = toLoadPoints(resp.records ?? []);
    } catch (e) {
      if (my !== seq) return;
      error.value = e instanceof Error ? e.message : String(e);
      points.value = null;
    } finally {
      if (my === seq) loading.value = false;
    }
  }

  watch([uuid, hours], load, { immediate: true });
  return { points, error, loading, reload: load };
}

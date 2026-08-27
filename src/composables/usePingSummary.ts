import { reactive } from 'vue';
import { getPingRecords } from '../lib/api';

export interface PingSummary {
  loading: boolean;
  boxes: ('ok' | 'loss')[];
  avg: number | null;
}

const states = reactive<Record<string, PingSummary>>({});
const fetchedAt = new Map<string, number>();
const TTL = 60_000;

export function usePingSummary() {
  async function ensure(uuid: string) {
    const at = fetchedAt.get(uuid) ?? 0;
    if (Date.now() - at < TTL) return;
    if (states[uuid]?.loading) return;
    states[uuid] = { loading: true, boxes: [], avg: null };
    try {
      const resp = await getPingRecords(uuid, 1);
      fetchedAt.set(uuid, Date.now());
      const records = resp.records ?? [];
      if (records.length === 0) {
        states[uuid] = { loading: false, boxes: [], avg: null };
        return;
      }
      const taskId = resp.tasks?.[0]?.id ?? records[0].task_id;
      const mine = records.filter((r) => r.task_id === taskId).slice(-20);
      const values = mine.filter((r) => r.value >= 0).map((r) => r.value);
      states[uuid] = {
        loading: false,
        boxes: mine.map((r) => (r.value < 0 ? 'loss' : 'ok')),
        avg: values.length > 0 ? Math.round(values.reduce((s, v) => s + v, 0) / values.length) : null,
      };
    } catch {
      states[uuid] = { loading: false, boxes: [], avg: null };
    }
  }
  return { states, ensure };
}

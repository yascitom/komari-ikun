import type { LiveNodeData, LoadRecord, PingRecord, PingTaskInfo } from '../types/komari';

export type NodeStatus = 'online' | 'offline' | 'loading';

export function deriveNodeStatus(online: string[] | null, uuid: string): NodeStatus {
  if (online === null) return 'loading';
  return online.includes(uuid) ? 'online' : 'offline';
}

export function loadLevel(cpuUsage: number): 'normal' | 'high' {
  return cpuUsage > 90 ? 'high' : 'normal';
}

export function pickLatestRecent(arr: LiveNodeData[]): LiveNodeData | null {
  if (arr.length === 0) return null;
  return arr.reduce((a, b) => (a.updated_at >= b.updated_at ? a : b));
}

export interface LoadPoints {
  times: string[];
  cpu: number[];
  ramPercent: number[];
  diskPercent: number[];
  netIn: number[];
  netOut: number[];
  load: number[];
}

export function toLoadPoints(records: LoadRecord[]): LoadPoints {
  const p: LoadPoints = { times: [], cpu: [], ramPercent: [], diskPercent: [], netIn: [], netOut: [], load: [] };
  for (const r of records) {
    p.times.push(r.time);
    p.cpu.push(r.cpu);
    p.ramPercent.push(r.ram_total > 0 ? (r.ram / r.ram_total) * 100 : 0);
    p.diskPercent.push(r.disk_total > 0 ? (r.disk / r.disk_total) * 100 : 0);
    p.netIn.push(r.net_in);
    p.netOut.push(r.net_out);
    p.load.push(r.load);
  }
  return p;
}

export interface PingSeries {
  name: string;
  points: [string, number | null][];
}

/** 网络满速基准：100MB/s，用于网卡 SkillBar 百分比 */
export const NET_FULL_SCALE = 104857600;

export function toPingSeries(records: PingRecord[], tasks: PingTaskInfo[]): PingSeries[] {
  const nameOf = new Map(tasks.map((t) => [t.id, t.name]));
  const byTask = new Map<number, [string, number | null][]>();
  for (const r of records) {
    const arr = byTask.get(r.task_id) ?? [];
    arr.push([r.time, r.value < 0 ? null : r.value]);
    byTask.set(r.task_id, arr);
  }
  return [...byTask.entries()]
    .sort(([a], [b]) => a - b)
    .map(([id, points]) => ({
      name: nameOf.get(id) ?? `任务 ${id}`,
      // ISO 时间串字典序即时间序：各任务采样时刻不同，图表端按 [time, value] 配对
      points: points.sort(([a], [b]) => (a < b ? -1 : 1)),
    }));
}

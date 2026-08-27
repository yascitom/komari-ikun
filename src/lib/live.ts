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
  gpu: number[];
  ramPercent: number[];
  diskPercent: number[];
  diskBytes: number[];
  netIn: number[];
  netOut: number[];
  load: number[];
}

export function toLoadPoints(records: LoadRecord[]): LoadPoints {
  const p: LoadPoints = { times: [], cpu: [], gpu: [], ramPercent: [], diskPercent: [], diskBytes: [], netIn: [], netOut: [], load: [] };
  for (const r of records) {
    p.times.push(r.time);
    p.cpu.push(r.cpu);
    p.gpu.push(r.gpu ?? 0);
    p.ramPercent.push(r.ram_total > 0 ? (r.ram / r.ram_total) * 100 : 0);
    p.diskPercent.push(r.disk_total > 0 ? (r.disk / r.disk_total) * 100 : 0);
    p.diskBytes.push(r.disk);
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

/** 网络满速基准：1GB/s，用于网卡 SkillBar 百分比 */
export const NET_FULL_SCALE = 1e9;

/** 网速百分比（对数刻度，满速基准 1GB/s），用于进度条展示 */
export function netPercent(bytesPerSec: number): number {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return 0;
  return Math.min(100, (Math.log10(1 + bytesPerSec) / Math.log10(1 + NET_FULL_SCALE)) * 100);
}

export type ExpiryLevel = 'expired' | 'danger' | 'warning' | 'safe' | 'none';

/** 到期预警分级：≤5 天 danger，6–10 天 warning */
export function expiryLevel(days: number | null): ExpiryLevel {
  if (days === null) return 'none';
  if (days < 0) return 'expired';
  if (days <= 5) return 'danger';
  if (days <= 10) return 'warning';
  return 'safe';
}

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

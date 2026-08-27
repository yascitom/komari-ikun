import type { LiveNodeData, NodeInfo } from '../types/komari';

export interface SnapshotRow {
  name: string;
  region: string;
  group: string;
  os: string;
  cpu_name: string;
  cpu_cores: number;
  status: 'online' | 'offline' | 'unknown';
  cpu_percent: number | '';
  mem_percent: number | '';
  disk_percent: number | '';
  net_up_Bps: number | '';
  net_down_Bps: number | '';
  uptime_days: number | '';
  price: number | '免费' | '';
  currency: string;
  billing_cycle_days: number | '';
}

/** CSV 单元格：公式注入防护（= + - @ | 开头加 '），特殊字符加引号转义 */
export function csvCell(s: string): string {
  let v = s;
  if (/^[=+\-@|]/.test(v)) v = `'${v}`;
  if (/[",\n]/.test(v) || v.startsWith("'")) v = `"${v.replace(/"/g, '""')}"`;
  return v;
}

const pct = (used: number, total: number) => (total > 0 ? Math.round((used / total) * 1000) / 10 : '');

export function buildSnapshot(
  nodes: NodeInfo[],
  liveMap: Record<string, LiveNodeData>,
  online: string[] | null,
): SnapshotRow[] {
  return nodes.map((n) => {
    const l = liveMap[n.uuid];
    return {
      name: n.name,
      region: n.region,
      group: n.group,
      os: n.os,
      cpu_name: n.cpu_name,
      cpu_cores: n.cpu_cores,
      status: online === null ? 'unknown' : online.includes(n.uuid) ? 'online' : 'offline',
      cpu_percent: l ? Math.round(l.cpu.usage * 10) / 10 : '',
      mem_percent: l ? pct(l.ram.used, l.ram.total) : '',
      disk_percent: l ? pct(l.disk.used, l.disk.total) : '',
      net_up_Bps: l ? l.network.up : '',
      net_down_Bps: l ? l.network.down : '',
      uptime_days: l ? Math.round(l.uptime / 8640) / 10 : '',
      price: n.price === -1 ? '免费' : n.price > 0 ? n.price : '',
      currency: n.currency,
      billing_cycle_days: n.billing_cycle > 0 ? n.billing_cycle : '',
    };
  });
}

export function toCSV(rows: SnapshotRow[]): string {
  if (rows.length === 0) return '';
  const keys = Object.keys(rows[0]) as (keyof SnapshotRow)[];
  const lines = [keys.join(',')];
  for (const r of rows) lines.push(keys.map((k) => csvCell(String(r[k]))).join(','));
  return lines.join('\n');
}

export function toJSON(rows: SnapshotRow[]): string {
  return JSON.stringify(rows, null, 2);
}

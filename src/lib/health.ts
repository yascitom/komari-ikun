import { daysToExpiry } from './format';
import type { LiveNodeData, NodeInfo } from '../types/komari';

export type HealthReason = 'offline' | 'cpu' | 'mem' | 'disk' | 'expiry';

export interface HealthIssue {
  uuid: string;
  name: string;
  reasons: HealthReason[];
}

const HIGH = 90;

/** 聚合节点异常：离线 / CPU>90 / 内存>90 / 磁盘>90 / ≤10 天到期，按异常数降序 */
export function computeHealth(
  nodes: NodeInfo[],
  liveMap: Record<string, LiveNodeData>,
  online: string[] | null,
  now: Date,
): HealthIssue[] {
  const issues: HealthIssue[] = [];
  for (const n of nodes) {
    const reasons: HealthReason[] = [];
    const isOnline = online === null ? true : online.includes(n.uuid);
    if (!isOnline) reasons.push('offline');
    const l = liveMap[n.uuid];
    if (l) {
      if (l.cpu.usage > HIGH) reasons.push('cpu');
      if (l.ram.total > 0 && (l.ram.used / l.ram.total) * 100 > HIGH) reasons.push('mem');
      if (l.disk.total > 0 && (l.disk.used / l.disk.total) * 100 > HIGH) reasons.push('disk');
    }
    const days = daysToExpiry(n.expired_at, now);
    if (days !== null && days <= 10) reasons.push('expiry');
    if (reasons.length > 0) issues.push({ uuid: n.uuid, name: n.name, reasons });
  }
  return issues.sort((a, b) => b.reasons.length - a.reasons.length || a.name.localeCompare(b.name));
}

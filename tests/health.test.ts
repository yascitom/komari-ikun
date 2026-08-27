import { describe, it, expect } from 'vitest';
import { computeHealth } from '../src/lib/health';
import type { LiveNodeData, NodeInfo } from '../src/types/komari';

const node = (uuid: string, expired_at: string | null = null) =>
  ({ uuid, name: uuid, expired_at }) as NodeInfo;
const live = (cpu: number, memPct: number, diskPct: number): LiveNodeData => ({
  cpu: { usage: cpu },
  ram: { total: 100, used: memPct },
  swap: { total: 0, used: 0 },
  load: { load1: 0, load5: 0, load15: 0 },
  disk: { total: 100, used: diskPct },
  network: { up: 0, down: 0, totalUp: 0, totalDown: 0 },
  connections: { tcp: 0, udp: 0 },
  uptime: 0, process: 0, message: '', updated_at: '',
});

describe('computeHealth', () => {
  const now = new Date('2026-08-27T00:00:00Z');
  it('聚合异常并按数量降序', () => {
    const nodes = [node('ok'), node('hot'), node('gone'), node('expiring', '2026-09-01T00:00:00Z')];
    const liveMap = {
      ok: live(1, 1, 1),
      hot: live(95, 95, 50),
      expiring: live(1, 1, 1),
    };
    const issues = computeHealth(nodes, liveMap, ['ok', 'hot', 'expiring'], now);
    expect(issues.map((i) => i.uuid)).toEqual(['hot', 'expiring', 'gone']);
    expect(issues[0].reasons).toEqual(['cpu', 'mem']);
    expect(issues[1].reasons).toEqual(['expiry']);
    expect(issues[2].reasons).toEqual(['offline']);
  });
  it('全健康返回空数组', () => {
    expect(computeHealth([node('ok')], { ok: live(1, 1, 1) }, ['ok'], now)).toEqual([]);
  });
  it('online 为 null（未就绪）时不判离线', () => {
    expect(computeHealth([node('a')], {}, null, now)).toEqual([]);
  });
});

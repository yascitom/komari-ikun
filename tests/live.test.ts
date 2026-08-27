import { describe, it, expect } from 'vitest';
import {
  deriveNodeStatus,
  loadLevel,
  pickLatestRecent,
  toLoadPoints,
  toPingSeries,
  netPercent,
  expiryLevel,
  NET_FULL_SCALE,
} from '../src/lib/live';
import type { LiveNodeData, LoadRecord, PingRecord } from '../src/types/komari';

const live = (updated: string): LiveNodeData => ({
  cpu: { usage: 1 },
  ram: { total: 1, used: 1 },
  swap: { total: 0, used: 0 },
  load: { load1: 0, load5: 0, load15: 0 },
  disk: { total: 1, used: 1 },
  network: { up: 0, down: 0, totalUp: 0, totalDown: 0 },
  connections: { tcp: 0, udp: 0 },
  uptime: 0,
  process: 0,
  message: '',
  updated_at: updated,
});

describe('deriveNodeStatus', () => {
  it('online 列表未就绪时为 loading', () => {
    expect(deriveNodeStatus(null, 'u1')).toBe('loading');
  });
  it('按 online 列表判定', () => {
    expect(deriveNodeStatus(['u1'], 'u1')).toBe('online');
    expect(deriveNodeStatus(['u1'], 'u2')).toBe('offline');
  });
});

describe('loadLevel', () => {
  it('CPU > 90 为高负载', () => {
    expect(loadLevel(91)).toBe('high');
    expect(loadLevel(90)).toBe('normal');
  });
});

describe('pickLatestRecent', () => {
  it('取 updated_at 最新的一条', () => {
    const arr = [live('2026-08-27T10:00:00Z'), live('2026-08-27T10:00:30Z')];
    expect(pickLatestRecent(arr)?.updated_at).toBe('2026-08-27T10:00:30Z');
  });
  it('空数组返回 null', () => {
    expect(pickLatestRecent([])).toBeNull();
  });
});

describe('toLoadPoints', () => {
  const rec: LoadRecord = {
    client: 'u1', time: '2026-08-27T10:00:00Z', cpu: 15.5, gpu: 0,
    ram: 512, ram_total: 1024, swap: 0, swap_total: 0, load: 0.5, temp: 40,
    disk: 256, disk_total: 1024, net_in: 100, net_out: 200,
    net_total_up: 1000, net_total_down: 2000, process: 80, connections: 10, connections_udp: 2,
  };
  it('内存/磁盘换算为百分比', () => {
    const p = toLoadPoints([rec]);
    expect(p.times).toEqual(['2026-08-27T10:00:00Z']);
    expect(p.cpu).toEqual([15.5]);
    expect(p.ramPercent[0]).toBeCloseTo(50);
    expect(p.diskPercent[0]).toBeCloseTo(25);
    expect(p.netIn).toEqual([100]);
    expect(p.load).toEqual([0.5]);
  });
  it('总量为 0 时百分比为 0，不除零', () => {
    const p = toLoadPoints([{ ...rec, ram_total: 0, disk_total: 0 }]);
    expect(p.ramPercent).toEqual([0]);
    expect(p.diskPercent).toEqual([0]);
  });
  it('提取 gpu 字段', () => {
    expect(toLoadPoints([{ ...rec, gpu: 12.5 }]).gpu).toEqual([12.5]);
  });
  it('提取 diskBytes 原始字节数', () => {
    const p = toLoadPoints([rec]);
    expect(p.diskBytes).toEqual([256]);
  });
});

describe('netPercent（对数刻度，1GB/s 满格）', () => {
  it('0 与非法值为 0', () => {
    expect(netPercent(0)).toBe(0);
    expect(netPercent(NaN)).toBe(0);
  });
  it('对数增长且不超过 100', () => {
    const low = netPercent(1024); // 1KB/s
    const mid = netPercent(1048576); // 1MB/s
    const high = netPercent(104857600); // 100MB/s
    expect(low).toBeGreaterThan(0);
    expect(mid).toBeGreaterThan(low);
    expect(high).toBeGreaterThan(mid);
    expect(netPercent(NET_FULL_SCALE * 10)).toBe(100);
  });
});

describe('expiryLevel', () => {
  it('分级规则', () => {
    expect(expiryLevel(null)).toBe('none');
    expect(expiryLevel(-1)).toBe('expired');
    expect(expiryLevel(5)).toBe('danger');
    expect(expiryLevel(10)).toBe('warning');
    expect(expiryLevel(11)).toBe('safe');
  });
});

describe('toPingSeries', () => {
  const records: PingRecord[] = [
    { task_id: 1, time: '2026-08-27T10:00:00Z', value: 25, client: 'u1' },
    { task_id: 1, time: '2026-08-27T10:00:30Z', value: -1, client: 'u1' },
    { task_id: 2, time: '2026-08-27T10:00:00Z', value: 120, client: 'u1' },
  ];
  it('按任务分组，-1 转为 null（断点表示丢包）', () => {
    const s = toPingSeries(records, [{ id: 1, name: '百度', type: 'icmp', interval: 30, default_on: true }]);
    expect(s).toHaveLength(2);
    expect(s[0].name).toBe('百度');
    expect(s[0].points[1][1]).toBeNull();
    expect(s[1].name).toBe('任务 2');
  });
  it('组内 points 按时间升序（乱序输入）', () => {
    const s = toPingSeries(
      [
        { task_id: 1, time: '2026-08-27T10:00:30Z', value: 30, client: 'u1' },
        { task_id: 1, time: '2026-08-27T10:00:00Z', value: 25, client: 'u1' },
      ],
      [],
    );
    expect(s[0].points.map(([time]) => time)).toEqual(['2026-08-27T10:00:00Z', '2026-08-27T10:00:30Z']);
  });
});

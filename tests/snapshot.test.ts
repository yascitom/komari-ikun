import { describe, it, expect } from 'vitest';
import { csvCell, buildSnapshot, toCSV } from '../src/lib/snapshot';
import type { LiveNodeData, NodeInfo } from '../src/types/komari';

describe('csvCell 公式注入防护', () => {
  it('危险前缀加单引号', () => {
    for (const s of ['=cmd', '+1', '-2', '@x', '|pipe']) {
      expect(csvCell(s)).toBe(`"'${s}"`);
    }
  });
  it('含逗号/引号/换行加引号转义', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
  });
  it('普通文本原样返回', () => {
    expect(csvCell('HK-node')).toBe('HK-node');
  });
});

describe('buildSnapshot + toCSV', () => {
  it('行内容与表头', () => {
    const nodes = [{ uuid: 'u1', name: 'n1', region: '🇭🇰', group: '香港', os: 'Debian', cpu_name: 'EPYC', cpu_cores: 2, price: -1, currency: '$', billing_cycle: 30, expired_at: null }] as NodeInfo[];
    const liveMap: Record<string, LiveNodeData> = {
      u1: {
        cpu: { usage: 10 }, ram: { total: 100, used: 50 }, swap: { total: 0, used: 0 },
        load: { load1: 0, load5: 0, load15: 0 }, disk: { total: 100, used: 25 },
        network: { up: 0, down: 0, totalUp: 0, totalDown: 0 },
        connections: { tcp: 0, udp: 0 }, uptime: 86400, process: 0, message: '', updated_at: '',
      },
    };
    const rows = buildSnapshot(nodes, liveMap, ['u1']);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('online');
    expect(rows[0].mem_percent).toBe(50);
    const csv = toCSV(rows);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('name');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('n1');
  });
});

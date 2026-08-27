import { describe, it, expect } from 'vitest';
import { computeValue } from '../src/lib/value';
import type { NodeInfo } from '../src/types/komari';

const node = (uuid: string, price: number, cycle: number, cores: number, memGB: number) =>
  ({
    uuid, name: uuid, region: '', price, billing_cycle: cycle,
    cpu_cores: cores, mem_total: memGB * 2 ** 30, currency: '$',
  }) as NodeInfo;

describe('computeValue', () => {
  it('按 每周期价格/(核数+内存GB) 升序，免费与未设置分列', () => {
    const nodes = [
      node('cheap', 10, 30, 4, 8),   // 10/(4+8)=0.83
      node('pricey', 10, 30, 1, 1),  // 10/2=5
      node('free', -1, 30, 1, 1),
      node('unset', 0, 30, 1, 1),
    ];
    const { paid, free } = computeValue(nodes);
    expect(paid.map((r) => r.uuid)).toEqual(['cheap', 'pricey']);
    expect(paid[0].score).toBeCloseTo(0.833, 2);
    expect(free.map((n) => n.uuid)).toEqual(['free']);
  });
});

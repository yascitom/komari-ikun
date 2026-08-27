import { describe, it, expect } from 'vitest';
import { predictDiskFull } from '../src/lib/predict';

const base = Date.parse('2026-08-01T00:00:00Z');
const times = (n: number) =>
  Array.from({ length: n }, (_, i) => new Date(base + i * 3600000).toISOString());

describe('predictDiskFull', () => {
  it('线性增长时估算写满天数', () => {
    // 每小时涨 1 GB，总量 100 GB，当前 50 GB → 还剩 50 小时 ≈ 2.08 天
    const used = Array.from({ length: 48 }, (_, i) => 50 * 2 ** 30 + i * 2 ** 30 - 47 * 2 ** 30);
    const days = predictDiskFull(times(48), used, 100 * 2 ** 30);
    expect(days).not.toBeNull();
    expect(days!).toBeGreaterThan(1.5);
    expect(days!).toBeLessThan(2.6);
  });
  it('用量下降返回 stable（稳如老狗）', () => {
    const used = Array.from({ length: 48 }, (_, i) => (100 - i) * 2 ** 30);
    expect(predictDiskFull(times(48), used, 100 * 2 ** 30)).toBe('stable');
  });
  it('数据点不足 10 个返回 null', () => {
    expect(predictDiskFull(times(5), [1, 2, 3, 4, 5], 100)).toBeNull();
  });
  it('预计超过 10 年返回 null（无意义）', () => {
    // 每小时涨 1 字节
    const used = Array.from({ length: 48 }, (_, i) => 50 + i);
    expect(predictDiskFull(times(48), used, 100 * 2 ** 30)).toBeNull();
  });
});

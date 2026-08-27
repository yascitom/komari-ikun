import { describe, it, expect } from 'vitest';
import {
  formatBytes,
  formatSpeed,
  formatPercent,
  toKun,
  formatUptime,
  daysToExpiry,
} from '../src/lib/format';

describe('formatBytes', () => {
  it('基础换算（1024 进制）', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(479723520)).toBe('457.5 MB');
    expect(formatBytes(10524137472)).toBe('9.8 GB');
  });
});

describe('formatSpeed', () => {
  it('追加 /s', () => {
    expect(formatSpeed(1024)).toBe('1.0 KB/s');
  });
});

describe('formatPercent', () => {
  it('保留 1 位小数', () => {
    expect(formatPercent(42.04)).toBe('42.0%');
  });
});

describe('toKun', () => {
  it('1 坤 = 2.5', () => {
    expect(toKun(2.5)).toBe('1.0 坤');
    expect(toKun(100)).toBe('40.0 坤');
  });
});

describe('formatUptime', () => {
  it('不足 1 天显示小时', () => {
    expect(formatUptime(3600 * 5, true)).toBe('已稳定出道 5 小时');
    expect(formatUptime(3600 * 5, false)).toBe('运行 5 小时');
  });
  it('超过 1 天换算坤年（1 坤 ≈ 913 天）', () => {
    expect(formatUptime(365 * 86400, true)).toBe('已稳定出道 365 天（约 0.4 坤）');
    expect(formatUptime(365 * 86400, false)).toBe('运行 365 天');
  });
  it('坤值不足 0.1 时显示「不足 0.1 坤」', () => {
    expect(formatUptime(6 * 86400, true)).toBe('已稳定出道 6 天（不足 0.1 坤）');
  });
  it('非法输入返回 -', () => {
    expect(formatUptime(NaN, true)).toBe('-');
  });
});

describe('daysToExpiry', () => {
  const now = new Date('2026-08-27T00:00:00Z');
  it('正常计算剩余天数（向上取整）', () => {
    expect(daysToExpiry('2026-09-06T00:00:00Z', now)).toBe(10);
  });
  it('null 返回 null', () => {
    expect(daysToExpiry(null, now)).toBeNull();
  });
  it('已过期返回负数', () => {
    expect(daysToExpiry('2026-08-26T00:00:00Z', now)).toBe(-1);
  });
  it('过期不足 1 天也判定为已过期（无 -0）', () => {
    expect(daysToExpiry('2026-08-26T23:30:00Z', now)).toBe(-1);
  });
});

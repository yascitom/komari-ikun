import { describe, it, expect } from 'vitest';
import {
  dailySeal,
  dayOfYear,
  isChickenChristmas,
  matchSecretCode,
  createClickCounter,
  OFFLINE_SEALS,
} from '../src/lib/easterEgg';

describe('dailySeal', () => {
  it('按年内天数确定性轮换', () => {
    const d = new Date(2026, 0, 1, 12, 0, 0);
    expect(dailySeal(d)).toBe(OFFLINE_SEALS[dayOfYear(d) % OFFLINE_SEALS.length]);
    expect(dailySeal(d)).toBe(dailySeal(new Date(2026, 0, 1, 23, 0, 0)));
  });
  it('首项是「已塌房」', () => {
    expect(OFFLINE_SEALS[0]).toBe('已塌房');
  });
});

describe('isChickenChristmas', () => {
  it('8 月 2 日是鸡诞节', () => {
    expect(isChickenChristmas(new Date('2026-08-02T00:00:00'))).toBe(true);
    expect(isChickenChristmas(new Date('2026-08-03T00:00:00'))).toBe(false);
  });
});

describe('matchSecretCode', () => {
  it('识别暗号（忽略大小写与首尾空格）', () => {
    expect(matchSecretCode('JiNiTaiMei')).toBe('jinitaimei');
    expect(matchSecretCode(' amagi ')).toBe('amagi');
    expect(matchSecretCode('hello')).toBeNull();
  });
});

describe('createClickCounter', () => {
  it('窗口期内连点达到阈值返回 true', () => {
    let now = 1000;
    const c = createClickCounter(() => now, 5, 2000);
    for (let i = 0; i < 4; i++) expect(c.click()).toBe(false);
    now = 2500;
    expect(c.click()).toBe(true);
  });
  it('超出窗口重新计数', () => {
    let now = 0;
    const c = createClickCounter(() => now, 5, 2000);
    for (let i = 0; i < 4; i++) expect(c.click()).toBe(false);
    now = 9999;
    expect(c.click()).toBe(false);
  });
});

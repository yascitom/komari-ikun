import { describe, it, expect } from 'vitest';
import { matchNode } from '../src/lib/search';
import type { NodeInfo } from '../src/types/komari';

const node = {
  name: 'HK-lightlayer', region: '🇭🇰', cpu_name: 'AMD EPYC 7702',
  group: '香港', os: 'Ubuntu 24.04.4 LTS', tags: 'iplc;香港',
} as NodeInfo;

describe('matchNode', () => {
  it('空查询匹配全部', () => {
    expect(matchNode(node, '')).toBe(true);
    expect(matchNode(node, '   ')).toBe(true);
  });
  it('多字段小写包含匹配', () => {
    expect(matchNode(node, 'lightlayer')).toBe(true);
    expect(matchNode(node, '香港')).toBe(true);
    expect(matchNode(node, 'epyc')).toBe(true);
    expect(matchNode(node, 'iplc')).toBe(true);
    expect(matchNode(node, '东京')).toBe(false);
  });
  it('支持 * 通配', () => {
    expect(matchNode(node, 'hk*layer')).toBe(true);
    expect(matchNode(node, 'hk*nope')).toBe(false);
    expect(matchNode(node, '*云*')).toBe(false);
  });
  it('通配符中的正则特殊字符被转义', () => {
    expect(matchNode(node, 'hk.*')).toBe(false); // '.' 不应命中 'lightlayer'
  });
});

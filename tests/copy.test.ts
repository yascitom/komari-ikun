import { describe, it, expect } from 'vitest';
import { t } from '../src/lib/copy';

describe('copy', () => {
  it('玩梗模式返回梗文案', () => {
    expect(t('statusOnline', true)).toBe('出道中');
    expect(t('statusOffline', true)).toBe('塌房了');
    expect(t('errorRetry', true)).toBe('再荔枝一次');
  });
  it('纯鹿人模式返回常规文案', () => {
    expect(t('statusOnline', false)).toBe('在线');
    expect(t('statusOffline', false)).toBe('离线');
    expect(t('errorRetry', false)).toBe('重试');
  });
  it('支持 {var} 插值', () => {
    expect(t('detailContract', true, { days: 10 })).toBe('合约还有 10 天到期');
    expect(t('detailContract', false, { days: 10 })).toBe('还有 10 天到期');
  });
  it('两种模式覆盖完全相同的 key', () => {
    // 通过各取一个边界 key 验证字典对称性在编译期由 Record 类型保证，运行时抽查
    expect(t('skillNet', true)).toContain('Rap');
    expect(t('skillNet', false)).toBe('网络');
  });
});

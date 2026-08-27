import { describe, it, expect } from 'vitest';
import { parseThemeSettings, THEME_DEFAULTS } from '../src/composables/usePublicInfo';

describe('parseThemeSettings', () => {
  it('undefined/空对象返回全部默认值', () => {
    expect(parseThemeSettings(undefined)).toEqual(THEME_DEFAULTS);
    expect(parseThemeSettings({})).toEqual(THEME_DEFAULTS);
  });
  it('布尔与字符串布尔都接受', () => {
    expect(parseThemeSettings({ meme_mode: false }).meme_mode).toBe(false);
    expect(parseThemeSettings({ meme_mode: 'false' }).meme_mode).toBe(false);
    expect(parseThemeSettings({ meme_mode: 'true' }).meme_mode).toBe(true);
  });
  it('非法 select 值回退默认', () => {
    expect(parseThemeSettings({ default_appearance: 'neon' }).default_appearance).toBe('dark');
    expect(parseThemeSettings({ card_density: 'huge' }).card_density).toBe('comfortable');
  });
  it('字符串字段透传', () => {
    expect(parseThemeSettings({ banner_text: '鸡棚营业中' }).banner_text).toBe('鸡棚营业中');
  });
});

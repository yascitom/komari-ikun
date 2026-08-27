import { computed, ref } from 'vue';
import { getPublicInfo } from '../lib/api';
import type { PublicInfo, ThemeSettings } from '../types/komari';

export const THEME_DEFAULTS: ThemeSettings = {
  meme_mode: true,
  easter_egg: true,
  default_appearance: 'dark',
  card_density: 'comfortable',
  banner_text: '',
  easter_egg_audio: '',
};

function toBool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v;
  if (v === 'true') return true;
  if (v === 'false') return false;
  return fallback;
}

function toSelect<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

export function parseThemeSettings(raw: Record<string, unknown> | undefined): ThemeSettings {
  const r = raw ?? {};
  return {
    meme_mode: toBool(r.meme_mode, THEME_DEFAULTS.meme_mode),
    easter_egg: toBool(r.easter_egg, THEME_DEFAULTS.easter_egg),
    default_appearance: toSelect(r.default_appearance, ['dark', 'light', 'system'] as const, 'dark'),
    card_density: toSelect(r.card_density, ['compact', 'comfortable', 'large'] as const, 'comfortable'),
    banner_text: typeof r.banner_text === 'string' ? r.banner_text : '',
    easter_egg_audio: typeof r.easter_egg_audio === 'string' ? r.easter_egg_audio : '',
  };
}

// 模块级单例：App 启动时 load 一次
const info = ref<PublicInfo | null>(null);
const error = ref<string | null>(null);

export function usePublicInfo() {
  async function load() {
    error.value = null;
    try {
      info.value = await getPublicInfo();
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
    }
  }
  const settings = computed(() => parseThemeSettings(info.value?.theme_settings));
  return { info, error, load, settings };
}

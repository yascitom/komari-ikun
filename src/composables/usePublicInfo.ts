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
  ping_summary: true,
  show_expiry_on_card: true,
  ov_offline: false,
  ov_highload: false,
  ov_expiring: true,
  ov_cost: true,
  bg_url_dark: '',
  bg_url_light: '',
  bg_blur: 0,
  reduce_motion: false,
  enable_tools: true,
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
    ping_summary: toBool(r.ping_summary, THEME_DEFAULTS.ping_summary),
    show_expiry_on_card: toBool(r.show_expiry_on_card, THEME_DEFAULTS.show_expiry_on_card),
    ov_offline: toBool(r.ov_offline, THEME_DEFAULTS.ov_offline),
    ov_highload: toBool(r.ov_highload, THEME_DEFAULTS.ov_highload),
    ov_expiring: toBool(r.ov_expiring, THEME_DEFAULTS.ov_expiring),
    ov_cost: toBool(r.ov_cost, THEME_DEFAULTS.ov_cost),
    bg_url_dark: typeof r.bg_url_dark === 'string' ? r.bg_url_dark : '',
    bg_url_light: typeof r.bg_url_light === 'string' ? r.bg_url_light : '',
    bg_blur: Number.isFinite(Number(r.bg_blur)) && String(r.bg_blur) !== '' ? Math.max(0, Number(r.bg_blur)) : 0,
    reduce_motion: toBool(r.reduce_motion, THEME_DEFAULTS.reduce_motion),
    enable_tools: toBool(r.enable_tools, THEME_DEFAULTS.enable_tools),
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

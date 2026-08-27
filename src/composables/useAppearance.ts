import { ref, watch, type Ref } from 'vue';
import type { ThemeSettings } from '../types/komari';

export type Appearance = 'dark' | 'light' | 'system';

const current = ref<Appearance>('dark');

function resolve(a: Appearance): 'dark' | 'light' {
  if (a !== 'system') return a;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function apply(a: Appearance) {
  document.documentElement.dataset.appearance = resolve(a);
}

function toValidAppearance(v: string | null): Appearance | null {
  return v === 'dark' || v === 'light' || v === 'system' ? v : null;
}

/** App 启动时调用一次：localStorage 优先，其次主题配置的默认外观 */
export function useAppearance(settings: Ref<ThemeSettings>) {
  const stored = localStorage.getItem('appearance');
  // 清除非法脏值，避免「跟随后台默认」守卫被永久挡掉
  if (stored !== null && toValidAppearance(stored) === null) localStorage.removeItem('appearance');
  current.value = toValidAppearance(stored) ?? settings.value.default_appearance;

  // 只应用，不落盘；持久化只发生在手动切换
  watch(current, (a) => apply(a));
  // 管理员后台改默认外观时，若用户未手动选择过则跟随
  watch(settings, (s) => {
    if (!localStorage.getItem('appearance')) current.value = s.default_appearance;
  });
  apply(current.value);

  function toggle() {
    const r = resolve(current.value);
    current.value = r === 'dark' ? 'light' : 'dark';
    localStorage.setItem('appearance', current.value);
  }
  return { current, toggle };
}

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

/** App 启动时调用一次：localStorage 优先，其次主题配置的默认外观 */
export function useAppearance(settings: Ref<ThemeSettings>) {
  const stored = localStorage.getItem('appearance') as Appearance | null;
  current.value = stored ?? settings.value.default_appearance;

  watch(current, (a) => {
    localStorage.setItem('appearance', a);
    apply(a);
  });
  // 管理员后台改默认外观时，若用户未手动选择过则跟随
  watch(settings, (s) => {
    if (!localStorage.getItem('appearance')) current.value = s.default_appearance;
  });
  apply(current.value);

  function toggle() {
    const r = resolve(current.value);
    current.value = r === 'dark' ? 'light' : 'dark';
  }
  return { current, toggle };
}

import { ref, watch } from 'vue';

function load(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem('ikun_favorites') ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

const favorites = ref<string[]>(load());
const onlyFavorites = ref(false);

watch(
  favorites,
  (v) => {
    try {
      localStorage.setItem('ikun_favorites', JSON.stringify(v));
    } catch {
      // 隐私模式等写入受限场景直接忽略
    }
  },
  { deep: true },
);

export function useFavorites() {
  const has = (uuid: string) => favorites.value.includes(uuid);
  const toggle = (uuid: string) => {
    favorites.value = has(uuid) ? favorites.value.filter((u) => u !== uuid) : [...favorites.value, uuid];
  };
  return { favorites, onlyFavorites, has, toggle };
}

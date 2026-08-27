import { ref } from 'vue';

interface Me {
  logged_in: boolean;
  username?: string;
}

const me = ref<Me | null>(null);

export function useMe() {
  async function load() {
    try {
      const resp = await fetch('/api/me');
      me.value = resp.ok ? ((await resp.json()) as Me) : { logged_in: false };
    } catch {
      me.value = { logged_in: false };
    }
  }
  return { me, load };
}

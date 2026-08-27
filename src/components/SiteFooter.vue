<script setup lang="ts">
import { t } from '../lib/copy';
defineProps<{ meme: boolean }>();
</script>

<template>
  <footer class="mt-10 border-t border-line py-6 text-center text-xs text-mute">
    Powered by Komari Monitor.
    <span v-if="meme"> · {{ t('footerMade', true) }}</span>
  </footer>
</template>

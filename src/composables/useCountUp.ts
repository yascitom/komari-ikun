import { ref, watch, type Ref } from 'vue';

/** 数字滚动：target 变化时 300ms 内从当前值过渡到目标值（reduce_motion 时不做动画直接跳变） */
export function useCountUp(target: Ref<number>, duration = 300) {
  const display = ref(target.value);
  let raf = 0;
  watch(target, (to) => {
    cancelAnimationFrame(raf);
    const from = display.value;
    if (from === to || document.documentElement.classList.contains('reduce-motion')) {
      display.value = to;
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      display.value = Math.round(from + (to - from) * p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
  return display;
}

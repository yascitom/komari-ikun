/** 离线印章文案，按日轮换；首项固定「已塌房」 */
export const OFFLINE_SEALS = ['已塌房', '纯鹿人路过', '梅狸猫围观', '珍德士尼鸭'] as const;

export function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 1).getTime();
  return Math.floor((d.getTime() - start) / 86400000) + 1;
}

export function dailySeal(d: Date): string {
  return OFFLINE_SEALS[dayOfYear(d) % OFFLINE_SEALS.length];
}

/** 8 月 2 日 = 鸡诞节 */
export function isChickenChristmas(d: Date): boolean {
  return d.getMonth() === 7 && d.getDate() === 2;
}

export type SecretCode = 'jinitaimei' | 'amagi';

export function matchSecretCode(input: string): SecretCode | null {
  const s = input.trim().toLowerCase();
  if (s === 'jinitaimei' || s === 'amagi') return s;
  return null;
}

/** 连点计数：windowMs 内累计 threshold 次点击后返回 true 并清零 */
export function createClickCounter(now: () => number, threshold = 5, windowMs = 2000) {
  let count = 0;
  let first = 0;
  return {
    click(): boolean {
      const t = now();
      if (count === 0 || t - first > windowMs) {
        count = 1;
        first = t;
      } else {
        count += 1;
      }
      if (count >= threshold) {
        count = 0;
        return true;
      }
      return false;
    },
  };
}

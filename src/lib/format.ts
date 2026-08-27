const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const i = Math.min(Math.floor(Math.log2(bytes) / 10), UNITS.length - 1);
  const v = bytes / 2 ** (10 * i);
  return `${i === 0 ? Math.round(v) : v.toFixed(1)} ${UNITS[i]}`;
}

export function formatSpeed(bytesPerSec: number): string {
  return `${formatBytes(bytesPerSec)}/s`;
}

export function formatPercent(v: number): string {
  return `${v.toFixed(1)}%`;
}

/** 1 坤 = 2.5，用于 tooltip 坤值换算 */
export function toKun(value: number): string {
  return `${(value / 2.5).toFixed(1)} 坤`;
}

/** 1 坤 ≈ 2.5 年 ≈ 913 天 */
export const KUN_DAYS = 913;

export function formatUptime(seconds: number, meme: boolean): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '-';
  const days = Math.floor(seconds / 86400);
  if (days < 1) {
    const hours = Math.max(1, Math.floor(seconds / 3600));
    return meme ? `已稳定出道 ${hours} 小时` : `运行 ${hours} 小时`;
  }
  if (!meme) return `运行 ${days} 天`;
  const kun = days / KUN_DAYS;
  const kunText = kun < 0.1 ? '不足 0.1 坤' : `约 ${kun.toFixed(1)} 坤`;
  return `已稳定出道 ${days} 天（${kunText}）`;
}

/** 剩余天数（向上取整）；null 表示未设置；已过期返回负数（至少 -1，不产生 -0） */
export function daysToExpiry(expiredAt: string | null, now: Date): number | null {
  if (!expiredAt) return null;
  const end = new Date(expiredAt).getTime();
  if (Number.isNaN(end)) return null;
  const ms = end - now.getTime();
  const days = Math.ceil(ms / 86400000);
  return ms < 0 ? Math.min(days, -1) : days;
}

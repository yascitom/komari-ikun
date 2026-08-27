/** 磁盘耗尽预测：对用量做最小二乘线性回归，返回预计写满天数（自最后数据点起）。
 *  三态：斜率 > 0 返回天数；斜率 ≤ 0 返回 'stable'（稳如老狗）；
 *  数据点 < 10、拟合度 R² < 0.3、或预计超过 10 年时返回 null（不展示）。 */
export function predictDiskFull(times: string[], used: number[], total: number): number | 'stable' | null {
  const n = Math.min(times.length, used.length);
  if (n < 10 || total <= 0) return null;

  const t0 = Date.parse(times[0]);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = Date.parse(times[i]);
    if (Number.isNaN(t) || !Number.isFinite(used[i])) continue;
    xs.push((t - t0) / 86400000); // 天
    ys.push(used[i]);
  }
  if (xs.length < 10) return null;

  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx; // 字节/天
  if (slope <= 0) return 'stable'; // 用量不涨：稳如老狗
  // slope > 0 ⇒ sxy ≠ 0 ⇒ syy > 0（Cauchy-Schwarz），此处不会除零
  const r2 = (sxy * sxy) / (sxx * syy);
  if (r2 < 0.3) return null;

  const last = ys[ys.length - 1];
  const remaining = total - last;
  if (remaining <= 0) return 0;
  const days = remaining / slope;
  if (!Number.isFinite(days) || days > 3650) return null;
  return Math.round(days * 10) / 10;
}

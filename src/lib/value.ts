import type { NodeInfo } from '../types/komari';

export interface ValueRow {
  uuid: string;
  name: string;
  region: string;
  price: number;
  currency: string;
  cycle: number;
  score: number; // 每周期价格 / (核数 + 内存GB)，越低越值
}

/** 性价比：仅统计 price>0 且 billing_cycle>0；price=-1 为免费单列；0 为未设置不计 */
export function computeValue(nodes: NodeInfo[]): { paid: ValueRow[]; free: NodeInfo[] } {
  const paid: ValueRow[] = [];
  const free: NodeInfo[] = [];
  for (const n of nodes) {
    if (n.price === -1) {
      free.push(n);
    } else if (n.price > 0 && n.billing_cycle > 0) {
      const power = n.cpu_cores + n.mem_total / 2 ** 30;
      if (power <= 0) continue; // 分母为零不参与排名，避免 score = Infinity
      paid.push({
        uuid: n.uuid,
        name: n.name,
        region: n.region,
        price: n.price,
        currency: n.currency,
        cycle: n.billing_cycle,
        score: n.price / power,
      });
    }
  }
  return { paid: paid.sort((a, b) => a.score - b.score), free };
}

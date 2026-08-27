# iKun 主题 v2 实现计划（第一期 + 第二期 + UI 优化）

> **面向 AI 代理的工作者：** 必需子技能：使用 superpowers:subagent-driven-development 逐任务实现此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。

**目标：** 在 v1 主题（F:\ikun520，分支 main 已发布）上增加首页 Ping 摘要、收藏、对比、到期预警、总览扩展格、详情页 GPU/磁盘预测、搜索增强、自定义背景、动画减弱、运维工具箱（健康/性价比/导出/厂牌矩阵），以及一轮 UI/动画优化与 v1 已知毛病修复。

**架构：** 延续 v1 分层——新逻辑全部进 `src/lib/` 纯函数（TDD），composables 做薄壳，组件薄壳渲染。新增配置项进 `komari-theme.json` managed 配置与 `parseThemeSettings`。

**技术栈：** 同 v1（Vue 3 + TS + Vite 6 + Tailwind v4 + ECharts 5 + Vitest 3）。

**规格文档：** `docs/superpowers/specs/2026-08-27-ikun-theme-v2-design.md`

**通用约定：**

- 新分支 `feat/v2` 开发；只本地 commit，绝不 push（push 由用户显式决定）
- 运行测试 `npx vitest run <文件>`；全量 `npm test`；类型检查 `npm run check`
- 每个任务的 commit 通过后再进入下一任务

**既有接口速查（v1 已存在，不要重复定义）：**

- `src/lib/format.ts`：`formatBytes/formatSpeed/formatPercent/toKun/KUN_DAYS/formatUptime/daysToExpiry`
- `src/lib/live.ts`：`NodeStatus/deriveNodeStatus/loadLevel/pickLatestRecent/LoadPoints/toLoadPoints/PingSeries/toPingSeries/NET_FULL_SCALE`
- `src/lib/copy.ts`：`CopyKey/t(key, meme, vars?)`；`src/lib/easterEgg.ts`；`src/lib/eggState.ts`
- `src/lib/api.ts`：`fetchJson/getPublicInfo/getNodes/getRecent/getLoadRecords/getPingRecords`
- `src/types/komari.ts`：全部 API 类型（`LoadRecord` 本计划会补 `gpu` 字段）
- composables：`usePublicInfo（info/error/load/settings + parseThemeSettings + THEME_DEFAULTS）`、`useAppearance（current/toggle）`、`useNodes（nodes/error/loaded/load/groups/byUuid）`、`useLiveData（online/data/connected/start）`、`useFilter（search/group/view）`
- 组件：`SiteHeader/SiteFooter/ErrorBanner/StatusBadge/SkillBar/OverviewBar/NodeCard/NodeTable/LineChart(pairs 模式)/BasketballRain`

---

## 任务 1：lib 修复与扩充（坤值显示 / 对数网速 / 到期等级 / GPU 字段）

**文件：**
- 修改：`src/lib/format.ts`、`src/lib/live.ts`、`src/types/komari.ts`
- 测试：`tests/format.test.ts`、`tests/live.test.ts`

- [ ] **步骤 1：编写失败的测试**

`tests/format.test.ts` 追加：

```ts
  it('坤值不足 0.1 时显示「不足 0.1 坤」', () => {
    expect(formatUptime(6 * 86400, true)).toBe('已稳定出道 6 天（不足 0.1 坤）');
  });
```

`tests/live.test.ts` 追加：

```ts
import { netPercent, expiryLevel, NET_FULL_SCALE } from '../src/lib/live';

describe('netPercent（对数刻度，1GB/s 满格）', () => {
  it('0 与非法值为 0', () => {
    expect(netPercent(0)).toBe(0);
    expect(netPercent(NaN)).toBe(0);
  });
  it('对数增长且不超过 100', () => {
    const low = netPercent(1024); // 1KB/s
    const mid = netPercent(1048576); // 1MB/s
    const high = netPercent(104857600); // 100MB/s
    expect(low).toBeGreaterThan(0);
    expect(mid).toBeGreaterThan(low);
    expect(high).toBeGreaterThan(mid);
    expect(netPercent(NET_FULL_SCALE * 10)).toBe(100);
  });
});

describe('expiryLevel', () => {
  it('分级规则', () => {
    expect(expiryLevel(null)).toBe('none');
    expect(expiryLevel(-1)).toBe('expired');
    expect(expiryLevel(5)).toBe('danger');
    expect(expiryLevel(10)).toBe('warning');
    expect(expiryLevel(11)).toBe('safe');
  });
});

describe('toLoadPoints GPU', () => {
  it('提取 gpu 字段', () => {
    const rec = { /* 复制既有 rec 夹具并加 gpu: 12.5 */ };
    // 直接断言：toLoadPoints([{...rec, gpu: 12.5}]).gpu => [12.5]
  });
});
```

（实现者注意：第三条测试用既有 `rec` 夹具加 `gpu` 字段展开即可；`rec` 夹具需含 `gpu: 0` 基础值——`LoadRecord` 类型本任务会补上 `gpu: number` 字段。）

- [ ] **步骤 2：运行测试验证失败**

运行：`npx vitest run tests/format.test.ts tests/live.test.ts`
预期：FAIL（`netPercent`/`expiryLevel` 未定义、坤值文案不符、gpu 未提取）

- [ ] **步骤 3：编写实现代码**

`src/types/komari.ts` 的 `LoadRecord` 接口在 `cpu: number;` 后加一行：

```ts
  gpu: number;
```

`src/lib/format.ts` 修改 `formatUptime` 的 meme 分支：

```ts
  if (!meme) return `运行 ${days} 天`;
  const kun = days / KUN_DAYS;
  const kunText = kun < 0.1 ? '不足 0.1 坤' : `约 ${kun.toFixed(1)} 坤`;
  return `已稳定出道 ${days} 天（${kunText}）`;
```

`src/lib/live.ts`：把既有 `NET_FULL_SCALE = 104857600` 改为 `1e9` 并追加：

```ts
/** 网速百分比（对数刻度，满速基准 1GB/s），用于进度条展示 */
export function netPercent(bytesPerSec: number): number {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return 0;
  return Math.min(100, (Math.log10(1 + bytesPerSec) / Math.log10(1 + NET_FULL_SCALE)) * 100);
}

export type ExpiryLevel = 'expired' | 'danger' | 'warning' | 'safe' | 'none';

/** 到期预警分级：≤5 天 danger，6–10 天 warning */
export function expiryLevel(days: number | null): ExpiryLevel {
  if (days === null) return 'none';
  if (days < 0) return 'expired';
  if (days <= 5) return 'danger';
  if (days <= 10) return 'warning';
  return 'safe';
}
```

`toLoadPoints`：`LoadPoints` 接口加 `gpu: number[]`，函数体内 `p.gpu.push(r.gpu)`（初始化数组同步加 `gpu: []`）。

- [ ] **步骤 4：接入 netPercent 的两个使用点（消除旧 NET_FULL_SCALE 直除）**

`src/components/NodeCard.vue` 的 `netPct` 改为：

```ts
const netPct = computed(() => (props.live ? netPercent(props.live.network.up + props.live.network.down) : 0));
```

（import 处把 `NET_FULL_SCALE` 换成 `netPercent`。）

`src/pages/InstancePage.vue` 的实时网络 SkillBar `:percent` 同理改为 `netPercent(live.network.up + live.network.down)`。

- [ ] **步骤 5：运行测试验证通过 + 回归**

运行：`npx vitest run tests/format.test.ts tests/live.test.ts && npm test && npm run check`
预期：全绿

- [ ] **步骤 6：Commit**

```bash
git add src/lib/format.ts src/lib/live.ts src/types/komari.ts src/components/NodeCard.vue src/pages/InstancePage.vue tests/format.test.ts tests/live.test.ts
git commit -m "feat: 坤值文案修正、网速对数刻度、到期分级与 GPU 历史字段"
```

---

## 任务 2：磁盘预测与搜索增强（纯函数）

**文件：**
- 创建：`src/lib/predict.ts`、`src/lib/search.ts`
- 测试：`tests/predict.test.ts`、`tests/search.test.ts`

- [ ] **步骤 1：编写失败的测试**

`tests/predict.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { predictDiskFull } from '../src/lib/predict';

const base = Date.parse('2026-08-01T00:00:00Z');
const times = (n: number) =>
  Array.from({ length: n }, (_, i) => new Date(base + i * 3600000).toISOString());

describe('predictDiskFull', () => {
  it('线性增长时估算写满天数', () => {
    // 每小时涨 1 GB，总量 100 GB，当前 50 GB → 还剩 50 小时 ≈ 2.08 天
    const used = Array.from({ length: 48 }, (_, i) => 50 * 2 ** 30 + i * 2 ** 30 - 47 * 2 ** 30);
    const days = predictDiskFull(times(48), used, 100 * 2 ** 30);
    expect(days).not.toBeNull();
    expect(days!).toBeGreaterThan(1.5);
    expect(days!).toBeLessThan(2.6);
  });
  it('用量下降返回 null', () => {
    const used = Array.from({ length: 48 }, (_, i) => (100 - i) * 2 ** 30);
    expect(predictDiskFull(times(48), used, 100 * 2 ** 30)).toBeNull();
  });
  it('数据点不足 10 个返回 null', () => {
    expect(predictDiskFull(times(5), [1, 2, 3, 4, 5], 100)).toBeNull();
  });
  it('预计超过 10 年返回 null（无意义）', () => {
    // 每小时涨 1 字节
    const used = Array.from({ length: 48 }, (_, i) => 50 + i);
    expect(predictDiskFull(times(48), used, 100 * 2 ** 30)).toBeNull();
  });
});
```

`tests/search.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { matchNode } from '../src/lib/search';
import type { NodeInfo } from '../src/types/komari';

const node = {
  name: 'HK-lightlayer', region: '🇭🇰', cpu_name: 'AMD EPYC 7702',
  group: '香港', os: 'Ubuntu 24.04.4 LTS', tags: 'iplc;香港',
} as NodeInfo;

describe('matchNode', () => {
  it('空查询匹配全部', () => {
    expect(matchNode(node, '')).toBe(true);
    expect(matchNode(node, '   ')).toBe(true);
  });
  it('多字段小写包含匹配', () => {
    expect(matchNode(node, 'lightlayer')).toBe(true);
    expect(matchNode(node, '香港')).toBe(true);
    expect(matchNode(node, 'epyc')).toBe(true);
    expect(matchNode(node, 'iplc')).toBe(true);
    expect(matchNode(node, '东京')).toBe(false);
  });
  it('支持 * 通配', () => {
    expect(matchNode(node, 'hk*layer')).toBe(true);
    expect(matchNode(node, 'hk*nope')).toBe(false);
    expect(matchNode(node, '*云*')).toBe(false);
  });
  it('通配符中的正则特殊字符被转义', () => {
    expect(matchNode(node, 'hk.*')).toBe(false); // '.' 不应命中 'lightlayer'
  });
});
```

- [ ] **步骤 2：运行测试验证失败**

运行：`npx vitest run tests/predict.test.ts tests/search.test.ts`
预期：FAIL，找不到模块

- [ ] **步骤 3：编写实现代码**

`src/lib/predict.ts`：

```ts
/** 磁盘耗尽预测：对用量做最小二乘线性回归，返回预计写满天数（自最后数据点起）。
 *  斜率 ≤ 0、数据点 < 10、拟合度 R² < 0.3、或预计超过 10 年时返回 null。 */
export function predictDiskFull(times: string[], used: number[], total: number): number | null {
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
  if (sxx === 0 || syy === 0) return null;
  const slope = sxy / sxx; // 字节/天
  if (slope <= 0) return null;
  const r2 = (sxy * sxy) / (sxx * syy);
  if (r2 < 0.3) return null;

  const last = ys[ys.length - 1];
  const remaining = total - last;
  if (remaining <= 0) return 0;
  const days = remaining / slope;
  if (!Number.isFinite(days) || days > 3650) return null;
  return Math.round(days * 10) / 10;
}
```

`src/lib/search.ts`：

```ts
import type { NodeInfo } from '../types/komari';

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 节点搜索：多字段小写包含；含 * 时按通配符匹配（不锚定） */
export function matchNode(node: NodeInfo, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const fields = [node.name, node.region, node.cpu_name, node.group, node.os, node.tags];
  if (q.includes('*')) {
    const re = new RegExp(q.split('*').map(escapeRegExp).join('.*'));
    return fields.some((f) => re.test(f.toLowerCase()));
  }
  return fields.some((f) => f.toLowerCase().includes(q));
}
```

- [ ] **步骤 4：运行测试验证通过**

运行：`npx vitest run tests/predict.test.ts tests/search.test.ts`
预期：全 PASS

- [ ] **步骤 5：Commit**

```bash
git add src/lib/predict.ts src/lib/search.ts tests/predict.test.ts tests/search.test.ts
git commit -m "feat: 磁盘耗尽预测与通配符搜索"
```

---

## 任务 3：运维纯函数（健康摘要 / 性价比 / 快照导出）

**文件：**
- 创建：`src/lib/health.ts`、`src/lib/value.ts`、`src/lib/snapshot.ts`
- 测试：`tests/health.test.ts`、`tests/value.test.ts`、`tests/snapshot.test.ts`

- [ ] **步骤 1：编写失败的测试**

`tests/health.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { computeHealth } from '../src/lib/health';
import type { LiveNodeData, NodeInfo } from '../src/types/komari';

const node = (uuid: string, expired_at: string | null = null) =>
  ({ uuid, name: uuid, expired_at }) as NodeInfo;
const live = (cpu: number, memPct: number, diskPct: number): LiveNodeData => ({
  cpu: { usage: cpu },
  ram: { total: 100, used: memPct },
  swap: { total: 0, used: 0 },
  load: { load1: 0, load5: 0, load15: 0 },
  disk: { total: 100, used: diskPct },
  network: { up: 0, down: 0, totalUp: 0, totalDown: 0 },
  connections: { tcp: 0, udp: 0 },
  uptime: 0, process: 0, message: '', updated_at: '',
});

describe('computeHealth', () => {
  const now = new Date('2026-08-27T00:00:00Z');
  it('聚合异常并按数量降序', () => {
    const nodes = [node('ok'), node('hot'), node('gone'), node('expiring', '2026-09-01T00:00:00Z')];
    const liveMap = {
      ok: live(1, 1, 1),
      hot: live(95, 95, 50),
      expiring: live(1, 1, 1),
    };
    const issues = computeHealth(nodes, liveMap, ['ok', 'hot', 'expiring'], now);
    expect(issues.map((i) => i.uuid)).toEqual(['hot', 'expiring', 'gone']);
    expect(issues[0].reasons).toEqual(['cpu', 'mem']);
    expect(issues[1].reasons).toEqual(['expiry']);
    expect(issues[2].reasons).toEqual(['offline']);
  });
  it('全健康返回空数组', () => {
    expect(computeHealth([node('ok')], { ok: live(1, 1, 1) }, ['ok'], now)).toEqual([]);
  });
  it('online 为 null（未就绪）时不判离线', () => {
    expect(computeHealth([node('a')], {}, null, now)).toEqual([]);
  });
});
```

`tests/value.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { computeValue } from '../src/lib/value';
import type { NodeInfo } from '../src/types/komari';

const node = (uuid: string, price: number, cycle: number, cores: number, memGB: number) =>
  ({
    uuid, name: uuid, region: '', price, billing_cycle: cycle,
    cpu_cores: cores, mem_total: memGB * 2 ** 30, currency: '$',
  }) as NodeInfo;

describe('computeValue', () => {
  it('按 每周期价格/(核数+内存GB) 升序，免费与未设置分列', () => {
    const nodes = [
      node('cheap', 10, 30, 4, 8),   // 10/(4+8)=0.83
      node('pricey', 10, 30, 1, 1),  // 10/2=5
      node('free', -1, 30, 1, 1),
      node('unset', 0, 30, 1, 1),
    ];
    const { paid, free } = computeValue(nodes);
    expect(paid.map((r) => r.uuid)).toEqual(['cheap', 'pricey']);
    expect(paid[0].score).toBeCloseTo(0.833, 2);
    expect(free.map((n) => n.uuid)).toEqual(['free']);
  });
});
```

`tests/snapshot.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { csvCell, buildSnapshot, toCSV } from '../src/lib/snapshot';
import type { LiveNodeData, NodeInfo } from '../src/types/komari';

describe('csvCell 公式注入防护', () => {
  it('危险前缀加单引号', () => {
    for (const s of ['=cmd', '+1', '-2', '@x', '|pipe']) {
      expect(csvCell(s)).toBe(`"'${s}"`);
    }
  });
  it('含逗号/引号/换行加引号转义', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
  });
  it('普通文本原样返回', () => {
    expect(csvCell('HK-node')).toBe('HK-node');
  });
});

describe('buildSnapshot + toCSV', () => {
  it('行内容与表头', () => {
    const nodes = [{ uuid: 'u1', name: 'n1', region: '🇭🇰', group: '香港', os: 'Debian', cpu_name: 'EPYC', cpu_cores: 2, price: -1, currency: '$', billing_cycle: 30, expired_at: null }] as NodeInfo[];
    const liveMap: Record<string, LiveNodeData> = {
      u1: {
        cpu: { usage: 10 }, ram: { total: 100, used: 50 }, swap: { total: 0, used: 0 },
        load: { load1: 0, load5: 0, load15: 0 }, disk: { total: 100, used: 25 },
        network: { up: 0, down: 0, totalUp: 0, totalDown: 0 },
        connections: { tcp: 0, udp: 0 }, uptime: 86400, process: 0, message: '', updated_at: '',
      },
    };
    const rows = buildSnapshot(nodes, liveMap, ['u1']);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('online');
    expect(rows[0].mem_percent).toBe(50);
    const csv = toCSV(rows);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('name');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('n1');
  });
});
```

- [ ] **步骤 2：运行测试验证失败**

运行：`npx vitest run tests/health.test.ts tests/value.test.ts tests/snapshot.test.ts`
预期：FAIL，找不到模块

- [ ] **步骤 3：编写实现代码**

`src/lib/health.ts`：

```ts
import { daysToExpiry } from './format';
import type { LiveNodeData, NodeInfo } from '../types/komari';

export type HealthReason = 'offline' | 'cpu' | 'mem' | 'disk' | 'expiry';

export interface HealthIssue {
  uuid: string;
  name: string;
  reasons: HealthReason[];
}

const HIGH = 90;

/** 聚合节点异常：离线 / CPU>90 / 内存>90 / 磁盘>90 / ≤10 天到期，按异常数降序 */
export function computeHealth(
  nodes: NodeInfo[],
  liveMap: Record<string, LiveNodeData>,
  online: string[] | null,
  now: Date,
): HealthIssue[] {
  const issues: HealthIssue[] = [];
  for (const n of nodes) {
    const reasons: HealthReason[] = [];
    const isOnline = online === null ? true : online.includes(n.uuid);
    if (!isOnline) reasons.push('offline');
    const l = liveMap[n.uuid];
    if (l) {
      if (l.cpu.usage > HIGH) reasons.push('cpu');
      if (l.ram.total > 0 && (l.ram.used / l.ram.total) * 100 > HIGH) reasons.push('mem');
      if (l.disk.total > 0 && (l.disk.used / l.disk.total) * 100 > HIGH) reasons.push('disk');
    }
    const days = daysToExpiry(n.expired_at, now);
    if (days !== null && days <= 10) reasons.push('expiry');
    if (reasons.length > 0) issues.push({ uuid: n.uuid, name: n.name, reasons });
  }
  return issues.sort((a, b) => b.reasons.length - a.reasons.length || a.name.localeCompare(b.name));
}
```

`src/lib/value.ts`：

```ts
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
      paid.push({
        uuid: n.uuid,
        name: n.name,
        region: n.region,
        price: n.price,
        currency: n.currency,
        cycle: n.billing_cycle,
        score: n.price / (n.cpu_cores + n.mem_total / 2 ** 30),
      });
    }
  }
  return { paid: paid.sort((a, b) => a.score - b.score), free };
}
```

`src/lib/snapshot.ts`：

```ts
import type { LiveNodeData, NodeInfo } from '../types/komari';

export interface SnapshotRow {
  name: string;
  region: string;
  group: string;
  os: string;
  cpu_name: string;
  cpu_cores: number;
  status: 'online' | 'offline' | 'unknown';
  cpu_percent: number | '';
  mem_percent: number | '';
  disk_percent: number | '';
  net_up_Bps: number | '';
  net_down_Bps: number | '';
  uptime_days: number | '';
  price: number | '免费' | '';
  currency: string;
  billing_cycle_days: number | '';
}

/** CSV 单元格：公式注入防护（= + - @ | 开头加 '），特殊字符加引号转义 */
export function csvCell(s: string): string {
  let v = s;
  if (/^[=+\-@|]/.test(v)) v = `'${v}`;
  if (/[",\n]/.test(v) || v.startsWith("'")) v = `"${v.replace(/"/g, '""')}"`;
  return v;
}

const pct = (used: number, total: number) => (total > 0 ? Math.round((used / total) * 1000) / 10 : '');

export function buildSnapshot(
  nodes: NodeInfo[],
  liveMap: Record<string, LiveNodeData>,
  online: string[] | null,
): SnapshotRow[] {
  return nodes.map((n) => {
    const l = liveMap[n.uuid];
    return {
      name: n.name,
      region: n.region,
      group: n.group,
      os: n.os,
      cpu_name: n.cpu_name,
      cpu_cores: n.cpu_cores,
      status: online === null ? 'unknown' : online.includes(n.uuid) ? 'online' : 'offline',
      cpu_percent: l ? Math.round(l.cpu.usage * 10) / 10 : '',
      mem_percent: l ? pct(l.ram.used, l.ram.total) : '',
      disk_percent: l ? pct(l.disk.used, l.disk.total) : '',
      net_up_Bps: l ? l.network.up : '',
      net_down_Bps: l ? l.network.down : '',
      uptime_days: l ? Math.round(l.uptime / 8640) / 10 : '',
      price: n.price === -1 ? '免费' : n.price > 0 ? n.price : '',
      currency: n.currency,
      billing_cycle_days: n.billing_cycle > 0 ? n.billing_cycle : '',
    };
  });
}

export function toCSV(rows: SnapshotRow[]): string {
  if (rows.length === 0) return '';
  const keys = Object.keys(rows[0]) as (keyof SnapshotRow)[];
  const lines = [keys.join(',')];
  for (const r of rows) lines.push(keys.map((k) => csvCell(String(r[k]))).join(','));
  return lines.join('\n');
}

export function toJSON(rows: SnapshotRow[]): string {
  return JSON.stringify(rows, null, 2);
}
```

注意测试里 `csvCell('=cmd')` 期望 `"'=cmd"`（带引号因为以 ' 开头后要包裹引号）——按上面实现：`=cmd` → 先变 `'=cmd`，因以 `'` 开头再加引号 → `"'=cmd"`。✓ 一致。

- [ ] **步骤 4：运行测试验证通过**

运行：`npx vitest run tests/health.test.ts tests/value.test.ts tests/snapshot.test.ts`
预期：全 PASS

- [ ] **步骤 5：Commit**

```bash
git add src/lib/health.ts src/lib/value.ts src/lib/snapshot.ts tests/health.test.ts tests/value.test.ts tests/snapshot.test.ts
git commit -m "feat: 健康摘要、性价比与快照导出纯函数"
```

---

## 任务 4：文案与配置扩充

**文件：**
- 修改：`src/lib/copy.ts`、`src/composables/usePublicInfo.ts`
- 测试：`tests/copy.test.ts`、`tests/themeSettings.test.ts`

- [ ] **步骤 1：编写失败的测试**

`tests/copy.test.ts` 追加：

```ts
  it('v2 新文案双模式齐备', () => {
    expect(t('tools', true)).toBe('小黑子工具箱');
    expect(t('healthTitle', true)).toBe('塌房预警');
    expect(t('compareTitle', false)).toBe('节点对比');
    expect(t('offlineCount', true, { n: 3 })).toBe('3 台塌房');
    expect(t('diskFull', true, { days: 30 })).toBe('按当前增速约 30 天后塞满');
  });
```

`tests/themeSettings.test.ts` 追加：

```ts
  it('v2 新配置项默认值与解析', () => {
    const d = parseThemeSettings(undefined);
    expect(d.ping_summary).toBe(true);
    expect(d.ov_expiring).toBe(true);
    expect(d.ov_offline).toBe(false);
    expect(d.bg_blur).toBe(0);
    expect(d.reduce_motion).toBe(false);
    expect(d.enable_tools).toBe(true);
    expect(parseThemeSettings({ bg_blur: '8', ov_cost: false }).bg_blur).toBe(8);
    expect(parseThemeSettings({ bg_blur: 'abc' }).bg_blur).toBe(0);
  });
```

- [ ] **步骤 2：运行测试验证失败**

运行：`npx vitest run tests/copy.test.ts tests/themeSettings.test.ts`
预期：FAIL

- [ ] **步骤 3：编写实现代码**

`src/lib/copy.ts`：MEME 与 PLAIN 各追加以下 key（保持对称）：

```ts
// MEME 侧
  tools: '小黑子工具箱',
  toolsNeedLogin: '制作人请先登录',
  healthTitle: '塌房预警',
  valueTitle: '身价排行',
  exportTitle: '全家福导出',
  matrixTitle: '厂牌战力图',
  compareTitle: '练习生 PK',
  compareStart: '开始 PK',
  comparePick: '已选 {n}/4',
  favoriteOnly: '只看收藏',
  expirySoon: '合约将到期',
  diskFull: '按当前增速约 {days} 天后塞满',
  diskStable: '稳如老狗',
  noNodes: '暂无练习生',
  offlineCount: '{n} 台塌房',
  free: '免费',
  ungrouped: '未分班',
  healthy: '全员健康，厉不厉害你坤哥',
  ovOffline: '塌房数',
  ovHighload: '高负载',
  ovExpiring: '将到期',
  ovCost: '月成本',
```

```ts
// PLAIN 侧
  tools: '工具',
  toolsNeedLogin: '请先登录',
  healthTitle: '健康摘要',
  valueTitle: '性价比排行',
  exportTitle: '快照导出',
  matrixTitle: '分组矩阵',
  compareTitle: '节点对比',
  compareStart: '开始对比',
  comparePick: '已选 {n}/4',
  favoriteOnly: '只看收藏',
  expirySoon: '即将到期',
  diskFull: '预计约 {days} 天后写满',
  diskStable: '增长平缓',
  noNodes: '暂无节点',
  offlineCount: '{n} 台离线',
  free: '免费',
  ungrouped: '未分组',
  healthy: '全部正常',
  ovOffline: '离线',
  ovHighload: '高负载',
  ovExpiring: '将到期',
  ovCost: '月成本',
```

`src/types/komari.ts` 的 `ThemeSettings` 接口追加：

```ts
  ping_summary: boolean;
  show_expiry_on_card: boolean;
  ov_offline: boolean;
  ov_highload: boolean;
  ov_expiring: boolean;
  ov_cost: boolean;
  bg_url_dark: string;
  bg_url_light: string;
  bg_blur: number;
  reduce_motion: boolean;
  enable_tools: boolean;
```

`src/composables/usePublicInfo.ts`：THEME_DEFAULTS 追加对应默认值（ping_summary/show_expiry_on_card/ov_expiring/ov_cost/enable_tools 为 true，ov_offline/ov_highload/reduce_motion 为 false，两个 bg_url 为 ''，bg_blur 为 0）。`parseThemeSettings` 追加解析：

```ts
    ping_summary: toBool(r.ping_summary, THEME_DEFAULTS.ping_summary),
    show_expiry_on_card: toBool(r.show_expiry_on_card, THEME_DEFAULTS.show_expiry_on_card),
    ov_offline: toBool(r.ov_offline, THEME_DEFAULTS.ov_offline),
    ov_highload: toBool(r.ov_highload, THEME_DEFAULTS.ov_highload),
    ov_expiring: toBool(r.ov_expiring, THEME_DEFAULTS.ov_expiring),
    ov_cost: toBool(r.ov_cost, THEME_DEFAULTS.ov_cost),
    bg_url_dark: typeof r.bg_url_dark === 'string' ? r.bg_url_dark : '',
    bg_url_light: typeof r.bg_url_light === 'string' ? r.bg_url_light : '',
    bg_blur: Number.isFinite(Number(r.bg_blur)) && String(r.bg_blur) !== '' ? Math.max(0, Number(r.bg_blur)) : 0,
    reduce_motion: toBool(r.reduce_motion, THEME_DEFAULTS.reduce_motion),
    enable_tools: toBool(r.enable_tools, THEME_DEFAULTS.enable_tools),
```

- [ ] **步骤 4：运行测试验证通过**

运行：`npx vitest run tests/copy.test.ts tests/themeSettings.test.ts && npm test && npm run check`
预期：全绿

- [ ] **步骤 5：Commit**

```bash
git add src/lib/copy.ts src/composables/usePublicInfo.ts src/types/komari.ts tests/copy.test.ts tests/themeSettings.test.ts
git commit -m "feat: v2 文案与主题配置项扩充"
```

---

## 任务 5：新 composables（收藏 / 登录态 / Ping 摘要）

**文件：**
- 创建：`src/composables/useFavorites.ts`、`src/composables/useMe.ts`、`src/composables/usePingSummary.ts`

薄壳无单测，验证 `npm run check && npm test`。

- [ ] **步骤 1：useFavorites**

```ts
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

watch(favorites, (v) => localStorage.setItem('ikun_favorites', JSON.stringify(v)), { deep: true });

export function useFavorites() {
  const has = (uuid: string) => favorites.value.includes(uuid);
  const toggle = (uuid: string) => {
    favorites.value = has(uuid) ? favorites.value.filter((u) => u !== uuid) : [...favorites.value, uuid];
  };
  return { favorites, onlyFavorites, has, toggle };
}
```

- [ ] **步骤 2：useMe（注意：/api/me 不是 {status,data} 信封，直接返回用户对象）**

```ts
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
```

- [ ] **步骤 3：usePingSummary（懒加载 + 60s 缓存）**

```ts
import { reactive } from 'vue';
import { getPingRecords } from '../lib/api';

export interface PingSummary {
  loading: boolean;
  boxes: ('ok' | 'loss')[];
  avg: number | null;
}

const states = reactive<Record<string, PingSummary>>({});
const fetchedAt = new Map<string, number>();
const TTL = 60_000;

export function usePingSummary() {
  async function ensure(uuid: string) {
    const at = fetchedAt.get(uuid) ?? 0;
    if (Date.now() - at < TTL) return;
    if (states[uuid]?.loading) return;
    states[uuid] = { loading: true, boxes: [], avg: null };
    try {
      const resp = await getPingRecords(uuid, 1);
      fetchedAt.set(uuid, Date.now());
      const records = resp.records ?? [];
      if (records.length === 0) {
        states[uuid] = { loading: false, boxes: [], avg: null };
        return;
      }
      const taskId = records[0].task_id;
      const mine = records.filter((r) => r.task_id === taskId).slice(-20);
      const values = mine.filter((r) => r.value >= 0).map((r) => r.value);
      states[uuid] = {
        loading: false,
        boxes: mine.map((r) => (r.value < 0 ? 'loss' : 'ok')),
        avg: values.length > 0 ? Math.round(values.reduce((s, v) => s + v, 0) / values.length) : null,
      };
    } catch {
      states[uuid] = { loading: false, boxes: [], avg: null };
    }
  }
  return { states, ensure };
}
```

- [ ] **步骤 4：验证 + Commit**

运行：`npm run check && npm test`

```bash
git add src/composables/useFavorites.ts src/composables/useMe.ts src/composables/usePingSummary.ts
git commit -m "feat: 收藏/登录态/Ping 摘要 composables"
```

---

## 任务 6：UI 修复与动画基础设施

**文件：**
- 修改：`src/style.css`、`src/components/OverviewBar.vue`、`src/components/NodeCard.vue`（离线紧凑）、`src/App.vue`（背景 + reduce_motion + 路由过渡）

- [ ] **步骤 1：style.css 追加动画与工具类**

```css
/* 卡片入场 stagger */
@keyframes fade-up {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}
.card-enter {
  animation: fade-up 0.35s ease both;
  animation-delay: calc(var(--i, 0) * 30ms);
}

/* 技能条高光流动 */
.skillbar-fill {
  position: relative;
  overflow: hidden;
}
.skillbar-fill::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.25), transparent);
  animation: shimmer 2.4s linear infinite;
}
@keyframes shimmer {
  from { transform: translateX(-100%); }
  to { transform: translateX(100%); }
}

/* 路由过渡 */
.page-enter-active,
.page-leave-active {
  transition: opacity 0.15s ease;
}
.page-enter-from,
.page-leave-to {
  opacity: 0;
}

/* 骨架屏 */
.skeleton {
  border-radius: 0.75rem;
  background: var(--card);
  animation: pulse 1.5s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

/* 动画减弱总开关 */
.reduce-motion *,
.reduce-motion *::before,
.reduce-motion *::after {
  animation: none !important;
  transition: none !important;
}

/* 自定义背景时 body 透明 */
html.bg-custom body {
  background: transparent;
}
```

- [ ] **步骤 2：OverviewBar 第三格语义修复 + 扩展格支持**

重写 `src/components/OverviewBar.vue`：

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import { formatBytes } from '../lib/format';

const props = defineProps<{
  total: number;
  online: number;
  trafficBytes: number;
  meme: boolean;
  extras?: { key: string; label: string; value: string }[];
}>();

const traffic = computed(() => formatBytes(props.trafficBytes));
const mood = computed(() => {
  if (props.total === 0) return { icon: '🏀', text: t('noNodes', props.meme) };
  if (props.online === props.total) return { icon: '💯', text: t('loadNormal', props.meme) };
  return { icon: '🏚️', text: t('offlineCount', props.meme, { n: props.total - props.online }) };
});
</script>

<template>
  <section class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold text-accent">{{ online }}<span class="text-sm text-mute"> / {{ total }}</span></div>
      <div class="text-xs text-mute">{{ t('overviewDebuted', meme) }} / {{ t('overviewTrainees', meme) }}</div>
    </div>
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold">{{ traffic }}</div>
      <div class="text-xs text-mute">{{ t('overviewTraffic', meme) }}</div>
    </div>
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold">{{ mood.icon }}</div>
      <div class="text-xs text-mute">{{ mood.text }}</div>
    </div>
    <div v-for="e in extras ?? []" :key="e.key" class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold">{{ e.value }}</div>
      <div class="text-xs text-mute">{{ e.label }}</div>
    </div>
  </section>
</template>
```

- [ ] **步骤 3：NodeCard 离线态紧凑化**

把 `src/components/NodeCard.vue` 离线分支的 `<div v-if="offline" class="py-4 ...">` 改为 `class="py-2 ..."`，印章文字 `text-lg` 改 `text-base`。同时给卡片根节点加 hover 效果 class：`hover:-translate-y-0.5 hover:shadow-lg hover:shadow-accent/10`（与既有 `transition` 配合）。

- [ ] **步骤 4：App.vue 背景定制 + reduce_motion + 路由过渡**

`src/App.vue` 的 script 追加：

```ts
const bgUrl = computed(() => {
  const dark = resolveAppearance() === 'dark';
  return dark ? settings.value.bg_url_dark : settings.value.bg_url_light;
});
function resolveAppearance(): 'dark' | 'light' {
  const a = current.value;
  if (a !== 'system') return a;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}
const overlayColor = computed(() =>
  resolveAppearance() === 'dark' ? 'rgba(14,14,18,.82)' : 'rgba(244,244,247,.85)',
);
watch(
  () => settings.value.reduce_motion,
  (v) => document.documentElement.classList.toggle('reduce-motion', v),
  { immediate: true },
);
watch(bgUrl, (v) => document.documentElement.classList.toggle('bg-custom', Boolean(v)), { immediate: true });
```

模板在 `<div class="min-h-screen ...">` 内最前追加背景层，并给 router-view 加过渡：

```vue
    <div v-if="bgUrl" class="fixed inset-0 -z-10 bg-cover bg-center" :style="{ backgroundImage: `url(${bgUrl})`, filter: `blur(${settings.bg_blur}px)` }" />
    <div v-if="bgUrl" class="fixed inset-0 -z-10" :style="{ background: overlayColor }" />
```

router-view 改为：

```vue
    <router-view v-slot="{ Component }">
      <transition name="page" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
```

- [ ] **步骤 5：验证 + Commit**

运行：`npm run check && npm test && npm run build`

```bash
git add src/style.css src/components/OverviewBar.vue src/components/NodeCard.vue src/App.vue
git commit -m "feat: 动画基础设施、总览第三格语义修复与自定义背景"
```

---

## 任务 7：PingMini + NodeCard 接入（收藏星 / 到期行 / Ping 摘要 / 入场动画）+ 首页骨架屏

**文件：**
- 创建：`src/components/PingMini.vue`
- 修改：`src/components/NodeCard.vue`、`src/pages/HomePage.vue`

- [ ] **步骤 1：PingMini.vue（进入视口才请求）**

```vue
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { usePingSummary } from '../composables/usePingSummary';
import { t } from '../lib/copy';

const props = defineProps<{ uuid: string; meme: boolean }>();
const { states, ensure } = usePingSummary();

const el = ref<HTMLDivElement | null>(null);
let io: IntersectionObserver | null = null;

const state = computed(() => states[props.uuid]);
const lossRate = computed(() => {
  const boxes = state.value?.boxes ?? [];
  if (boxes.length === 0) return null;
  return Math.round((boxes.filter((b) => b === 'loss').length / boxes.length) * 100);
});

onMounted(() => {
  io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        ensure(props.uuid);
        io?.disconnect();
      }
    },
    { rootMargin: '100px' },
  );
  if (el.value) io.observe(el.value);
});
onBeforeUnmount(() => io?.disconnect());
</script>

<template>
  <div ref="el" class="mt-2 flex items-center gap-1.5" :title="`Ping · ${lossRate === null ? '-' : lossRate + '% 丢包'}`">
    <template v-if="state && state.boxes.length > 0">
      <span
        v-for="(b, i) in state.boxes"
        :key="i"
        class="h-2.5 w-1 rounded-sm"
        :class="b === 'ok' ? 'bg-green-500' : 'bg-red-500'"
      />
      <span class="ml-1 text-xs text-mute">
        {{ state.avg === null ? '-' : state.avg + 'ms' }}
        <template v-if="lossRate !== null && lossRate >= 20"> · {{ t('pingLossy', meme) }}</template>
        <template v-else-if="lossRate === 0 && state.avg !== null && state.avg < 50"> · {{ t('pingFast', meme) }}</template>
      </span>
    </template>
  </div>
</template>
```

- [ ] **步骤 2：NodeCard 接入收藏星 / 到期行 / PingMini / 入场动画**

`src/components/NodeCard.vue` 修改：

props 追加：

```ts
  fav: boolean;
  expiryDays: number | null;
  showExpiry: boolean;
  showPing: boolean;
  index: number; // 入场动画 stagger 序号
```

emits 追加：`toggleFav: []`。

模板修改：

1. 根节点 class 追加 `card-enter`，style 绑定 `:style="{ '--i': index }"`（注意 Tailwind 任意值不支持 CSS 变量直传，用内联 style 即可）。
2. 名称行（region+name 的 div 与 StatusBadge 之间）加收藏按钮：

```vue
      <button
        class="shrink-0 text-base leading-none"
        :class="fav ? 'text-accent' : 'text-mute/40 hover:text-accent'"
        :title="fav ? '取消收藏' : '收藏'"
        @click.prevent.stop="$emit('toggleFav')"
      >{{ fav ? '★' : '☆' }}</button>
```

3. 到期行（非离线且 showExpiry 且 expiryDays !== null 时，放在名称行下方）：

```vue
    <p
      v-if="!offline && showExpiry && expiryDays !== null"
      class="mb-2 text-xs"
      :class="expiryClass"
    >{{ expiryText }}</p>
```

script 追加（import expiryLevel 自 ../lib/live，t 已有）：

```ts
import { expiryLevel } from '../lib/live';

const expiryInfo = computed(() => expiryLevel(props.expiryDays));
const expiryClass = computed(
  () =>
    ({
      expired: 'text-red-400',
      danger: 'text-red-400',
      warning: 'text-yellow-400',
      safe: 'text-mute',
      none: 'text-mute',
    })[expiryInfo.value],
);
const expiryText = computed(() => {
  if (props.expiryDays === null) return '';
  return props.expiryDays < 0
    ? t('contractExpired', props.meme)
    : t('detailContract', props.meme, { days: props.expiryDays });
});
```

4. 在线卡片底部（uptime 行之后）加：

```vue
      <PingMini v-if="showPing" :uuid="node.uuid" :meme="meme" />
```

import PingMini。

- [ ] **步骤 3：HomePage 接入（收藏筛选 / 卡片 props / 骨架屏 / matchNode 搜索）**

`src/pages/HomePage.vue` 修改：

script 追加：

```ts
import { useFavorites } from '../composables/useFavorites';
import { matchNode } from '../lib/search';
import { daysToExpiry } from '../lib/format';

const { onlyFavorites, has, toggle } = useFavorites();
```

`filtered` 改为：

```ts
const filtered = computed(() => {
  return nodes.value.filter((n) => {
    if (group.value && n.group !== group.value) return false;
    if (onlyFavorites.value && !has(n.uuid)) return false;
    return matchNode(n, search.value);
  });
});
```

卡片循环改为（传新 props + 入场序号）：

```vue
      <NodeCard
        v-for="(n, i) in filtered"
        :key="n.uuid"
        :node="n"
        :live="liveMap[n.uuid]"
        :status="statusOf(n.uuid)"
        :meme="meme"
        :seal="seal"
        :fav="has(n.uuid)"
        :expiry-days="daysToExpiry(n.expired_at, new Date())"
        :show-expiry="settings.show_expiry_on_card"
        :show-ping="settings.ping_summary"
        :index="Math.min(i, 20)"
        @toggle-fav="toggle(n.uuid)"
      />
```

骨架屏：在 `v-if="view === 'card'"` 网格前加：

```vue
    <div v-if="!loaded" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="i in 6" :key="i" class="skeleton h-44" />
    </div>
    <template v-else> ... 原有卡片网格与 NodeTable ... </template>
```

（从 useNodes() 解构出 `loaded`。）

工具条：在 OverviewBar 上方加一行：

```vue
    <div class="flex flex-wrap items-center gap-2 text-sm">
      <button
        class="rounded-lg border px-3 py-1"
        :class="onlyFavorites ? 'border-accent text-accent' : 'border-line text-mute'"
        @click="onlyFavorites = !onlyFavorites"
      >★ {{ t('favoriteOnly', meme) }}</button>
    </div>
```

- [ ] **步骤 4：验证 + Commit**

运行：`npm run check && npm test && npm run build`

```bash
git add src/components/PingMini.vue src/components/NodeCard.vue src/pages/HomePage.vue
git commit -m "feat: 卡片收藏/到期预警/Ping 摘要与骨架屏入场动画"
```

---

## 任务 8：总览扩展格接入

**文件：**
- 修改：`src/pages/HomePage.vue`

- [ ] **步骤 1：扩展格计算并传入 OverviewBar**

`src/pages/HomePage.vue` script 追加：

```ts
const offlineCount = computed(() => filtered.value.filter((n) => online.value !== null && !online.value.includes(n.uuid)).length);
const highLoadCount = computed(
  () => filtered.value.filter((n) => (liveMap.value[n.uuid]?.cpu.usage ?? 0) > 90).length,
);
const expiringCount = computed(
  () =>
    filtered.value.filter((n) => {
      const d = daysToExpiry(n.expired_at, new Date());
      return d !== null && d >= 0 && d <= 10;
    }).length,
);
const costText = computed(() => {
  const byCurrency = new Map<string, number>();
  for (const n of filtered.value) {
    if (n.price > 0 && n.billing_cycle > 0) {
      byCurrency.set(n.currency, (byCurrency.get(n.currency) ?? 0) + (n.price / n.billing_cycle) * 30);
    }
  }
  const first = [...byCurrency.entries()][0];
  return first ? `${first[0]}${first[1].toFixed(2)}` : '-';
});

const overviewExtras = computed(() => {
  const s = settings.value;
  const out: { key: string; label: string; value: string }[] = [];
  if (s.ov_offline) out.push({ key: 'offline', label: t('ovOffline', meme.value), value: String(offlineCount.value) });
  if (s.ov_highload) out.push({ key: 'highload', label: t('ovHighload', meme.value), value: String(highLoadCount.value) });
  if (s.ov_expiring) out.push({ key: 'expiring', label: t('ovExpiring', meme.value), value: String(expiringCount.value) });
  if (s.ov_cost) out.push({ key: 'cost', label: t('ovCost', meme.value), value: costText.value });
  return out;
});
```

模板中 OverviewBar 加 `:extras="overviewExtras"`。

注意 import：`t` 若 HomePage 尚未 import 则补上（`import { t } from '../lib/copy';`）。

- [ ] **步骤 2：验证 + Commit**

运行：`npm run check && npm test && npm run build`

```bash
git add src/pages/HomePage.vue
git commit -m "feat: 总览扩展格（离线/高负载/将到期/月成本）"
```

---

## 任务 9：节点对比模式

**文件：**
- 创建：`src/components/ComparePanel.vue`
- 修改：`src/pages/HomePage.vue`

- [ ] **步骤 1：ComparePanel.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import { formatBytes, formatSpeed, formatUptime } from '../lib/format';
import type { LiveNodeData, NodeInfo } from '../types/komari';

const props = defineProps<{
  nodes: NodeInfo[];
  liveMap: Record<string, LiveNodeData>;
  online: string[] | null;
  meme: boolean;
}>();
defineEmits<{ close: [] }>();

const pct = (used: number, total: number) => (total > 0 ? `${((used / total) * 100).toFixed(1)}%` : '-');

const rows = computed(() => [
  { label: t('statusOnline', props.meme) + ' / ' + t('statusOffline', props.meme), get: (n: NodeInfo) => (props.online === null ? '-' : props.online.includes(n.uuid) ? t('statusOnline', props.meme) : t('statusOffline', props.meme)) },
  { label: t('skillCpu', props.meme), get: (n: NodeInfo) => (props.liveMap[n.uuid] ? `${props.liveMap[n.uuid].cpu.usage.toFixed(1)}%` : '-') },
  { label: t('skillMem', props.meme), get: (n: NodeInfo) => (props.liveMap[n.uuid] ? pct(props.liveMap[n.uuid].ram.used, props.liveMap[n.uuid].ram.total) : '-') },
  { label: t('skillDisk', props.meme), get: (n: NodeInfo) => (props.liveMap[n.uuid] ? pct(props.liveMap[n.uuid].disk.used, props.liveMap[n.uuid].disk.total) : '-') },
  { label: t('skillNet', props.meme), get: (n: NodeInfo) => (props.liveMap[n.uuid] ? `↑${formatSpeed(props.liveMap[n.uuid].network.up)} ↓${formatSpeed(props.liveMap[n.uuid].network.down)}` : '-') },
  { label: t('overviewTraffic', props.meme), get: (n: NodeInfo) => (props.liveMap[n.uuid] ? formatBytes(props.liveMap[n.uuid].network.totalUp + props.liveMap[n.uuid].network.totalDown) : '-') },
  { label: 'Uptime', get: (n: NodeInfo) => (props.liveMap[n.uuid] ? formatUptime(props.liveMap[n.uuid].uptime, props.meme) : '-') },
  { label: t('ovCost', props.meme), get: (n: NodeInfo) => (n.price === -1 ? t('free', props.meme) : n.price > 0 ? `${n.currency}${n.price}/${n.billing_cycle}d` : '-') },
]);
</script>

<template>
  <div class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" @click.self="$emit('close')">
    <div class="max-h-[85vh] w-full max-w-3xl overflow-auto rounded-xl border border-line bg-bg p-4">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-lg font-bold">{{ t('compareTitle', meme) }}</h2>
        <button class="rounded border border-line px-2 py-0.5 text-sm text-mute hover:border-accent" @click="$emit('close')">✕</button>
      </div>
      <table class="w-full text-sm">
        <thead>
          <tr class="text-left text-xs text-mute">
            <th class="px-2 py-1"></th>
            <th v-for="n in nodes" :key="n.uuid" class="px-2 py-1 font-bold text-ink">{{ n.region }} {{ n.name }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.label" class="border-t border-line">
            <td class="px-2 py-1.5 text-mute">{{ r.label }}</td>
            <td v-for="n in nodes" :key="n.uuid" class="px-2 py-1.5">{{ r.get(n) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
```

- [ ] **步骤 2：HomePage 对比选择模式**

script 追加：

```ts
const compareMode = ref(false);
const compareSel = ref<string[]>([]);
const showCompare = ref(false);

function toggleCompareMode() {
  compareMode.value = !compareMode.value;
  compareSel.value = [];
}
function onCardClick(uuid: string) {
  if (!compareMode.value) return;
  compareSel.value = compareSel.value.includes(uuid)
    ? compareSel.value.filter((u) => u !== uuid)
    : compareSel.value.length < 4
      ? [...compareSel.value, uuid]
      : compareSel.value;
}
const compareNodes = computed(() => compareSel.value.map((u) => byUuid(u)).filter((n): n is NonNullable<typeof n> => n !== null));
```

（从 useNodes() 解构 `byUuid`；`ref` 若未 import 则补。）

工具条追加按钮（在收藏按钮后）：

```vue
      <button
        class="rounded-lg border px-3 py-1"
        :class="compareMode ? 'border-accent text-accent' : 'border-line text-mute'"
        @click="toggleCompareMode"
      >⚖ {{ t('compareTitle', meme) }}</button>
      <button
        v-if="compareMode"
        class="rounded-lg border border-accent bg-accent/10 px-3 py-1 text-accent disabled:opacity-40"
        :disabled="compareSel.length < 2"
        @click="showCompare = true"
      >{{ t('comparePick', meme, { n: compareSel.length }) }} · {{ t('compareStart', meme) }}</button>
```

卡片网格中 NodeCard 外包一层处理点击拦截与选中圈：

```vue
      <div
        v-for="(n, i) in filtered"
        :key="n.uuid"
        :class="{ 'rounded-xl ring-2 ring-accent': compareSel.includes(n.uuid) }"
        @click.capture="compareMode && (onCardClick(n.uuid), $event.preventDefault())"
      >
        <NodeCard ... 原有 props 不变 :index="Math.min(i, 20)" @toggle-fav="toggle(n.uuid)" />
      </div>
```

页面末尾加：

```vue
    <ComparePanel v-if="showCompare" :nodes="compareNodes" :live-map="liveMap" :online="online" :meme="meme" @close="showCompare = false" />
```

注意：`@click.capture` 里 preventDefault 阻止 router-link 跳转；退出对比模式后点击行为恢复正常。`v-for` 从 NodeCard 移到外包 div 时把 `:key` 一起移过去。

- [ ] **步骤 3：验证 + Commit**

运行：`npm run check && npm test && npm run build`

```bash
git add src/components/ComparePanel.vue src/pages/HomePage.vue
git commit -m "feat: 练习生 PK（最多 4 台横向对比）"
```

---

## 任务 10：运维工具箱（塌房预警 / 身价排行 / 全家福导出 / 厂牌战力图）

**文件：**
- 创建：`src/components/ToolsPanel.vue`
- 修改：`src/pages/HomePage.vue`

- [ ] **步骤 1：ToolsPanel.vue（四 tab 弹窗）**

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';
import { t } from '../lib/copy';
import { computeHealth, type HealthReason } from '../lib/health';
import { computeValue } from '../lib/value';
import { buildSnapshot, toCSV, toJSON } from '../lib/snapshot';
import { formatUptime } from '../lib/format';
import type { LiveNodeData, NodeInfo } from '../types/komari';

const props = defineProps<{
  nodes: NodeInfo[];
  liveMap: Record<string, LiveNodeData>;
  online: string[] | null;
  meme: boolean;
}>();
defineEmits<{ close: [] }>();

type Tab = 'health' | 'value' | 'export' | 'matrix';
const tab = ref<Tab>('health');

const reasonText = (r: HealthReason): string =>
  ({ offline: t('statusOffline', props.meme), cpu: t('skillCpuHigh', props.meme), mem: t('skillMemHigh', props.meme), disk: t('skillDiskHigh', props.meme), expiry: t('expirySoon', props.meme) })[r];

const issues = computed(() => computeHealth(props.nodes, props.liveMap, props.online, new Date()));
const value = computed(() => computeValue(props.nodes));

const groups = computed(() => {
  const m = new Map<string, NodeInfo[]>();
  for (const n of props.nodes) {
    const g = n.group || t('ungrouped', props.meme);
    m.set(g, [...(m.get(g) ?? []), n]);
  }
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
});

function dotClass(uuid: string): string {
  if (props.online === null) return 'bg-zinc-500';
  return props.online.includes(uuid) ? 'bg-green-500' : 'bg-red-500';
}

function download(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportCSV() {
  download(`komari-snapshot-${Date.now()}.csv`, toCSV(buildSnapshot(props.nodes, props.liveMap, props.online)), 'text/csv;charset=utf-8');
}
function exportJSON() {
  download(`komari-snapshot-${Date.now()}.json`, toJSON(buildSnapshot(props.nodes, props.liveMap, props.online)), 'application/json');
}

const tabs: { key: Tab; label: () => string }[] = [
  { key: 'health', label: () => t('healthTitle', props.meme) },
  { key: 'value', label: () => t('valueTitle', props.meme) },
  { key: 'export', label: () => t('exportTitle', props.meme) },
  { key: 'matrix', label: () => t('matrixTitle', props.meme) },
];
</script>

<template>
  <div class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" @click.self="$emit('close')">
    <div class="max-h-[85vh] w-full max-w-2xl overflow-auto rounded-xl border border-line bg-bg p-4">
      <div class="mb-3 flex items-center justify-between">
        <div class="flex gap-1">
          <button
            v-for="tb in tabs"
            :key="tb.key"
            class="rounded-lg border px-3 py-1 text-sm"
            :class="tab === tb.key ? 'border-accent text-accent' : 'border-line text-mute'"
            @click="tab = tb.key"
          >{{ tb.label() }}</button>
        </div>
        <button class="rounded border border-line px-2 py-0.5 text-sm text-mute hover:border-accent" @click="$emit('close')">✕</button>
      </div>

      <!-- 塌房预警 -->
      <div v-if="tab === 'health'">
        <p v-if="issues.length === 0" class="py-8 text-center text-sm text-mute">✅ {{ t('healthy', meme) }}</p>
        <div v-for="i in issues" :key="i.uuid" class="mb-2 flex items-center justify-between rounded-lg border border-line bg-card px-3 py-2 text-sm">
          <router-link :to="`/instance/${i.uuid}`" class="font-medium hover:text-accent" @click="$emit('close')">{{ i.name }}</router-link>
          <span class="flex gap-1">
            <span v-for="r in i.reasons" :key="r" class="rounded bg-red-500/15 px-1.5 py-0.5 text-xs text-red-400">{{ reasonText(r) }}</span>
          </span>
        </div>
      </div>

      <!-- 身价排行 -->
      <div v-else-if="tab === 'value'">
        <table class="w-full text-sm">
          <thead><tr class="text-left text-xs text-mute"><th class="px-2 py-1">#</th><th class="px-2 py-1">{{ t('overviewTrainees', meme) }}</th><th class="px-2 py-1">{{ t('ovCost', meme) }}</th><th class="px-2 py-1">Score</th></tr></thead>
          <tbody>
            <tr v-for="(r, i) in value.paid" :key="r.uuid" class="border-t border-line">
              <td class="px-2 py-1.5 text-mute">{{ i + 1 }}</td>
              <td class="px-2 py-1.5">{{ r.region }} {{ r.name }}</td>
              <td class="px-2 py-1.5">{{ r.currency }}{{ r.price }}/{{ r.cycle }}d</td>
              <td class="px-2 py-1.5 text-accent">{{ r.score.toFixed(2) }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="value.free.length > 0" class="mt-3 text-xs text-mute">
          {{ t('free', meme) }}：{{ value.free.map((n) => n.name).join('、') }}
        </p>
      </div>

      <!-- 全家福导出 -->
      <div v-else-if="tab === 'export'" class="flex flex-col items-center gap-3 py-8">
        <p class="text-sm text-mute">{{ nodes.length }} {{ t('overviewTrainees', meme) }}</p>
        <div class="flex gap-2">
          <button class="rounded-lg border border-line px-4 py-2 text-sm hover:border-accent" @click="exportCSV">CSV</button>
          <button class="rounded-lg border border-line px-4 py-2 text-sm hover:border-accent" @click="exportJSON">JSON</button>
        </div>
      </div>

      <!-- 厂牌战力图 -->
      <div v-else>
        <div v-for="[g, list] in groups" :key="g" class="mb-3 rounded-lg border border-line bg-card p-3">
          <div class="mb-2 flex items-center justify-between text-sm">
            <span class="font-medium">{{ g }}</span>
            <span class="text-xs text-mute">{{ list.filter((n) => online?.includes(n.uuid)).length }} / {{ list.length }}</span>
          </div>
          <div class="flex flex-wrap gap-1">
            <span v-for="n in list" :key="n.uuid" class="h-3 w-3 rounded-sm" :class="dotClass(n.uuid)" :title="n.name" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
```

- [ ] **步骤 2：HomePage 接入（登录门控 + 入口按钮）**

script 追加：

```ts
import { useMe } from '../composables/useMe';
import ToolsPanel from '../components/ToolsPanel.vue';

const { me, load: loadMe } = useMe();
const showTools = ref(false);
const toolsMsg = ref('');

async function openTools() {
  if (me.value === null) await loadMe();
  if (me.value?.logged_in) {
    showTools.value = true;
  } else {
    toolsMsg.value = t('toolsNeedLogin', meme.value);
    setTimeout(() => (toolsMsg.value = ''), 2500);
  }
}
```

工具条追加（收藏按钮前）：

```vue
      <button
        v-if="settings.enable_tools"
        class="rounded-lg border border-line px-3 py-1 text-mute hover:border-accent"
        @click="openTools"
      >🧰 {{ t('tools', meme) }}</button>
      <span v-if="toolsMsg" class="text-xs text-red-400">{{ toolsMsg }}</span>
```

页面末尾加：

```vue
    <ToolsPanel v-if="showTools" :nodes="filtered" :live-map="liveMap" :online="online" :meme="meme" @close="showTools = false" />
```

- [ ] **步骤 3：验证 + Commit**

运行：`npm run check && npm test && npm run build`

```bash
git add src/components/ToolsPanel.vue src/pages/HomePage.vue
git commit -m "feat: 小黑子工具箱（塌房预警/身价排行/全家福导出/厂牌战力图）"
```

---

## 任务 11：详情页增强（GPU 图 / 磁盘预测 / 六档时间）

**文件：**
- 修改：`src/pages/InstancePage.vue`

- [ ] **步骤 1：时间范围扩为六档**

`hourOptions` 改为：

```ts
const hourOptions = [
  { label: '1h', value: 1 },
  { label: '4h', value: 4 },
  { label: '12h', value: 12 },
  { label: '24h', value: 24 },
  { label: '3d', value: 72 },
  { label: '7d', value: 168 },
];
```

- [ ] **步骤 2：GPU 图表（有非零 GPU 数据时才渲染）**

`loadCharts` computed 末尾追加 GPU 图（数据来自任务 1 给 LoadPoints 加的 `gpu` 数组）：

```ts
const hasGpu = computed(() => (points.value?.gpu ?? []).some((v) => v > 0));
```

模板图表网格中在 Ping 图前加：

```vue
      <LineChart
        v-if="hasGpu"
        title="GPU %"
        :categories="points?.times ?? []"
        :series="[{ name: 'GPU %', data: points?.gpu ?? [] }]"
        :percent="true"
        :meme="meme"
      />
```

- [ ] **步骤 3：磁盘耗尽预测**

script 追加：

```ts
import { predictDiskFull } from '../lib/predict';

const diskDays = computed(() => {
  const p = points.value;
  if (!p || p.times.length < 10) return null;
  return predictDiskFull(p.times, p.diskBytes, node.value?.disk_total ?? 0);
});
const diskText = computed(() =>
  diskDays.value === null ? t('diskStable', meme.value) : t('diskFull', meme.value, { days: diskDays.value }),
);
```

模板磁盘图（title 为 skillDisk 的那张 LineChart）下方加一行。做法：给磁盘 LineChart 包一层：

```vue
      <div :key="'disk-wrap'">
        <LineChart ...磁盘图原有 props... />
        <p class="-mt-2 pb-1 pr-3 text-right text-xs text-mute">💽 {{ diskText }}</p>
      </div>
```

注意：loadCharts 是 v-for 渲染的，磁盘图的包裹需要把那张图从 v-for 里拆出来单独渲染（CPU/Load/内存/网络走 v-for，磁盘 + 预测行 + GPU + Ping 单独写）。调整模板结构即可，逻辑不变。

同时确认 `LoadPoints` 已含 `diskBytes`：本计划任务 1 只加了 `gpu`。在 `src/lib/live.ts` 的 `toLoadPoints` 中再加 `diskBytes: number[]`（push `r.disk`），`LoadPoints` 接口同步加字段，并在 `tests/live.test.ts` 的 toLoadPoints 用例补一条断言 `p.diskBytes).toEqual([256])`（先 RED 后 GREEN）。

- [ ] **步骤 4：验证 + Commit**

运行：`npx vitest run tests/live.test.ts && npm test && npm run check && npm run build`

```bash
git add src/lib/live.ts tests/live.test.ts src/pages/InstancePage.vue
git commit -m "feat: 详情页 GPU 图表、磁盘耗尽预测与六档时间范围"
```

---

## 任务 12：主题清单扩充与全量验证

**文件：**
- 修改：`komari-theme.json`

- [ ] **步骤 1：komari-theme.json 追加 v2 配置项**

`configuration.data` 数组末尾追加（version 顶层改为 `"2.0.0"`）：

```json
      { "name": { "zh-CN": "首页功能", "en": "Home" }, "type": "title" },
      { "key": "ping_summary", "name": "卡片 Ping 摘要", "type": "switch", "default": true },
      { "key": "show_expiry_on_card", "name": "卡片到期预警", "type": "switch", "default": true },
      { "key": "ov_offline", "name": "总览格：离线数", "type": "switch", "default": false },
      { "key": "ov_highload", "name": "总览格：高负载数", "type": "switch", "default": false },
      { "key": "ov_expiring", "name": "总览格：即将到期", "type": "switch", "default": true },
      { "key": "ov_cost", "name": "总览格：月成本", "type": "switch", "default": true },
      { "name": { "zh-CN": "背景与动效", "en": "Background & Motion" }, "type": "title" },
      { "key": "bg_url_dark", "name": "暗色背景图 URL", "type": "string", "default": "", "help": "留空不使用" },
      { "key": "bg_url_light", "name": "亮色背景图 URL", "type": "string", "default": "" },
      { "key": "bg_blur", "name": "背景模糊 (px)", "type": "number", "default": 0 },
      { "key": "reduce_motion", "name": "减弱动画", "type": "switch", "default": false },
      { "name": { "zh-CN": "运维工具", "en": "Tools" }, "type": "title" },
      { "key": "enable_tools", "name": "小黑子工具箱", "type": "switch", "default": true, "help": "登录后可用：塌房预警/身价排行/全家福导出/厂牌战力图" }
```

- [ ] **步骤 2：校验 JSON 合法性 + 全量验证 + 打包**

运行：

```bash
node -e "JSON.parse(require('fs').readFileSync('komari-theme.json','utf8'));console.log('json ok')"
npm test && npm run check && npm run build && npm run pack
```

预期：测试全绿、类型无错、构建成功、zip 重新生成。

- [ ] **步骤 3：Commit**

```bash
git add komari-theme.json
git commit -m "feat: v2 主题配置项与 2.0.0 版本号"
```

---

## 自检记录

- **规格覆盖**：§2.1 到期预警 → 任务 1/7；§2.2 Ping 摘要 → 任务 5/7；§2.3 收藏 → 任务 5/7；§2.4 对比 → 任务 9；§2.5 总览扩展格 → 任务 6/8；§2.6 详情页增强 → 任务 1(gpu)/11；§2.7 搜索 → 任务 2/7；§2.8 背景 → 任务 4/6；§2.9 动画减弱 → 任务 4/6；§3 工具箱 → 任务 3/5(useMe)/10；§4.1 修复 → 任务 1(坤值/对数网速)/6(第三格/离线紧凑)；§4.2 动画 → 任务 6/7；§5 配置 → 任务 4/12；§6 文案 → 任务 4。
- **类型一致性**：LoadPoints 新增 gpu（任务 1）与 diskBytes（任务 11）在使用前定义；ThemeSettings 新字段与 komari-theme.json key 一致；CopyKey 新 key 双字典对称由 Record 类型强制。
- **占位符扫描**：无 TODO；UI 组件验证方式（check/test/build）已如实标注。

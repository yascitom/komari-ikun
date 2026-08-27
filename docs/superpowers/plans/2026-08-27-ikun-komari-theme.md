# iKun · 小黑子主题 实现计划

> **面向 AI 代理的工作者：** 必需子技能：使用 superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。

**目标：** 从零构建 Komari Monitor 的「iKun 小黑子」zip 主题包（Vue 3 SPA），含首页节点驾驶舱、节点详情图表页、重度玩梗文案体系、彩蛋与后台可配置项。

**架构：** Vite 构建的 Vue 3 SPA，通过 `/api/nodes` + WebSocket `/api/clients` + `/api/records/*` 获取数据；玩梗文案、格式换算、彩蛋判定等核心逻辑全部落在 `src/lib/` 纯函数模块中（可单测），Vue 组件保持薄壳。打包脚本产出含 `komari-theme.json` + `dist/` + `preview.png` 的 zip。

**技术栈：** Vue 3 + TypeScript + Vite 6 + Tailwind CSS v4（@tailwindcss/vite）+ vue-router 4 + ECharts 5 + Vitest 3；打包用 archiver。

**规格文档：** `docs/superpowers/specs/2026-08-27-ikun-komari-theme-design.md`（玩梗文案映射、视觉规范以此为准）

**通用约定：**

- 包管理器用 npm；Node 要求 `^20.19.0 || >=22.12.0`
- 所有 git 操作只 commit 到本地，**绝不 push**
- 每个任务的 commit 步骤必须全部通过后再进入下一任务
- 运行测试命令统一为 `npx vitest run <文件>`；全量测试 `npm test`
- 类型检查命令 `npm run check`（`vue-tsc --noEmit`）

---

## 文件结构

```
komari-theme.json                 # 主题清单（含 managed 动态配置）
index.html                        # Vite 入口，含 Komari 必需占位符
package.json / tsconfig.json / vite.config.ts / .gitignore
scripts/pack.mjs                  # 打 zip 包
scripts/preview.mjs               # 生成占位 preview.png（纯 Node，无依赖）
src/
  main.ts                         # 入口
  App.vue                         # 顶栏/页脚/横幅/彩蛋容器 + router-view
  style.css                       # Tailwind v4 + ikun 主题 token
  types/komari.ts                 # 全部 API 类型
  lib/
    api.ts                        # fetch 封装与全部 REST 端点
    format.ts                     # 字节/速率/百分比/uptime/坤换算/到期天数
    copy.ts                       # 玩梗/纯鹿人双文案字典 + t()
    easterEgg.ts                  # 印章轮换/鸡诞节/暗号/连点计数（纯函数）
    live.ts                       # 实时数据推导与图表点列转换（纯函数）
    eggState.ts                   # 彩蛋触发的模块级共享 ref
  composables/
    usePublicInfo.ts              # /api/public + theme_settings 解析
    useAppearance.ts              # 明暗主题应用与切换
    useNodes.ts                   # 节点列表
    useLiveData.ts                # WebSocket + 断线重连 + 轮询兜底
    useFilter.ts                  # 搜索词/厂牌/视图模式共享状态
    useLoadRecords.ts             # 负载历史
    usePingRecords.ts             # Ping 历史
  components/
    SiteHeader.vue / SiteFooter.vue / ErrorBanner.vue
    StatusBadge.vue / SkillBar.vue / OverviewBar.vue
    NodeCard.vue / NodeTable.vue / LineChart.vue / BasketballRain.vue
  pages/
    HomePage.vue / InstancePage.vue / NotFoundPage.vue
tests/                            # 与 src/lib 对应的 vitest 单测
```

---

## 任务 1：项目脚手架与构建合规

**文件：**
- 创建：`package.json`、`tsconfig.json`、`vite.config.ts`、`.gitignore`、`index.html`、`src/main.ts`、`src/App.vue`、`src/style.css`、`src/router.ts`、`src/pages/HomePage.vue`（占位）、`src/pages/InstancePage.vue`（占位）、`src/pages/NotFoundPage.vue`（占位）

- [ ] **步骤 1：写入配置文件**

`package.json`：

```json
{
  "name": "komari-theme-ikun",
  "private": true,
  "type": "module",
  "engines": { "node": "^20.19.0 || >=22.12.0" },
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "check": "vue-tsc --noEmit",
    "test": "vitest run",
    "pack": "npm run build && node scripts/preview.mjs && node scripts/pack.mjs",
    "preview": "vite preview"
  },
  "dependencies": {
    "echarts": "^5.6.0",
    "vue": "^3.5.13",
    "vue-router": "^4.5.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.7",
    "@types/node": "^22.15.0",
    "@vitejs/plugin-vue": "^5.2.3",
    "archiver": "^7.0.1",
    "tailwindcss": "^4.1.7",
    "typescript": "~5.8.3",
    "vite": "^6.3.5",
    "vitest": "^3.1.4",
    "vue-tsc": "^2.2.10"
  }
}
```

`vite.config.ts`：

```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss()],
  test: { environment: 'node' },
  server: {
    proxy: {
      '/api': {
        target: process.env.KOMARI_ORIGIN || 'http://localhost:25774',
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
```

`tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "jsx": "preserve",
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["vite/client", "node"],
    "noEmit": true
  },
  "include": ["src/**/*.ts", "src/**/*.vue", "tests/**/*.ts", "vite.config.ts"]
}
```

`.gitignore`：

```
node_modules/
dist/
*.zip
release/
```

`index.html`（注意：title 与 description 必须逐字保留，Komari 服务端按精确字符串替换）：

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Komari Monitor</title>
    <meta name="description" content="A simple server monitor tool." />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **步骤 2：写入样式与骨架代码**

`src/style.css`（ikun 设计 token，语义化变量映射进 Tailwind）：

```css
@import 'tailwindcss';

@theme inline {
  --color-bg: var(--bg);
  --color-card: var(--card);
  --color-ink: var(--ink);
  --color-mute: var(--mute);
  --color-accent: var(--accent);
  --color-line: var(--line);
}

:root,
[data-appearance='dark'] {
  --bg: #0e0e12;
  --card: #15151c;
  --ink: #ececf1;
  --mute: #9a9aa8;
  --accent: #ff7a29;
  --line: #26262f;
  color-scheme: dark;
}

[data-appearance='light'] {
  --bg: #f4f4f7;
  --card: #ffffff;
  --ink: #1a1a20;
  --mute: #6b6b78;
  --accent: #f5690b;
  --line: #e2e2e8;
  color-scheme: light;
}

body {
  background: var(--bg);
  color: var(--ink);
}

/* 背带裤条纹：卡片左侧双竖带 */
.overalls {
  position: relative;
  overflow: hidden;
}
.overalls::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 6px;
  background: repeating-linear-gradient(180deg, var(--accent) 0 10px, #1b1f2a 10px 20px);
}
```

`src/main.ts`：

```ts
import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import './style.css';

createApp(App).use(router).mount('#app');
```

`src/router.ts`：

```ts
import { createRouter, createWebHistory } from 'vue-router';
import HomePage from './pages/HomePage.vue';
import InstancePage from './pages/InstancePage.vue';
import NotFoundPage from './pages/NotFoundPage.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomePage },
    { path: '/instance/:uuid', component: InstancePage, props: true },
    { path: '/:pathMatch(.*)*', component: NotFoundPage },
  ],
});
```

`src/App.vue`（占位，任务 12 再补彩蛋容器）：

```vue
<template>
  <div class="min-h-screen">
    <router-view />
  </div>
</template>
```

三个页面占位内容统一如下（任务 9-12 替换）：

```vue
<template>
  <main class="p-4">占位</main>
</template>
```

- [ ] **步骤 3：安装依赖并构建**

运行：

```bash
npm install
npm run build
```

预期：`dist/index.html` 与 `dist/assets/` 生成成功。

- [ ] **步骤 4：验证 Komari 占位符在构建产物中原样保留**

运行：

```bash
grep -c '<title>Komari Monitor</title>' dist/index.html
grep -c 'A simple server monitor tool.' dist/index.html
```

预期：两条命令都输出 `1`。若为 `0`，关闭可能的 HTML 压缩后重试（Vite 6 默认不会破坏这两个字符串）。

- [ ] **步骤 5：Commit**

```bash
git add -A
git commit -m "chore: 项目脚手架（Vite + Vue3 + Tailwind v4），构建产物占位符合规"
```

---

## 任务 2：API 类型与 REST 客户端

**文件：**
- 创建：`src/types/komari.ts`、`src/lib/api.ts`
- 测试：`tests/api.test.ts`

- [ ] **步骤 1：编写失败的测试**

`tests/api.test.ts`：

```ts
import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchJson, getNodes, getLoadRecords, getPingRecords, getRecent } from '../src/lib/api';

const ok = (data: unknown) =>
  ({ ok: true, json: () => Promise.resolve({ status: 'success', message: '', data }) }) as Response;

afterEach(() => vi.unstubAllGlobals());

describe('api', () => {
  it('fetchJson 解包 data 字段', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok([{ uuid: 'a' }])));
    const data = await getNodes();
    expect(data).toEqual([{ uuid: 'a' }]);
    expect(fetch).toHaveBeenCalledWith('/api/nodes', undefined);
  });

  it('HTTP 错误抛出异常', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    await expect(fetchJson('/api/public')).rejects.toThrow('HTTP 500');
  });

  it('getLoadRecords 拼接查询参数', async () => {
    const mock = vi.fn().mockResolvedValue(ok({ count: 0, records: [] }));
    vi.stubGlobal('fetch', mock);
    await getLoadRecords('u1', 24);
    expect(mock).toHaveBeenCalledWith('/api/records/load?uuid=u1&hours=24', undefined);
  });

  it('getPingRecords / getRecent 路径正确', async () => {
    const mock = vi.fn().mockResolvedValue(ok(null));
    vi.stubGlobal('fetch', mock);
    await getPingRecords('u1', 4);
    await getRecent('u1');
    expect(mock).toHaveBeenNthCalledWith(1, '/api/records/ping?uuid=u1&hours=4', undefined);
    expect(mock).toHaveBeenNthCalledWith(2, '/api/recent/u1', undefined);
  });
});
```

- [ ] **步骤 2：运行测试验证失败**

运行：`npx vitest run tests/api.test.ts`
预期：FAIL，报错找不到 `../src/lib/api`

- [ ] **步骤 3：编写实现代码**

`src/types/komari.ts`：

```ts
export interface ApiResp<T> {
  status: string;
  message: string;
  data: T;
}

export interface NodeInfo {
  uuid: string;
  name: string;
  cpu_name: string;
  virtualization: string;
  arch: string;
  cpu_cores: number;
  os: string;
  kernel_version: string;
  gpu_name: string;
  region: string;
  mem_total: number;
  swap_total: number;
  disk_total: number;
  weight: number;
  price: number;
  billing_cycle: number;
  currency: string;
  expired_at: string | null;
  group: string;
  tags: string;
  hidden: boolean;
  created_at: string;
  updated_at: string;
}

export interface GpuDetail {
  name: string;
  memory_total: number;
  memory_used: number;
  utilization: number;
  temperature: number;
}

export interface LiveNodeData {
  cpu: { usage: number };
  ram: { total: number; used: number };
  swap: { total: number; used: number };
  load: { load1: number; load5: number; load15: number };
  disk: { total: number; used: number };
  network: { up: number; down: number; totalUp: number; totalDown: number };
  connections: { tcp: number; udp: number };
  uptime: number;
  process: number;
  message: string;
  updated_at: string;
  gpu?: { count: number; average_usage: number; detailed_info: GpuDetail[] };
}

export interface LivePayload {
  online: string[];
  data: Record<string, LiveNodeData>;
}

export interface WsMessage {
  status: string;
  data: LivePayload;
}

export interface PublicInfo {
  sitename: string;
  description: string;
  theme: string;
  theme_settings?: Record<string, unknown>;
  private_site?: boolean;
  record_enabled?: boolean;
}

export interface LoadRecord {
  client: string;
  time: string;
  cpu: number;
  ram: number;
  ram_total: number;
  swap: number;
  swap_total: number;
  load: number;
  temp: number;
  disk: number;
  disk_total: number;
  net_in: number;
  net_out: number;
  net_total_up: number;
  net_total_down: number;
  process: number;
  connections: number;
  connections_udp: number;
}

export interface LoadRecordsResp {
  count: number;
  records: LoadRecord[];
}

export interface PingRecord {
  task_id: number;
  time: string;
  value: number; // -1 表示丢包
  client: string;
}

export interface PingTaskInfo {
  id: number;
  name: string;
  type: string;
  interval: number;
  default_on: boolean;
  loss?: number;
  min?: number;
  max?: number;
  avg?: number;
  total?: number;
}

export interface PingRecordsResp {
  count: number;
  records: PingRecord[];
  tasks?: PingTaskInfo[];
}

export interface ThemeSettings {
  meme_mode: boolean;
  easter_egg: boolean;
  default_appearance: 'dark' | 'light' | 'system';
  card_density: 'compact' | 'comfortable' | 'large';
  banner_text: string;
  easter_egg_audio: string;
}
```

`src/lib/api.ts`：

```ts
import type {
  ApiResp,
  LoadRecordsResp,
  LiveNodeData,
  NodeInfo,
  PingRecordsResp,
  PublicInfo,
} from '../types/komari';

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(url, init);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const json = (await resp.json()) as ApiResp<T>;
  return json.data;
}

export const getPublicInfo = () => fetchJson<PublicInfo>('/api/public');
export const getNodes = () => fetchJson<NodeInfo[]>('/api/nodes');
export const getRecent = (uuid: string) => fetchJson<LiveNodeData[]>(`/api/recent/${uuid}`);
export const getLoadRecords = (uuid: string, hours: number) =>
  fetchJson<LoadRecordsResp>(`/api/records/load?uuid=${uuid}&hours=${hours}`);
export const getPingRecords = (uuid: string, hours: number) =>
  fetchJson<PingRecordsResp>(`/api/records/ping?uuid=${uuid}&hours=${hours}`);
```

- [ ] **步骤 4：运行测试验证通过**

运行：`npx vitest run tests/api.test.ts`
预期：4 passed

- [ ] **步骤 5：Commit**

```bash
git add src/types/komari.ts src/lib/api.ts tests/api.test.ts
git commit -m "feat: Komari API 类型定义与 REST 客户端"
```

---

## 任务 3：格式化工具（含坤换算）

**文件：**
- 创建：`src/lib/format.ts`
- 测试：`tests/format.test.ts`

- [ ] **步骤 1：编写失败的测试**

`tests/format.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import {
  formatBytes,
  formatSpeed,
  formatPercent,
  toKun,
  formatUptime,
  daysToExpiry,
} from '../src/lib/format';

describe('formatBytes', () => {
  it('基础换算（1024 进制）', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(479723520)).toBe('457.5 MB');
    expect(formatBytes(10524137472)).toBe('9.8 GB');
  });
});

describe('formatSpeed', () => {
  it('追加 /s', () => {
    expect(formatSpeed(1024)).toBe('1.0 KB/s');
  });
});

describe('formatPercent', () => {
  it('保留 1 位小数', () => {
    expect(formatPercent(42.04)).toBe('42.0%');
  });
});

describe('toKun', () => {
  it('1 坤 = 2.5', () => {
    expect(toKun(2.5)).toBe('1.0 坤');
    expect(toKun(100)).toBe('40.0 坤');
  });
});

describe('formatUptime', () => {
  it('不足 1 天显示小时', () => {
    expect(formatUptime(3600 * 5, true)).toBe('已稳定出道 5 小时');
    expect(formatUptime(3600 * 5, false)).toBe('运行 5 小时');
  });
  it('超过 1 天换算坤年（1 坤 ≈ 913 天）', () => {
    expect(formatUptime(365 * 86400, true)).toBe('已稳定出道 365 天（约 0.4 坤）');
    expect(formatUptime(365 * 86400, false)).toBe('运行 365 天');
  });
});

describe('daysToExpiry', () => {
  const now = new Date('2026-08-27T00:00:00Z');
  it('正常计算剩余天数（向上取整）', () => {
    expect(daysToExpiry('2026-09-06T00:00:00Z', now)).toBe(10);
  });
  it('null 返回 null', () => {
    expect(daysToExpiry(null, now)).toBeNull();
  });
  it('已过期返回负数', () => {
    expect(daysToExpiry('2026-08-26T00:00:00Z', now)).toBe(-1);
  });
});
```

- [ ] **步骤 2：运行测试验证失败**

运行：`npx vitest run tests/format.test.ts`
预期：FAIL，找不到 `../src/lib/format`

- [ ] **步骤 3：编写实现代码**

`src/lib/format.ts`：

```ts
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
  const days = Math.floor(seconds / 86400);
  if (days < 1) {
    const hours = Math.max(1, Math.floor(seconds / 3600));
    return meme ? `已稳定出道 ${hours} 小时` : `运行 ${hours} 小时`;
  }
  if (!meme) return `运行 ${days} 天`;
  return `已稳定出道 ${days} 天（约 ${(days / KUN_DAYS).toFixed(1)} 坤）`;
}

/** 剩余天数（向上取整）；null 表示未设置；已过期返回负数 */
export function daysToExpiry(expiredAt: string | null, now: Date): number | null {
  if (!expiredAt) return null;
  const end = new Date(expiredAt).getTime();
  if (Number.isNaN(end)) return null;
  return Math.ceil((end - now.getTime()) / 86400000);
}
```

- [ ] **步骤 4：运行测试验证通过**

运行：`npx vitest run tests/format.test.ts`
预期：全部 PASS

- [ ] **步骤 5：Commit**

```bash
git add src/lib/format.ts tests/format.test.ts
git commit -m "feat: 格式化工具与坤计量体系（1 坤 = 2.5）"
```

---

## 任务 4：玩梗文案系统

**文件：**
- 创建：`src/lib/copy.ts`
- 测试：`tests/copy.test.ts`

文案全表见规格文档 §5。实现采用双字典 + `t()` 取值 + `{var}` 插值。

- [ ] **步骤 1：编写失败的测试**

`tests/copy.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { t } from '../src/lib/copy';

describe('copy', () => {
  it('玩梗模式返回梗文案', () => {
    expect(t('statusOnline', true)).toBe('出道中');
    expect(t('statusOffline', true)).toBe('塌房了');
    expect(t('errorRetry', true)).toBe('再荔枝一次');
  });
  it('纯鹿人模式返回常规文案', () => {
    expect(t('statusOnline', false)).toBe('在线');
    expect(t('statusOffline', false)).toBe('离线');
    expect(t('errorRetry', false)).toBe('重试');
  });
  it('支持 {var} 插值', () => {
    expect(t('detailContract', true, { days: 10 })).toBe('合约还有 10 天到期');
    expect(t('detailContract', false, { days: 10 })).toBe('还有 10 天到期');
  });
  it('两种模式覆盖完全相同的 key', () => {
    // 通过各取一个边界 key 验证字典对称性在编译期由 Record 类型保证，运行时抽查
    expect(t('skillNet', true)).toContain('Rap');
    expect(t('skillNet', false)).toBe('网络');
  });
});
```

- [ ] **步骤 2：运行测试验证失败**

运行：`npx vitest run tests/copy.test.ts`
预期：FAIL，找不到 `../src/lib/copy`

- [ ] **步骤 3：编写实现代码**

`src/lib/copy.ts`：

```ts
const MEME = {
  siteTagline: '唱 · 跳 · Rap · 篮球',
  homeTitle: '训练营',
  overviewDebuted: '出道',
  overviewTrainees: '练习生',
  overviewTraffic: '累计人气',
  searchPlaceholder: '寻找练习生…',
  groupAll: '全部厂牌',
  statusOnline: '出道中',
  statusOffline: '塌房了',
  statusLoading: '练习中…',
  loadHigh: '你干嘛~哎呦',
  loadNormal: '厉不厉害你坤哥',
  loadingData: '练习时长两年半…',
  emptyChart: '暂无数据，鸡你太美',
  errorLoad: '挖什么金矿？！数据加载失败',
  errorRetry: '再荔枝一次',
  notFound: '你找的练习生已退赛',
  detailTitle: '练习生档案',
  detailBack: '返回训练营',
  detailContract: '合约还有 {days} 天到期',
  contractExpired: '合约已到期，鸡棚塌了',
  pingFast: '应援神速',
  pingLossy: '全程走音',
  footerMade: '小黑子荔枝出品',
  skillCpu: '篮球 · 运球强度',
  skillMem: '唱 · 嗓门占用',
  skillNet: 'Rap · 语速',
  skillDisk: '跳 · 舞步库存',
  skillCpuHigh: '球技炸裂',
  skillMemHigh: '高音拉满',
  skillNetHigh: '嘴速起飞',
  skillDiskHigh: '舞步塞满',
  login: '全民制作人',
  realtime: '正在演出',
  connections: '粉丝连线',
  processes: '节目单',
  pingTitle: '应援延迟',
  eggBanner: '鸡你太美',
  eggCourt: '开庭的时候记得带上你的浏览器',
  christmasBanner: '鸡诞节快乐 🐔',
} as const;

const PLAIN: Record<keyof typeof MEME, string> = {
  siteTagline: '',
  homeTitle: '节点总览',
  overviewDebuted: '在线',
  overviewTrainees: '节点',
  overviewTraffic: '总流量',
  searchPlaceholder: '搜索节点…',
  groupAll: '全部分组',
  statusOnline: '在线',
  statusOffline: '离线',
  statusLoading: '加载中…',
  loadHigh: '负载过高',
  loadNormal: '运行良好',
  loadingData: '加载中…',
  emptyChart: '暂无数据',
  errorLoad: '数据加载失败',
  errorRetry: '重试',
  notFound: '页面不存在',
  detailTitle: '节点详情',
  detailBack: '返回首页',
  detailContract: '还有 {days} 天到期',
  contractExpired: '已到期',
  pingFast: '延迟良好',
  pingLossy: '丢包严重',
  footerMade: 'iKun Theme',
  skillCpu: 'CPU',
  skillMem: '内存',
  skillNet: '网络',
  skillDisk: '磁盘',
  skillCpuHigh: 'CPU 占用过高',
  skillMemHigh: '内存不足',
  skillNetHigh: '网络繁忙',
  skillDiskHigh: '磁盘不足',
  login: '管理后台',
  realtime: '实时状态',
  connections: '连接数',
  processes: '进程数',
  pingTitle: 'Ping 延迟',
  eggBanner: '',
  eggCourt: '',
  christmasBanner: '',
};

export type CopyKey = keyof typeof MEME;

export function t(key: CopyKey, meme: boolean, vars: Record<string, string | number> = {}): string {
  let s: string = (meme ? MEME : PLAIN)[key];
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
```

- [ ] **步骤 4：运行测试验证通过**

运行：`npx vitest run tests/copy.test.ts`
预期：全部 PASS

- [ ] **步骤 5：Commit**

```bash
git add src/lib/copy.ts tests/copy.test.ts
git commit -m "feat: 玩梗/纯鹿人双文案系统"
```

---

## 任务 5：彩蛋纯逻辑

**文件：**
- 创建：`src/lib/easterEgg.ts`
- 测试：`tests/easterEgg.test.ts`

- [ ] **步骤 1：编写失败的测试**

`tests/easterEgg.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import {
  dailySeal,
  dayOfYear,
  isChickenChristmas,
  matchSecretCode,
  createClickCounter,
  OFFLINE_SEALS,
} from '../src/lib/easterEgg';

describe('dailySeal', () => {
  it('按年内天数确定性轮换', () => {
    const d = new Date(2026, 0, 1, 12);
    expect(dailySeal(d)).toBe(OFFLINE_SEALS[dayOfYear(d) % OFFLINE_SEALS.length]);
    expect(dailySeal(d)).toBe(dailySeal(new Date(2026, 0, 1, 23)));
  });
  it('首项是「已塌房」', () => {
    expect(OFFLINE_SEALS[0]).toBe('已塌房');
  });
});

describe('isChickenChristmas', () => {
  it('8 月 2 日是鸡诞节', () => {
    expect(isChickenChristmas(new Date('2026-08-02T00:00:00'))).toBe(true);
    expect(isChickenChristmas(new Date('2026-08-03T00:00:00'))).toBe(false);
  });
});

describe('matchSecretCode', () => {
  it('识别暗号（忽略大小写与首尾空格）', () => {
    expect(matchSecretCode('JiNiTaiMei')).toBe('jinitaimei');
    expect(matchSecretCode(' amagi ')).toBe('amagi');
    expect(matchSecretCode('hello')).toBeNull();
  });
});

describe('createClickCounter', () => {
  it('窗口期内连点达到阈值返回 true', () => {
    let now = 1000;
    const c = createClickCounter(() => now, 5, 2000);
    for (let i = 0; i < 4; i++) expect(c.click()).toBe(false);
    now = 2500;
    expect(c.click()).toBe(true);
  });
  it('超出窗口重新计数', () => {
    let now = 0;
    const c = createClickCounter(() => now, 5, 2000);
    for (let i = 0; i < 4; i++) expect(c.click()).toBe(false);
    now = 9999;
    expect(c.click()).toBe(false);
  });
});
```

- [ ] **步骤 2：运行测试验证失败**

运行：`npx vitest run tests/easterEgg.test.ts`
预期：FAIL，找不到 `../src/lib/easterEgg`

- [ ] **步骤 3：编写实现代码**

`src/lib/easterEgg.ts`：

```ts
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
```

- [ ] **步骤 4：运行测试验证通过**

运行：`npx vitest run tests/easterEgg.test.ts`
预期：全部 PASS

- [ ] **步骤 5：Commit**

```bash
git add src/lib/easterEgg.ts tests/easterEgg.test.ts
git commit -m "feat: 彩蛋纯逻辑（印章轮换/鸡诞节/暗号/连点计数）"
```

---

## 任务 6：实时数据推导与图表点列转换

**文件：**
- 创建：`src/lib/live.ts`
- 测试：`tests/live.test.ts`

- [ ] **步骤 1：编写失败的测试**

`tests/live.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import {
  deriveNodeStatus,
  loadLevel,
  pickLatestRecent,
  toLoadPoints,
  toPingSeries,
} from '../src/lib/live';
import type { LiveNodeData, LoadRecord, PingRecord } from '../src/types/komari';

const live = (updated: string): LiveNodeData => ({
  cpu: { usage: 1 },
  ram: { total: 1, used: 1 },
  swap: { total: 0, used: 0 },
  load: { load1: 0, load5: 0, load15: 0 },
  disk: { total: 1, used: 1 },
  network: { up: 0, down: 0, totalUp: 0, totalDown: 0 },
  connections: { tcp: 0, udp: 0 },
  uptime: 0,
  process: 0,
  message: '',
  updated_at: updated,
});

describe('deriveNodeStatus', () => {
  it('online 列表未就绪时为 loading', () => {
    expect(deriveNodeStatus(null, 'u1')).toBe('loading');
  });
  it('按 online 列表判定', () => {
    expect(deriveNodeStatus(['u1'], 'u1')).toBe('online');
    expect(deriveNodeStatus(['u1'], 'u2')).toBe('offline');
  });
});

describe('loadLevel', () => {
  it('CPU > 90 为高负载', () => {
    expect(loadLevel(91)).toBe('high');
    expect(loadLevel(90)).toBe('normal');
  });
});

describe('pickLatestRecent', () => {
  it('取 updated_at 最新的一条', () => {
    const arr = [live('2026-08-27T10:00:00Z'), live('2026-08-27T10:00:30Z')];
    expect(pickLatestRecent(arr)?.updated_at).toBe('2026-08-27T10:00:30Z');
  });
  it('空数组返回 null', () => {
    expect(pickLatestRecent([])).toBeNull();
  });
});

describe('toLoadPoints', () => {
  const rec: LoadRecord = {
    client: 'u1', time: '2026-08-27T10:00:00Z', cpu: 15.5,
    ram: 512, ram_total: 1024, swap: 0, swap_total: 0, load: 0.5, temp: 40,
    disk: 256, disk_total: 1024, net_in: 100, net_out: 200,
    net_total_up: 1000, net_total_down: 2000, process: 80, connections: 10, connections_udp: 2,
  };
  it('内存/磁盘换算为百分比', () => {
    const p = toLoadPoints([rec]);
    expect(p.times).toEqual(['2026-08-27T10:00:00Z']);
    expect(p.cpu).toEqual([15.5]);
    expect(p.ramPercent[0]).toBeCloseTo(50);
    expect(p.diskPercent[0]).toBeCloseTo(25);
    expect(p.netIn).toEqual([100]);
    expect(p.load).toEqual([0.5]);
  });
  it('总量为 0 时百分比为 0，不除零', () => {
    const p = toLoadPoints([{ ...rec, ram_total: 0, disk_total: 0 }]);
    expect(p.ramPercent).toEqual([0]);
    expect(p.diskPercent).toEqual([0]);
  });
});

describe('toPingSeries', () => {
  const records: PingRecord[] = [
    { task_id: 1, time: '2026-08-27T10:00:00Z', value: 25, client: 'u1' },
    { task_id: 1, time: '2026-08-27T10:00:30Z', value: -1, client: 'u1' },
    { task_id: 2, time: '2026-08-27T10:00:00Z', value: 120, client: 'u1' },
  ];
  it('按任务分组，-1 转为 null（断点表示丢包）', () => {
    const s = toPingSeries(records, [{ id: 1, name: '百度', type: 'icmp', interval: 30, default_on: true }]);
    expect(s).toHaveLength(2);
    expect(s[0].name).toBe('百度');
    expect(s[0].points[1][1]).toBeNull();
    expect(s[1].name).toBe('任务 2');
  });
});
```

- [ ] **步骤 2：运行测试验证失败**

运行：`npx vitest run tests/live.test.ts`
预期：FAIL，找不到 `../src/lib/live`

- [ ] **步骤 3：编写实现代码**

`src/lib/live.ts`：

```ts
import type { LiveNodeData, LoadRecord, PingRecord, PingTaskInfo } from '../types/komari';

export type NodeStatus = 'online' | 'offline' | 'loading';

export function deriveNodeStatus(online: string[] | null, uuid: string): NodeStatus {
  if (online === null) return 'loading';
  return online.includes(uuid) ? 'online' : 'offline';
}

export function loadLevel(cpuUsage: number): 'normal' | 'high' {
  return cpuUsage > 90 ? 'high' : 'normal';
}

export function pickLatestRecent(arr: LiveNodeData[]): LiveNodeData | null {
  if (arr.length === 0) return null;
  return arr.reduce((a, b) => (a.updated_at >= b.updated_at ? a : b));
}

export interface LoadPoints {
  times: string[];
  cpu: number[];
  ramPercent: number[];
  diskPercent: number[];
  netIn: number[];
  netOut: number[];
  load: number[];
}

export function toLoadPoints(records: LoadRecord[]): LoadPoints {
  const p: LoadPoints = { times: [], cpu: [], ramPercent: [], diskPercent: [], netIn: [], netOut: [], load: [] };
  for (const r of records) {
    p.times.push(r.time);
    p.cpu.push(r.cpu);
    p.ramPercent.push(r.ram_total > 0 ? (r.ram / r.ram_total) * 100 : 0);
    p.diskPercent.push(r.disk_total > 0 ? (r.disk / r.disk_total) * 100 : 0);
    p.netIn.push(r.net_in);
    p.netOut.push(r.net_out);
    p.load.push(r.load);
  }
  return p;
}

export interface PingSeries {
  name: string;
  points: [string, number | null][];
}

export function toPingSeries(records: PingRecord[], tasks: PingTaskInfo[]): PingSeries[] {
  const nameOf = new Map(tasks.map((t) => [t.id, t.name]));
  const byTask = new Map<number, [string, number | null][]>();
  for (const r of records) {
    const arr = byTask.get(r.task_id) ?? [];
    arr.push([r.time, r.value < 0 ? null : r.value]);
    byTask.set(r.task_id, arr);
  }
  return [...byTask.entries()]
    .sort(([a], [b]) => a - b)
    .map(([id, points]) => ({ name: nameOf.get(id) ?? `任务 ${id}`, points }));
}
```

注意：测试里 `points[1][1]` 为 `null`，实现把 `value < 0` 映射为 `null`（ECharts 断点）。

- [ ] **步骤 4：运行测试验证通过**

运行：`npx vitest run tests/live.test.ts`
预期：全部 PASS

- [ ] **步骤 5：Commit**

```bash
git add src/lib/live.ts tests/live.test.ts
git commit -m "feat: 实时数据推导与图表点列转换"
```

---

## 任务 7：主题设置解析与明暗外观

**文件：**
- 创建：`src/composables/usePublicInfo.ts`、`src/composables/useAppearance.ts`
- 测试：`tests/themeSettings.test.ts`

- [ ] **步骤 1：编写失败的测试**

`tests/themeSettings.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { parseThemeSettings, THEME_DEFAULTS } from '../src/composables/usePublicInfo';

describe('parseThemeSettings', () => {
  it('undefined/空对象返回全部默认值', () => {
    expect(parseThemeSettings(undefined)).toEqual(THEME_DEFAULTS);
    expect(parseThemeSettings({})).toEqual(THEME_DEFAULTS);
  });
  it('布尔与字符串布尔都接受', () => {
    expect(parseThemeSettings({ meme_mode: false }).meme_mode).toBe(false);
    expect(parseThemeSettings({ meme_mode: 'false' }).meme_mode).toBe(false);
    expect(parseThemeSettings({ meme_mode: 'true' }).meme_mode).toBe(true);
  });
  it('非法 select 值回退默认', () => {
    expect(parseThemeSettings({ default_appearance: 'neon' }).default_appearance).toBe('dark');
    expect(parseThemeSettings({ card_density: 'huge' }).card_density).toBe('comfortable');
  });
  it('字符串字段透传', () => {
    expect(parseThemeSettings({ banner_text: '鸡棚营业中' }).banner_text).toBe('鸡棚营业中');
  });
});
```

- [ ] **步骤 2：运行测试验证失败**

运行：`npx vitest run tests/themeSettings.test.ts`
预期：FAIL，找不到模块

- [ ] **步骤 3：编写实现代码**

`src/composables/usePublicInfo.ts`：

```ts
import { computed, ref } from 'vue';
import { getPublicInfo } from '../lib/api';
import type { PublicInfo, ThemeSettings } from '../types/komari';

export const THEME_DEFAULTS: ThemeSettings = {
  meme_mode: true,
  easter_egg: true,
  default_appearance: 'dark',
  card_density: 'comfortable',
  banner_text: '',
  easter_egg_audio: '',
};

function toBool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v;
  if (v === 'true') return true;
  if (v === 'false') return false;
  return fallback;
}

function toSelect<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

export function parseThemeSettings(raw: Record<string, unknown> | undefined): ThemeSettings {
  const r = raw ?? {};
  return {
    meme_mode: toBool(r.meme_mode, THEME_DEFAULTS.meme_mode),
    easter_egg: toBool(r.easter_egg, THEME_DEFAULTS.easter_egg),
    default_appearance: toSelect(r.default_appearance, ['dark', 'light', 'system'] as const, 'dark'),
    card_density: toSelect(r.card_density, ['compact', 'comfortable', 'large'] as const, 'comfortable'),
    banner_text: typeof r.banner_text === 'string' ? r.banner_text : '',
    easter_egg_audio: typeof r.easter_egg_audio === 'string' ? r.easter_egg_audio : '',
  };
}

// 模块级单例：App 启动时 load 一次
const info = ref<PublicInfo | null>(null);
const error = ref<string | null>(null);

export function usePublicInfo() {
  async function load() {
    error.value = null;
    try {
      info.value = await getPublicInfo();
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
    }
  }
  const settings = computed(() => parseThemeSettings(info.value?.theme_settings));
  return { info, error, load, settings };
}
```

`src/composables/useAppearance.ts`：

```ts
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

function toValidAppearance(v: string | null): Appearance | null {
  return v === 'dark' || v === 'light' || v === 'system' ? v : null;
}

/** App 启动时调用一次：localStorage 优先，其次主题配置的默认外观 */
export function useAppearance(settings: Ref<ThemeSettings>) {
  current.value = toValidAppearance(localStorage.getItem('appearance')) ?? settings.value.default_appearance;

  // 只应用，不落盘；持久化只发生在手动切换
  watch(current, (a) => apply(a));
  // 管理员后台改默认外观时，若用户未手动选择过则跟随
  watch(settings, (s) => {
    if (!localStorage.getItem('appearance')) current.value = s.default_appearance;
  });
  apply(current.value);

  function toggle() {
    const r = resolve(current.value);
    current.value = r === 'dark' ? 'light' : 'dark';
    localStorage.setItem('appearance', current.value);
  }
  return { current, toggle };
}
```

- [ ] **步骤 4：运行测试验证通过**

运行：`npx vitest run tests/themeSettings.test.ts`
预期：全部 PASS

- [ ] **步骤 5：Commit**

```bash
git add src/composables/usePublicInfo.ts src/composables/useAppearance.ts tests/themeSettings.test.ts
git commit -m "feat: 主题设置解析（纯鹿人模式兼容）与明暗外观"
```

---

## 任务 8：数据层 composables（节点 / 实时 / 筛选）

**文件：**
- 创建：`src/composables/useNodes.ts`、`src/composables/useLiveData.ts`、`src/composables/useFilter.ts`

这些组合式函数是薄壳：复杂逻辑已在任务 6 的纯函数里测过，本任务无单测，验证靠 `npm run check` + 任务 13 的真机联调。

- [ ] **步骤 1：实现 useNodes**

`src/composables/useNodes.ts`：

```ts
import { computed, ref } from 'vue';
import { getNodes } from '../lib/api';
import type { NodeInfo } from '../types/komari';

const nodes = ref<NodeInfo[]>([]);
const error = ref<string | null>(null);
const loaded = ref(false);

export function useNodes() {
  async function load() {
    error.value = null;
    try {
      nodes.value = (await getNodes()).slice().sort((a, b) => b.weight - a.weight);
      loaded.value = true;
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
    }
  }
  const groups = computed(() => [...new Set(nodes.value.map((n) => n.group).filter(Boolean))]);
  const byUuid = (uuid: string) => nodes.value.find((n) => n.uuid === uuid) ?? null;
  return { nodes, error, loaded, load, groups, byUuid };
}
```

- [ ] **步骤 2：实现 useLiveData（WebSocket + 重连 + 轮询兜底）**

`src/composables/useLiveData.ts`：

```ts
import { onUnmounted, ref } from 'vue';
import { getRecent } from '../lib/api';
import { pickLatestRecent } from '../lib/live';
import type { LiveNodeData, WsMessage } from '../types/komari';

const online = ref<string[] | null>(null); // null = 尚未拿到任何数据
const data = ref<Record<string, LiveNodeData>>({});
const connected = ref(false);

let ws: WebSocket | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let started = false;

function wsUrl(): string {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${location.host}/api/clients`;
}

function applyPayload(payload: { online: string[]; data: Record<string, LiveNodeData> }) {
  online.value = payload.online;
  Object.assign(data.value, payload.data);
}

/** WS 断开期间用 /api/recent 轮询全部节点 */
function startPolling(uuids: () => string[]) {
  if (pollTimer) return;
  pollTimer = setInterval(async () => {
    for (const uuid of uuids()) {
      try {
        const latest = pickLatestRecent(await getRecent(uuid));
        if (latest) {
          data.value[uuid] = latest;
          if (online.value && !online.value.includes(uuid)) online.value = [...online.value, uuid];
        }
      } catch {
        /* 单节点失败忽略，下一轮再说 */
      }
    }
  }, 5000);
}

function stopPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}

export function useLiveData(getUuids: () => string[]) {
  function connect() {
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
    ws = new WebSocket(wsUrl());
    ws.onopen = () => {
      connected.value = true;
      stopPolling();
      ws!.send('get');
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data as string) as WsMessage;
        if (msg.status === 'success') applyPayload(msg.data);
      } catch {
        /* 忽略坏包 */
      }
    };
    ws.onclose = () => {
      connected.value = false;
      startPolling(getUuids);
      retryTimer = setTimeout(connect, 3000);
    };
    ws.onerror = () => ws?.close();
  }

  function start() {
    if (started) return;
    started = true;
    connect();
  }

  onUnmounted(() => {
    // 单例服务：组件卸载不断连，App 常驻
  });

  return { online, data, connected, start };
}
```

- [ ] **步骤 3：实现 useFilter（顶栏与首页共享的筛选状态）**

`src/composables/useFilter.ts`：

```ts
import { ref, watch } from 'vue';

export type ViewMode = 'card' | 'list';

const search = ref('');
const group = ref(''); // '' = 全部厂牌
const view = ref<ViewMode>((localStorage.getItem('ikun_view') as ViewMode) || 'card');

watch(view, (v) => localStorage.setItem('ikun_view', v));

export function useFilter() {
  return { search, group, view };
}
```

- [ ] **步骤 4：类型检查 + 全量测试**

运行：`npm run check && npm test`
预期：类型检查无错误，已有测试全部 PASS

- [ ] **步骤 5：Commit**

```bash
git add src/composables/useNodes.ts src/composables/useLiveData.ts src/composables/useFilter.ts
git commit -m "feat: 数据层 composables（节点/实时 WS 与轮询兜底/筛选）"
```

---

## 任务 9：基础组件（徽标 / 技能条 / 错误条 / 顶栏 / 页脚）

**文件：**
- 创建：`src/components/StatusBadge.vue`、`src/components/SkillBar.vue`、`src/components/ErrorBanner.vue`、`src/components/SiteHeader.vue`、`src/components/SiteFooter.vue`、`src/lib/eggState.ts`

UI 组件无单测；验证靠 `npm run check` + 任务 13 联调。

- [ ] **步骤 1：彩蛋共享状态**

`src/lib/eggState.ts`：

```ts
import { ref } from 'vue';

/** 置 true 触发篮球雨彩蛋（App 监听） */
export const eggTrigger = ref(false);
/** 置 true 触发 logo 铁山靠动画 */
export const shakeTrigger = ref(false);
```

- [ ] **步骤 2：StatusBadge.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import type { NodeStatus } from '../lib/live';

const props = defineProps<{ status: NodeStatus; meme: boolean }>();

const label = computed(() =>
  props.status === 'online'
    ? t('statusOnline', props.meme)
    : props.status === 'offline'
      ? t('statusOffline', props.meme)
      : t('statusLoading', props.meme),
);
const dotClass = computed(() =>
  props.status === 'online' ? 'bg-green-500' : props.status === 'offline' ? 'bg-red-500' : 'bg-zinc-500 animate-pulse',
);
</script>

<template>
  <span class="inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-xs text-mute">
    <i class="h-2 w-2 rounded-full" :class="dotClass" />{{ label }}
  </span>
</template>
```

- [ ] **步骤 3：SkillBar.vue（才艺进度条，含坤值 tooltip 与高占用文案）**

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { formatPercent, toKun } from '../lib/format';

const props = defineProps<{
  icon: string;
  label: string;
  percent: number; // 0-100
  detail: string;
  highText: string; // percent > 90 时替换 detail 显示
}>();

const high = computed(() => props.percent > 90);
const width = computed(() => `${Math.min(100, Math.max(0, props.percent)).toFixed(1)}%`);
const tooltip = computed(() => `${formatPercent(props.percent)} ≈ ${toKun(props.percent)}`);
</script>

<template>
  <div class="flex items-center gap-2 text-xs" :title="tooltip">
    <span class="w-4 shrink-0 text-center">{{ icon }}</span>
    <span class="w-24 shrink-0 truncate text-mute">{{ label }}</span>
    <span class="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-line">
      <span
        class="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
        :class="high ? 'bg-red-500' : 'bg-accent'"
        :style="{ width }"
      />
    </span>
    <span class="w-28 shrink-0 truncate text-right" :class="high ? 'text-red-400' : 'text-mute'">
      {{ high ? highText : detail }}
    </span>
  </div>
</template>
```

- [ ] **步骤 4：ErrorBanner.vue**

```vue
<script setup lang="ts">
defineProps<{ message: string; retryText: string }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <div class="flex items-center justify-between gap-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-400">
    <span class="truncate">{{ message }}</span>
    <button class="shrink-0 rounded border border-red-500/60 px-2 py-0.5 hover:bg-red-500/20" @click="$emit('retry')">
      {{ retryText }}
    </button>
  </div>
</template>
```

- [ ] **步骤 5：SiteHeader.vue（logo 连点彩蛋 + 暗号检测 + 筛选控件）**

```vue
<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { t } from '../lib/copy';
import { createClickCounter, matchSecretCode } from '../lib/easterEgg';
import { eggTrigger, shakeTrigger } from '../lib/eggState';
import { useFilter } from '../composables/useFilter';

const props = defineProps<{
  sitename: string;
  meme: boolean;
  eggEnabled: boolean;
  groups: string[];
  appearance: 'dark' | 'light' | 'system';
}>();
const emit = defineEmits<{ toggleAppearance: [] }>();

const router = useRouter();
const { search, group, view } = useFilter();
const counter = createClickCounter(() => Date.now());

const placeholder = computed(() => t('searchPlaceholder', props.meme));
const viewIcon = computed(() => (view.value === 'card' ? '☰' : '▦'));

function onLogoClick() {
  if (props.eggEnabled && counter.click()) eggTrigger.value = true;
}

watch(search, (v) => {
  if (props.eggEnabled && matchSecretCode(v)) {
    shakeTrigger.value = true;
    search.value = '';
    setTimeout(() => (shakeTrigger.value = false), 1600);
  }
});
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-line bg-bg/80 backdrop-blur">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
      <button
        class="flex items-center gap-2 text-lg font-bold select-none"
        :class="{ 'animate-tsk': shakeTrigger }"
        title="坤"
        @click="onLogoClick(); router.push('/')"
      >
        <span class="text-2xl">🏀</span>
        <span>{{ sitename }}</span>
      </button>
      <span v-if="meme" class="hidden text-xs text-mute sm:inline">{{ t('siteTagline', true) }}</span>

      <input
        v-model="search"
        :placeholder="placeholder"
        class="min-w-0 flex-1 rounded-lg border border-line bg-card px-3 py-1.5 text-sm outline-none focus:border-accent"
      />
      <select v-model="group" class="rounded-lg border border-line bg-card px-2 py-1.5 text-sm">
        <option value="">{{ t('groupAll', meme) }}</option>
        <option v-for="g in groups" :key="g" :value="g">{{ g }}</option>
      </select>
      <button class="rounded-lg border border-line bg-card px-2 py-1.5 text-sm" title="卡片/列表" @click="view = view === 'card' ? 'list' : 'card'">
        {{ viewIcon }}
      </button>
      <button class="rounded-lg border border-line bg-card px-2 py-1.5 text-sm" title="明暗切换" @click="emit('toggleAppearance')">
        {{ appearance === 'light' ? '🌞' : '🌙' }}
      </button>
      <a href="/admin" class="rounded-lg border border-line bg-card px-2 py-1.5 text-sm hover:border-accent">
        {{ t('login', meme) }}
      </a>
    </div>
  </header>
</template>
```

- [ ] **步骤 6：SiteFooter.vue（必须保留 Powered by Komari Monitor.）**

```vue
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
```

- [ ] **步骤 7：登记铁山靠动画 CSS**

在 `src/style.css` 末尾追加：

```css
/* 铁山靠：logo 摇头晃肩 */
@keyframes tsk {
  0%, 100% { transform: rotate(0) translateX(0); }
  20% { transform: rotate(-8deg) translateX(-2px); }
  40% { transform: rotate(6deg) translateX(2px); }
  60% { transform: rotate(-6deg) translateX(-2px); }
  80% { transform: rotate(8deg) translateX(2px); }
}
.animate-tsk {
  animation: tsk 0.4s ease-in-out 4;
}
```

- [ ] **步骤 8：类型检查 + 构建**

运行：`npm run check && npm run build`
预期：无类型错误，构建成功

- [ ] **步骤 9：Commit**

```bash
git add src/components src/lib/eggState.ts src/style.css
git commit -m "feat: 基础组件（徽标/技能条/错误条/顶栏/页脚）与铁山靠动画"
```

---

## 任务 10：首页（总览条 / 节点卡 / 列表 / 筛选）

**文件：**
- 创建：`src/components/OverviewBar.vue`、`src/components/NodeCard.vue`、`src/components/NodeTable.vue`
- 修改：`src/pages/HomePage.vue`

- [ ] **步骤 1：OverviewBar.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import { formatBytes } from '../lib/format';

const props = defineProps<{ total: number; online: number; trafficBytes: number; meme: boolean }>();
const traffic = computed(() => formatBytes(props.trafficBytes));
</script>

<template>
  <section class="grid grid-cols-3 gap-3">
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold text-accent">{{ online }}<span class="text-sm text-mute"> / {{ total }}</span></div>
      <div class="text-xs text-mute">{{ t('overviewDebuted', meme) }} / {{ t('overviewTrainees', meme) }}</div>
    </div>
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold">{{ traffic }}</div>
      <div class="text-xs text-mute">{{ t('overviewTraffic', meme) }}</div>
    </div>
    <div class="overalls rounded-xl bg-card p-4 pl-5">
      <div class="text-2xl font-bold">{{ online === total && total > 0 ? '💯' : '🏀' }}</div>
      <div class="text-xs text-mute">{{ online === total && total > 0 ? t('loadNormal', meme) : t('loadingData', meme) }}</div>
    </div>
  </section>
</template>
```

- [ ] **步骤 2：NodeCard.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../lib/copy';
import { formatBytes, formatSpeed, formatUptime } from '../lib/format';
import type { NodeStatus } from '../lib/live';
import type { LiveNodeData, NodeInfo } from '../types/komari';
import StatusBadge from './StatusBadge.vue';
import SkillBar from './SkillBar.vue';

const props = defineProps<{
  node: NodeInfo;
  live?: LiveNodeData;
  status: NodeStatus;
  meme: boolean;
  seal: string;
}>();

const pct = (used: number, total: number) => (total > 0 ? (used / total) * 100 : 0);

const cpu = computed(() => props.live?.cpu.usage ?? 0);
const memPct = computed(() => (props.live ? pct(props.live.ram.used, props.live.ram.total) : 0));
const diskPct = computed(() => (props.live ? pct(props.live.disk.used, props.live.disk.total) : 0));
const netPct = computed(() => (props.live ? Math.min(100, ((props.live.network.up + props.live.network.down) / 104857600) * 100) : 0));
const netDetail = computed(() =>
  props.live ? `↑${formatSpeed(props.live.network.up)} ↓${formatSpeed(props.live.network.down)}` : '-',
);
const memDetail = computed(() =>
  props.live ? `${formatBytes(props.live.ram.used)}/${formatBytes(props.live.ram.total)}` : '-',
);
const diskDetail = computed(() =>
  props.live ? `${formatBytes(props.live.disk.used)}/${formatBytes(props.live.disk.total)}` : '-',
);
const cpuDetail = computed(() => (props.live ? `${props.live.cpu.usage.toFixed(1)}%` : '-'));
const offline = computed(() => props.status === 'offline');
</script>

<template>
  <router-link
    :to="`/instance/${node.uuid}`"
    class="overalls block rounded-xl bg-card p-4 pl-5 transition hover:border-accent border border-line"
    :class="{ 'opacity-60 grayscale': offline }"
  >
    <div class="mb-3 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="truncate font-bold">{{ node.region }} {{ node.name }}</div>
        <div class="truncate text-xs text-mute">{{ node.os }} · {{ node.cpu_cores }}C</div>
      </div>
      <StatusBadge :status="status" :meme="meme" />
    </div>

    <div v-if="offline" class="py-4 text-center">
      <span class="inline-block -rotate-12 rounded border-2 border-red-500 px-3 py-1 text-lg font-bold text-red-500">
        {{ seal }}
      </span>
    </div>

    <div v-else class="flex flex-col gap-2">
      <SkillBar icon="🏀" :label="t('skillCpu', meme)" :percent="cpu" :detail="cpuDetail" :high-text="t('skillCpuHigh', meme)" />
      <SkillBar icon="🎤" :label="t('skillMem', meme)" :percent="memPct" :detail="memDetail" :high-text="t('skillMemHigh', meme)" />
      <SkillBar icon="🎧" :label="t('skillNet', meme)" :percent="netPct" :detail="netDetail" :high-text="t('skillNetHigh', meme)" />
      <SkillBar icon="💃" :label="t('skillDisk', meme)" :percent="diskPct" :detail="diskDetail" :high-text="t('skillDiskHigh', meme)" />
      <div class="mt-1 flex items-center justify-between text-xs text-mute">
        <span>{{ live ? formatUptime(live.uptime, meme) : t('statusLoading', meme) }}</span>
        <span v-if="live && cpu > 90" class="text-red-400">{{ t('loadHigh', meme) }}</span>
      </div>
    </div>
  </router-link>
</template>
```

- [ ] **步骤 3：NodeTable.vue（列表视图）**

```vue
<script setup lang="ts">
import { t } from '../lib/copy';
import { formatSpeed, formatUptime } from '../lib/format';
import type { NodeStatus } from '../lib/live';
import type { LiveNodeData, NodeInfo } from '../types/komari';
import StatusBadge from './StatusBadge.vue';

defineProps<{
  nodes: NodeInfo[];
  liveMap: Record<string, LiveNodeData>;
  statusOf: (uuid: string) => NodeStatus;
  meme: boolean;
}>();
</script>

<template>
  <div class="overflow-x-auto rounded-xl border border-line">
    <table class="w-full min-w-[720px] text-sm">
      <thead class="bg-card text-left text-xs text-mute">
        <tr>
          <th class="px-3 py-2">{{ t('overviewTrainees', meme) }}</th>
          <th class="px-3 py-2">状态</th>
          <th class="px-3 py-2">{{ t('skillCpu', meme) }}</th>
          <th class="px-3 py-2">{{ t('skillMem', meme) }}</th>
          <th class="px-3 py-2">{{ t('skillNet', meme) }}</th>
          <th class="px-3 py-2">{{ t('skillDisk', meme) }}</th>
          <th class="px-3 py-2">Uptime</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="n in nodes"
          :key="n.uuid"
          class="cursor-pointer border-t border-line hover:bg-card"
          :class="{ 'opacity-60 grayscale': statusOf(n.uuid) === 'offline' }"
          @click="$router.push(`/instance/${n.uuid}`)"
        >
          <td class="px-3 py-2 font-medium">{{ n.region }} {{ n.name }}</td>
          <td class="px-3 py-2"><StatusBadge :status="statusOf(n.uuid)" :meme="meme" /></td>
          <td class="px-3 py-2">{{ liveMap[n.uuid]?.cpu.usage.toFixed(1) ?? '-' }}%</td>
          <td class="px-3 py-2">
            {{ liveMap[n.uuid] && liveMap[n.uuid].ram.total > 0 ? ((liveMap[n.uuid].ram.used / liveMap[n.uuid].ram.total) * 100).toFixed(1) : '-' }}%
          </td>
          <td class="px-3 py-2">
            <template v-if="liveMap[n.uuid]">↑{{ formatSpeed(liveMap[n.uuid].network.up) }} ↓{{ formatSpeed(liveMap[n.uuid].network.down) }}</template>
            <template v-else>-</template>
          </td>
          <td class="px-3 py-2">
            {{ liveMap[n.uuid] && liveMap[n.uuid].disk.total > 0 ? ((liveMap[n.uuid].disk.used / liveMap[n.uuid].disk.total) * 100).toFixed(1) : '-' }}%
          </td>
          <td class="px-3 py-2 text-mute">{{ liveMap[n.uuid] ? formatUptime(liveMap[n.uuid].uptime, meme) : '-' }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
```

- [ ] **步骤 4：HomePage.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { useNodes } from '../composables/useNodes';
import { useLiveData } from '../composables/useLiveData';
import { useFilter } from '../composables/useFilter';
import { usePublicInfo } from '../composables/usePublicInfo';
import { deriveNodeStatus } from '../lib/live';
import { dailySeal } from '../lib/easterEgg';
import OverviewBar from '../components/OverviewBar.vue';
import NodeCard from '../components/NodeCard.vue';
import NodeTable from '../components/NodeTable.vue';

const { nodes, load: loadNodes } = useNodes();
const { settings } = usePublicInfo();
const { online, data: liveMap } = useLiveData(() => nodes.value.map((n) => n.uuid));
const { search, group, view } = useFilter();

const meme = computed(() => settings.value.meme_mode);
const seal = computed(() => dailySeal(new Date()));

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return nodes.value.filter((n) => {
    if (group.value && n.group !== group.value) return false;
    if (!q) return true;
    return [n.name, n.region, n.cpu_name, n.group].some((s) => s.toLowerCase().includes(q));
  });
});

const onlineCount = computed(() => filtered.value.filter((n) => online.value?.includes(n.uuid)).length);
const trafficTotal = computed(() =>
  filtered.value.reduce((sum, n) => {
    const l = liveMap.value[n.uuid];
    return sum + (l ? l.network.totalUp + l.network.totalDown : 0);
  }, 0),
);
const statusOf = (uuid: string) => deriveNodeStatus(online.value, uuid);

const densityClass = computed(
  () => ({ compact: 'gap-2', comfortable: 'gap-4', large: 'gap-6' })[settings.value.card_density],
);

if (nodes.value.length === 0) loadNodes();
</script>

<template>
  <main class="mx-auto flex max-w-6xl flex-col gap-4 p-4">
    <div v-if="settings.banner_text" class="rounded-xl border border-accent/50 bg-accent/10 px-4 py-2 text-sm">
      {{ settings.banner_text }}
    </div>
    <OverviewBar :total="filtered.length" :online="onlineCount" :traffic-bytes="trafficTotal" :meme="meme" />

    <div v-if="view === 'card'" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" :class="densityClass">
      <NodeCard
        v-for="n in filtered"
        :key="n.uuid"
        :node="n"
        :live="liveMap[n.uuid]"
        :status="statusOf(n.uuid)"
        :meme="meme"
        :seal="seal"
      />
    </div>
    <NodeTable v-else :nodes="filtered" :live-map="liveMap" :status-of="statusOf" :meme="meme" />
  </main>
</template>
```

- [ ] **步骤 5：类型检查 + 构建**

运行：`npm run check && npm run build`
预期：无类型错误，构建成功

- [ ] **步骤 6：Commit**

```bash
git add src/components/OverviewBar.vue src/components/NodeCard.vue src/components/NodeTable.vue src/pages/HomePage.vue
git commit -m "feat: 首页训练营（总览/节点卡/列表/筛选）"
```

---

## 任务 11：详情页（练习生档案 + 历史图表 + Ping 图表）

**文件：**
- 创建：`src/composables/useLoadRecords.ts`、`src/composables/usePingRecords.ts`、`src/components/LineChart.vue`
- 修改：`src/pages/InstancePage.vue`

- [ ] **步骤 1：历史数据 composables**

`src/composables/useLoadRecords.ts`：

```ts
import { ref, watch, type Ref } from 'vue';
import { getLoadRecords } from '../lib/api';
import { toLoadPoints, type LoadPoints } from '../lib/live';

export function useLoadRecords(uuid: Readonly<Ref<string>>, hours: Ref<number>) {
  const points = ref<LoadPoints | null>(null);
  const error = ref<string | null>(null);
  const loading = ref(false);

  async function load() {
    loading.value = true;
    error.value = null;
    try {
      const resp = await getLoadRecords(uuid.value, hours.value);
      points.value = toLoadPoints(resp.records ?? []);
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
      points.value = null;
    } finally {
      loading.value = false;
    }
  }

  watch([uuid, hours], load, { immediate: true });
  return { points, error, loading, reload: load };
}
```

`src/composables/usePingRecords.ts`：

```ts
import { ref, watch, type Ref } from 'vue';
import { getPingRecords } from '../lib/api';
import { toPingSeries, type PingSeries } from '../lib/live';

export function usePingRecords(uuid: Readonly<Ref<string>>, hours: Ref<number>) {
  const series = ref<PingSeries[]>([]);
  const error = ref<string | null>(null);
  const loading = ref(false);

  async function load() {
    loading.value = true;
    error.value = null;
    try {
      const resp = await getPingRecords(uuid.value, hours.value);
      series.value = toPingSeries(resp.records ?? [], resp.tasks ?? []);
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
      series.value = [];
    } finally {
      loading.value = false;
    }
  }

  watch([uuid, hours], load, { immediate: true });
  return { series, error, loading, reload: load };
}
```

- [ ] **步骤 2：LineChart.vue（ECharts 封装）**

```vue
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts/core';
import { LineChart as ELineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { t } from '../lib/copy';

echarts.use([ELineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

const props = defineProps<{
  title: string;
  categories: string[];
  series: { name: string; data: (number | null)[] }[];
  meme: boolean;
  percent?: boolean;
}>();

const el = ref<HTMLDivElement | null>(null);
let chart: echarts.ECharts | null = null;
let ro: ResizeObserver | null = null;

function render() {
  if (!chart) return;
  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: props.series.length > 1 ? { textStyle: { color: '#9a9aa8' }, top: 0 } : undefined,
    grid: { left: 44, right: 12, top: props.series.length > 1 ? 28 : 12, bottom: 24 },
    xAxis: {
      type: 'time',
      axisLabel: { color: '#9a9aa8' },
      axisLine: { lineStyle: { color: '#3a3a44' } },
    },
    yAxis: {
      type: 'value',
      max: props.percent ? 100 : undefined,
      axisLabel: { color: '#9a9aa8', formatter: props.percent ? '{value}%' : '{value}' },
      splitLine: { lineStyle: { color: '#26262f' } },
    },
    series: props.series.map((s, i) => ({
      name: s.name,
      type: 'line',
      showSymbol: false,
      connectNulls: false,
      smooth: true,
      data: props.categories.map((time, idx) => [time, s.data[idx] ?? null]),
      lineStyle: { width: 2, color: i === 0 ? '#ff7a29' : undefined },
      areaStyle: i === 0 ? { opacity: 0.12, color: '#ff7a29' } : undefined,
    })),
  });
}

onMounted(() => {
  chart = echarts.init(el.value!);
  render();
  ro = new ResizeObserver(() => chart?.resize());
  ro.observe(el.value!);
});
watch(() => [props.categories, props.series], render, { deep: true });
onBeforeUnmount(() => {
  ro?.disconnect();
  chart?.dispose();
});
</script>

<template>
  <div class="rounded-xl border border-line bg-card p-3">
    <div class="mb-1 text-sm font-medium">{{ title }}</div>
    <div v-if="categories.length === 0" class="flex h-48 items-center justify-center text-sm text-mute">
      {{ t('emptyChart', meme) }}
    </div>
    <div v-else ref="el" class="h-48 w-full" />
  </div>
</template>
```

- [ ] **步骤 3：InstancePage.vue**

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useNodes } from '../composables/useNodes';
import { useLiveData } from '../composables/useLiveData';
import { useLoadRecords } from '../composables/useLoadRecords';
import { usePingRecords } from '../composables/usePingRecords';
import { usePublicInfo } from '../composables/usePublicInfo';
import { t } from '../lib/copy';
import { daysToExpiry, formatUptime } from '../lib/format';
import StatusBadge from '../components/StatusBadge.vue';
import SkillBar from '../components/SkillBar.vue';
import ErrorBanner from '../components/ErrorBanner.vue';
import LineChart from '../components/LineChart.vue';
import { deriveNodeStatus } from '../lib/live';
import { formatBytes, formatSpeed } from '../lib/format';

const props = defineProps<{ uuid: string }>();

const { byUuid, nodes, load: loadNodes } = useNodes();
const { online, data: liveMap } = useLiveData(() => [props.uuid]);
const { settings } = usePublicInfo();

const uuidRef = computed(() => props.uuid);
const hours = ref(4);
const { points, error: loadErr, reload } = useLoadRecords(uuidRef, hours);
const { series: pingSeries, error: pingErr, reload: reloadPing } = usePingRecords(uuidRef, hours);

const meme = computed(() => settings.value.meme_mode);
const node = computed(() => byUuid(props.uuid));
const live = computed(() => liveMap.value[props.uuid]);
const status = computed(() => deriveNodeStatus(online.value, props.uuid));

if (nodes.value.length === 0) loadNodes();

const pct = (used: number, total: number) => (total > 0 ? (used / total) * 100 : 0);
const expiryDays = computed(() => daysToExpiry(node.value?.expired_at ?? null, new Date()));

const hourOptions = [
  { label: '4h', value: 4 },
  { label: '24h', value: 24 },
  { label: '7d', value: 168 },
];

const loadCharts = computed(() => {
  if (!points.value) return [];
  const p = points.value;
  return [
    { title: `${t('skillCpu', meme.value)} / Load`, percent: true, series: [{ name: 'CPU %', data: p.cpu }, { name: 'Load', data: p.load }] },
    { title: t('skillMem', meme.value), percent: true, series: [{ name: 'RAM %', data: p.ramPercent }] },
    { title: t('skillDisk', meme.value), percent: true, series: [{ name: 'Disk %', data: p.diskPercent }] },
    { title: t('skillNet', meme.value), percent: false, series: [{ name: '↓ B/s', data: p.netIn }, { name: '↑ B/s', data: p.netOut }] },
  ];
});

const pingChartSeries = computed(() =>
  pingSeries.value.map((s) => ({ name: s.name, data: s.points.map(([, v]) => v) })),
);
const pingCategories = computed(() => pingSeries.value[0]?.points.map(([time]) => time) ?? []);
</script>

<template>
  <main class="mx-auto flex max-w-6xl flex-col gap-4 p-4">
    <router-link to="/" class="text-sm text-mute hover:text-accent">← {{ t('detailBack', meme) }}</router-link>

    <ErrorBanner v-if="loadErr" :message="t('errorLoad', meme)" :retry-text="t('errorRetry', meme)" @retry="reload" />

    <section v-if="node" class="overalls rounded-xl border border-line bg-card p-4 pl-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h1 class="text-xl font-bold">{{ node.region }} {{ node.name }}</h1>
        <StatusBadge :status="status" :meme="meme" />
      </div>
      <p class="mt-1 text-sm text-mute">
        {{ t('detailTitle', meme) }} · {{ node.os }} · {{ node.kernel_version }} · {{ node.arch }}
        · {{ node.cpu_name }} ({{ node.cpu_cores }}C) · {{ formatBytes(node.mem_total) }} / {{ formatBytes(node.disk_total) }}
      </p>
      <p v-if="expiryDays !== null" class="mt-1 text-sm" :class="expiryDays <= 5 ? 'text-red-400' : 'text-mute'">
        {{ expiryDays < 0 ? t('contractExpired', meme) : t('detailContract', meme, { days: expiryDays }) }}
      </p>
    </section>

    <section v-if="live" class="rounded-xl border border-line bg-card p-4">
      <h2 class="mb-3 text-sm font-medium">{{ t('realtime', meme) }}</h2>
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <SkillBar icon="🏀" :label="t('skillCpu', meme)" :percent="live.cpu.usage" :detail="`${live.cpu.usage.toFixed(1)}%`" :high-text="t('skillCpuHigh', meme)" />
        <SkillBar icon="🎤" :label="t('skillMem', meme)" :percent="pct(live.ram.used, live.ram.total)" :detail="`${formatBytes(live.ram.used)}/${formatBytes(live.ram.total)}`" :high-text="t('skillMemHigh', meme)" />
        <SkillBar icon="🎧" :label="t('skillNet', meme)" :percent="Math.min(100, ((live.network.up + live.network.down) / 104857600) * 100)" :detail="`↑${formatSpeed(live.network.up)} ↓${formatSpeed(live.network.down)}`" :high-text="t('skillNetHigh', meme)" />
        <SkillBar icon="💃" :label="t('skillDisk', meme)" :percent="pct(live.disk.used, live.disk.total)" :detail="`${formatBytes(live.disk.used)}/${formatBytes(live.disk.total)}`" :high-text="t('skillDiskHigh', meme)" />
      </div>
      <p class="mt-3 text-xs text-mute">
        {{ formatUptime(live.uptime, meme) }} · {{ t('connections', meme) }} TCP {{ live.connections.tcp }} / UDP {{ live.connections.udp }}
        · {{ t('processes', meme) }} {{ live.process }}
      </p>
    </section>

    <div class="flex gap-2">
      <button
        v-for="o in hourOptions"
        :key="o.value"
        class="rounded-lg border px-3 py-1 text-sm"
        :class="hours === o.value ? 'border-accent text-accent' : 'border-line text-mute'"
        @click="hours = o.value"
      >
        {{ o.label }}
      </button>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <LineChart
        v-for="c in loadCharts"
        :key="c.title"
        :title="c.title"
        :categories="points?.times ?? []"
        :series="c.series"
        :percent="c.percent"
        :meme="meme"
      />
      <LineChart
        :title="t('pingTitle', meme)"
        :categories="pingCategories"
        :series="pingChartSeries"
        :meme="meme"
      />
    </div>
    <ErrorBanner v-if="pingErr" :message="t('errorLoad', meme)" :retry-text="t('errorRetry', meme)" @retry="reloadPing" />
  </main>
</template>
```

- [ ] **步骤 4：类型检查 + 构建**

运行：`npm run check && npm run build`
预期：无类型错误，构建成功

- [ ] **步骤 5：Commit**

```bash
git add src/composables/useLoadRecords.ts src/composables/usePingRecords.ts src/components/LineChart.vue src/pages/InstancePage.vue
git commit -m "feat: 练习生档案详情页与负载/Ping 历史图表"
```

---

## 任务 12：App 装配（顶栏/页脚/彩蛋容器/鸡诞节横幅）与 404 页

**文件：**
- 创建：`src/components/BasketballRain.vue`
- 修改：`src/App.vue`、`src/pages/NotFoundPage.vue`

- [ ] **步骤 1：BasketballRain.vue（篮球雨 + 弹幕横幅 + 可选音频）**

```vue
<script setup lang="ts">
import { onMounted } from 'vue';
import { t } from '../lib/copy';

const props = defineProps<{ meme: boolean; audioUrl: string }>();
const emit = defineEmits<{ done: [] }>();

const balls = Array.from({ length: 30 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 10) * 0.25,
  size: 20 + ((i * 13) % 28),
  duration: 2.5 + (i % 5) * 0.4,
}));

onMounted(() => {
  if (props.audioUrl) new Audio(props.audioUrl).play().catch(() => {});
  setTimeout(() => emit('done'), 5000);
});
</script>

<template>
  <div class="pointer-events-none fixed inset-0 z-50 overflow-hidden">
    <span
      v-for="(b, i) in balls"
      :key="i"
      class="absolute -top-10 animate-basket-fall"
      :style="{ left: `${b.left}%`, animationDelay: `${b.delay}s`, animationDuration: `${b.duration}s`, fontSize: `${b.size}px` }"
      >🏀</span
    >
    <div class="absolute left-1/2 top-1/3 -translate-x-1/2 text-center">
      <div class="whitespace-nowrap text-4xl font-black text-accent drop-shadow-lg">{{ meme ? t('eggBanner', true) : '🏀' }}</div>
      <div v-if="meme" class="mt-2 text-sm text-mute">{{ t('eggCourt', true) }}</div>
    </div>
  </div>
</template>
```

- [ ] **步骤 2：篮球雨动画 CSS**

在 `src/style.css` 末尾追加：

```css
@keyframes basket-fall {
  0% { transform: translateY(-10vh) rotate(0deg); }
  100% { transform: translateY(115vh) rotate(720deg); }
}
.animate-basket-fall {
  animation-name: basket-fall;
  animation-timing-function: linear;
  animation-fill-mode: both;
}
```

- [ ] **步骤 3：App.vue（完整装配）**

```vue
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import SiteHeader from './components/SiteHeader.vue';
import SiteFooter from './components/SiteFooter.vue';
import ErrorBanner from './components/ErrorBanner.vue';
import BasketballRain from './components/BasketballRain.vue';
import { usePublicInfo } from './composables/usePublicInfo';
import { useAppearance } from './composables/useAppearance';
import { useNodes } from './composables/useNodes';
import { useLiveData } from './composables/useLiveData';
import { t } from './lib/copy';
import { isChickenChristmas } from './lib/easterEgg';
import { eggTrigger } from './lib/eggState';

const { info, error, load, settings } = usePublicInfo();
const { current, toggle } = useAppearance(settings);
const { nodes, load: loadNodes } = useNodes();
const live = useLiveData(() => nodes.value.map((n) => n.uuid));

const meme = computed(() => settings.value.meme_mode);
const christmas = computed(() => settings.value.easter_egg && isChickenChristmas(new Date()));
const showRain = ref(false);

onMounted(async () => {
  await Promise.allSettled([load(), loadNodes()]);
  live.start();
});

watch(eggTrigger, (v) => {
  if (!v) return;
  eggTrigger.value = false;
  if (settings.value.easter_egg) showRain.value = true;
});
</script>

<template>
  <div class="min-h-screen bg-bg text-ink">
    <div v-if="christmas" class="bg-accent px-4 py-1 text-center text-sm font-bold text-white">
      🎂 {{ t('christmasBanner', true) }} 🎈
    </div>

    <SiteHeader
      :sitename="info?.sitename ?? 'Komari'"
      :meme="meme"
      :egg-enabled="settings.easter_egg"
      :groups="[]"
      :appearance="current"
      @toggle-appearance="toggle"
    />

    <div class="mx-auto max-w-6xl px-4 pt-4">
      <ErrorBanner v-if="error" :message="t('errorLoad', meme)" :retry-text="t('errorRetry', meme)" @retry="load" />
    </div>

    <router-view />
    <SiteFooter :meme="meme" />
    <BasketballRain v-if="showRain" :meme="meme" :audio-url="settings.easter_egg_audio" @done="showRain = false" />
  </div>
</template>
```

注意：`SiteHeader` 的 `groups` 这里传了 `[]`——顶栏分组下拉需要真实分组数据。把 App.vue 中该处改为从 `useNodes()` 取：

```vue
<script setup lang="ts">
// ……在既有 import 后追加 computed
const headerGroups = computed(() => [...new Set(nodes.value.map((n) => n.group).filter(Boolean))]);
</script>
```

并把模板里 `:groups="[]"` 改为 `:groups="headerGroups"`。

- [ ] **步骤 4：NotFoundPage.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { usePublicInfo } from '../composables/usePublicInfo';
import { t } from '../lib/copy';

const { settings } = usePublicInfo();
const meme = computed(() => settings.value.meme_mode);
</script>

<template>
  <main class="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-4 text-center">
    <div class="text-6xl">🏀</div>
    <p class="text-xl font-bold">404 · {{ t('notFound', meme) }}</p>
    <router-link to="/" class="rounded-lg border border-line bg-card px-4 py-2 text-sm hover:border-accent">
      {{ t('detailBack', meme) }}
    </router-link>
  </main>
</template>
```

- [ ] **步骤 5：类型检查 + 构建**

运行：`npm run check && npm run build`
预期：无类型错误，构建成功

- [ ] **步骤 6：Commit**

```bash
git add src/App.vue src/pages/NotFoundPage.vue src/components/BasketballRain.vue src/style.css
git commit -m "feat: App 装配与篮球雨/鸡诞节彩蛋、404 页"
```

---

## 任务 13：主题清单、打包脚本与最终验证

**文件：**
- 创建：`komari-theme.json`、`scripts/pack.mjs`、`scripts/preview.mjs`

- [ ] **步骤 1：komari-theme.json（含 managed 动态配置）**

```json
{
  "name": { "zh-CN": "iKun · 小黑子", "en": "iKun Theme" },
  "short": "iKun",
  "description": {
    "zh-CN": "ikun 小黑子专属主题：唱、跳、rap、篮球，一样不落",
    "en": "An iKun-themed Komari theme"
  },
  "version": "1.0.0",
  "author": "ikun520",
  "url": "https://github.com/yascitom/komari-ikun",
  "preview": "preview.png",
  "configuration": {
    "type": "managed",
    "name": { "zh-CN": "iKun 主题设置", "en": "iKun Settings" },
    "data": [
      { "name": { "zh-CN": "玩梗设置", "en": "Meme" }, "type": "title" },
      {
        "key": "meme_mode",
        "name": "玩梗文案",
        "type": "switch",
        "default": true,
        "help": "关闭后进入纯鹿人模式，恢复常规监控术语"
      },
      {
        "key": "easter_egg",
        "name": "彩蛋",
        "type": "switch",
        "default": true,
        "help": "篮球雨、鸡诞节、隐藏暗号等彩蛋总开关"
      },
      { "name": { "zh-CN": "外观", "en": "Appearance" }, "type": "title" },
      {
        "key": "default_appearance",
        "name": "默认外观",
        "type": "select",
        "options": "dark,light,system",
        "default": "dark",
        "help": "用户在页面手动切换后以其选择为准"
      },
      {
        "key": "card_density",
        "name": "卡片密度",
        "type": "select",
        "options": "compact,comfortable,large",
        "default": "comfortable"
      },
      { "name": { "zh-CN": "自定义", "en": "Custom" }, "type": "title" },
      { "key": "banner_text", "name": "首页横幅文本", "type": "string", "default": "", "help": "留空不显示" },
      {
        "key": "easter_egg_audio",
        "name": "彩蛋音频 URL",
        "type": "string",
        "default": "",
        "help": "触发篮球雨时播放，留空无声；注意版权"
      }
    ]
  }
}
```

- [ ] **步骤 2：preview.mjs（纯 Node 生成占位 PNG，无第三方依赖）**

`scripts/preview.mjs`：

```js
// 生成 1200x630 占位预览图：深色底 + 篮球橙横带 + 背带裤双条纹
import fs from 'node:fs';
import zlib from 'node:zlib';

const W = 1200;
const H = 630;

function px(x, y) {
  if (y >= 290 && y < 340) return [255, 122, 41]; // 篮球橙横带
  if ((x >= 80 && x < 100) || (x >= 130 && x < 150)) return [27, 31, 42]; // 背带裤条纹
  if (y >= H - 20) return [185, 185, 199]; // 中分银灰底线
  return [14, 14, 18]; // 深色底
}

const raw = Buffer.alloc((W * 3 + 1) * H);
let o = 0;
for (let y = 0; y < H; y++) {
  raw[o++] = 0; // filter: none
  for (let x = 0; x < W; x++) {
    const [r, g, b] = px(x, y);
    raw[o++] = r;
    raw[o++] = g;
    raw[o++] = b;
  }
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type RGB

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

fs.writeFileSync('preview.png', png);
console.log('preview.png written', png.length, 'bytes');
```

- [ ] **步骤 3：pack.mjs（打包 zip）**

```js
// 打包 komari-theme-iKun.zip：komari-theme.json + preview.png + dist/
import fs from 'node:fs';
import archiver from 'archiver';

if (!fs.existsSync('dist/index.html')) {
  console.error('dist/index.html 不存在，先运行 npm run build');
  process.exit(1);
}
const html = fs.readFileSync('dist/index.html', 'utf8');
if (!html.includes('<title>Komari Monitor</title>') || !html.includes('A simple server monitor tool.')) {
  console.error('dist/index.html 缺少 Komari 必需占位符，拒绝打包');
  process.exit(1);
}
if (!fs.existsSync('preview.png')) {
  console.error('preview.png 不存在，先运行 node scripts/preview.mjs');
  process.exit(1);
}

const output = fs.createWriteStream('komari-theme-iKun.zip');
const archive = archiver('zip', { zlib: { level: 9 } });

output.on('close', () => console.log(`komari-theme-iKun.zip written: ${archive.pointer()} bytes`));
archive.on('error', (err) => {
  throw err;
});

archive.pipe(output);
archive.file('komari-theme.json', { name: 'komari-theme.json' });
archive.file('preview.png', { name: 'preview.png' });
archive.directory('dist/', 'dist');
await archive.finalize();
```

- [ ] **步骤 4：打包并验证 zip 结构**

运行：

```bash
npm run pack
node -e "const {execSync}=require('child_process');console.log(execSync('python -c \"import zipfile;[print(n) for n in zipfile.ZipFile(\'komari-theme-iKun.zip\').namelist()[:6]]\"').toString())" 2>/dev/null || unzip -l komari-theme-iKun.zip | head -20
```

预期：zip 根目录含 `komari-theme.json`、`preview.png`、`dist/index.html`、`dist/assets/...`

- [ ] **步骤 5：全量最终验证**

运行：

```bash
npm test && npm run check && npm run build
```

预期：测试全绿、类型无错、构建成功。

- [ ] **步骤 6：真机联调（如本机有 Komari 实例）**

```bash
KOMARI_ORIGIN=http://你的komari地址:25774 npm run dev
```

浏览器打开 dev 地址核对：首页节点卡实时刷新、详情页图表出数、离线印章、彩蛋触发、明暗切换。没有实例则跳过，由用户部署后验证。

- [ ] **步骤 7：Commit**

```bash
git add komari-theme.json scripts/pack.mjs scripts/preview.mjs preview.png
git commit -m "feat: 主题清单、占位预览图与 zip 打包脚本"
```

---

## 自检记录

- **规格覆盖**：§4 页面 → 任务 10/11/12；§5 文案与视觉 → 任务 4/9/10；§5.4 坤换算 → 任务 3；§6 彩蛋 → 任务 5/12；§7 动态配置 → 任务 7/13；§8 数据层 → 任务 2/6/8/11；§9 打包 → 任务 13；§3 合规（占位符、页脚、路由避让）→ 任务 1/9/13 验证步骤。
- **类型一致性**：`NodeStatus`、`LiveNodeData`、`LoadPoints`、`PingSeries`、`ThemeSettings`、`CopyKey` 在使用处与定义处一致；`t()` 的 key 均在 MEME/PLAIN 双字典中对称定义。
- **占位符扫描**：无 TODO/待定；UI 组件的验证方式（check + 联调）已如实标注，非假装有单测。

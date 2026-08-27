# iKun · 小黑子主题 — Komari 主题设计规格

日期：2026-08-27
状态：已获用户确认

## 1. 项目定位

为 Komari Monitor 开发一款从零构建的「iKun 小黑子」主题（zip 主题包，非独立部署应用）。
风格：重度玩梗的 ikun/小黑子文化主题，视觉全面 ikun 化，同时保持完整可用的监控功能。
功能完成度对标参考项目 [komari-theme-Glassmorphism](https://github.com/sanrokamlan-prog/komari-theme-Glassmorphism) 的核心监控体验（首页驾驶舱 + 节点详情 + 图表 + 主题后台配置），但不照搬其高级运维工具。

### 元信息

- `short`: `iKun`（唯一标识，符合官方命名规则）
- `name`: `{ "zh-CN": "iKun · 小黑子", "en": "iKun Theme" }`
- `description`: `{ "zh-CN": "ikun 小黑子专属主题：唱、跳、rap、篮球，一样不落", "en": "An iKun-themed Komari theme" }`
- 页脚必须保留 `Powered by Komari Monitor.`（官方硬性要求），后接 "小黑子荔枝出品"

## 2. 技术栈

- Vue 3 + TypeScript + Vite
- Tailwind CSS v4
- vue-router（SPA：`/` 与 `/instance/:uuid`）
- ECharts（按需引入）用于历史图表
- 构建产出：`dist/` + `komari-theme.json` + `preview.png`，打包脚本生成 `komari-theme-iKun.zip`

选择理由：与 Glassmorphism、Mochi 等主流 Komari 主题同栈，数据层与图表封装有成熟先例；Tailwind 便于实现 ikun 视觉元素。

## 3. Komari 主题合规要求

- zip 根目录包含 `komari-theme.json` 与 `dist/`
- `dist/index.html` 严格保留以下占位符，供服务端替换：
  - `<title>Komari Monitor</title>`
  - `<meta name="description" content="A simple server monitor tool." />`
- 不占用 `/admin`、`/terminal` 路由（系统内置界面）
- 兼容 localStorage 字段：`appearance`（light/dark/system）、`language`
- 主题资源引用可用 `/themes/iKun/` 前缀映射到主题根目录

## 4. 页面结构

### 4.1 首页 `/`

- 顶栏：篮球 logo + 站点名（读 `/api/public` 的 sitename）、搜索框、厂牌（分组）筛选、卡片/列表切换、明暗切换、全民制作人（登录入口链接 `/admin`）
- 总览条：「出道 x / 练习生 y」、累计人气（总流量）
- 节点卡片网格：实时 CPU / 内存 / 网络 / 磁盘（四才艺映射，见 5.2）、状态徽标、地区旗、系统信息
- 离线节点卡片置灰 + 「已塌房」印章（印章文案按日轮换空耳动物签，见 6.4）
- 页脚

### 4.2 详情页 `/instance/:uuid`

- 练习生档案：硬件信息卡（CPU 型号、核心数、系统、内核、架构、虚拟化）
- 实时状态面板（WebSocket 数据）
- 负载历史图表（ECharts）：CPU / 内存 / 磁盘 / 网络 / 负载，支持 4h / 24h / 7d 时间范围切换
- Ping 延迟 / 丢包图表：多任务分色展示
- 返回训练营（返回首页）

## 5. ikun 视觉与文案体系

### 5.1 视觉规范

- 默认暗色主题（小黑子属性），提供明暗两套，遵循 localStorage `appearance`
- 主色：中分银灰渐变；强调色：篮球橙；装饰：背带裤深蓝黑条纹
- 元素：卡片左侧背带裤双条纹、篮球纹理背景点缀、简笔画篮球 + 中分头 logo

### 5.2 唱跳 rap 篮球 · 四指标映射

| 指标 | 映射 | 高占用文案 |
|---|---|---|
| CPU | 🏀 篮球（运球强度） | 球技炸裂 |
| 内存 | 🎤 唱（嗓门占用） | 高音拉满 |
| 网络 | 🎧 Rap（语速） | 嘴速起飞 |
| 磁盘 | 💃 跳（舞步库存） | 舞步塞满 |

### 5.3 核心状态映射

- 节点 = 练习生；分组 = 厂牌；首页 = 训练营
- 在线 = 出道中；离线 = 塌房了
- 负载正常 = 「厉不厉害你坤哥」；负载 > 90% = 「你干嘛~哎呦」
- 搜索占位符 = 「寻找练习生…」；详情页标题 = 「练习生档案」
- 到期提醒 = 「合约还有 x 天到期」
- Ping 延迟低 = 应援神速；丢包率高 = 全程走音
- 加载中 = 「练习时长两年半…」

### 5.4 一坤 = 2.5 计量体系

- uptime 除显示天数外自动换算坤年（1 坤 = 2.5 年）：「已稳定出道 365 天（约 0.4 坤）」
- 进度条 tooltip 附带坤值换算（数值 ÷ 2.5）

### 5.5 谐音黑话库（按场景投放）

- 加载失败 = 「挖什么金矿？！」（哇什么情况）+ 重试按钮「再荔枝一次」（理智）
- 接口报错 toast = 「蒸乌鱼，数据没拿到」（真无语）
- 无数据图表 = 「暂无数据，鸡你太美」
- 数据异常飙高 = 「臻果粉！」（真过分）
- 404 页 = 「你找的练习生已退赛」

### 5.6 纯鹿人模式

后台主题设置可关闭玩梗文案，全部恢复常规监控术语（节点、在线、离线等），彩蛋同时停用。

## 6. 彩蛋

1. **连点 logo 5 次**：全屏篮球雨 + 「鸡你太美」弹幕横幅 + 「开庭的时候记得带上你的浏览器」
2. **鸡诞节**：8 月 2 日当天自动切换生日皮肤（彩带 + 气球 + 顶部横幅「鸡诞节快乐 🐔」）
3. **隐藏暗号**：搜索框输入 `jinitaimei` 或 `amagi` 触发铁山靠动画
4. **空耳动物签**：离线节点印章按日轮换「纯鹿人路过」「梅狸猫围观」「珍德士尼鸭」等
5. 所有彩蛋可在后台主题设置一键关闭；不内置音频文件（避免版权问题），管理员可自填音频 URL

## 7. 主题配置（komari-theme.json managed configuration）

| key | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `meme_mode` | switch | true | 玩梗文案开关（关闭 = 纯鹿人模式） |
| `easter_egg` | switch | true | 彩蛋总开关 |
| `default_appearance` | select | dark | 默认外观：dark / light / system |
| `card_density` | select | comfortable | 首页卡片密度：compact / comfortable / large |
| `banner_text` | string | "" | 首页顶部自定义横幅文本 |
| `easter_egg_audio` | string | "" | 彩蛋音频 URL（留空则无声） |

前端通过 `/api/public` 的 `theme_settings` 读取。

## 8. 数据层

- `usePublicInfo`：GET `/api/public`（站点信息 + theme_settings）
- `useNodes`：GET `/api/nodes`（节点列表）
- `useLiveData`：WebSocket `/api/clients`（连接后发送 `get`），断线自动重连；WS 不可用时降级为定时轮询 `/api/recent/{uuid}`
- `useLoadRecords`：GET `/api/records/load`（负载历史，hours 参数支持 4/24/168）
- `usePingRecords`：GET `/api/records/ping` + GET `/api/task/ping`（Ping 历史与任务列表）

### 错误处理

- 各请求独立初始化（Promise.allSettled 风格），单项失败不拖垮整页
- 接口失败显示统一错误条 + 重试按钮（玩梗文案见 5.5），不白屏
- WebSocket 断开自动重连并降级轮询，恢复后切回

## 9. 构建与发布

- `npm run build` 产出 `dist/`
- 打包脚本 `scripts/pack.mjs`：拷贝 `komari-theme.json` + `preview.png` + `dist/` 生成 `komari-theme-iKun.zip`
- `preview.png` 首版用脚本生成的占位预览图，后续替换真实截图

## 10. 验证

- `npm run build` 成功，zip 结构符合官方要求
- dev server 通过代理连真实 Komari 实例验证首页与详情页
- 核对 `index.html` 占位符未被构建工具破坏
- 页脚保留 `Powered by Komari Monitor.`

## 11. 不做的事（YAGNI）

- v1 不做拓扑分析、费用计算、访客审计、地图/地球、快照导出等高级运维工具
- 不内嵌管理后台
- 不内置音频/视频版权素材

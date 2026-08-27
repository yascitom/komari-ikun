# iKun 小黑子主题 v2 设计规格（第一期+第二期+UI 优化）

日期：2026-08-27
状态：已获用户确认范围
前置：v1 规格 `2026-08-27-ikun-komari-theme-design.md`（已完成并发布 v1.0.0）

## 1. 范围

在 v1 基础上增加参考项目 Glassmorphism 的核心功能（第一、二期），并做一轮 UI/动画优化。
第三期（地球/地图、色觉辅助）不在本次范围。

## 2. 第一期 · 核心体验增强

### 2.1 到期预警
- 统一规则：剩余 ≤5 天红色、6–10 天黄色、>10 天默认色；已过期红色「合约已到期，鸡棚塌了」
- NodeCard 增加到期行（仅设置了 expired_at 时显示）；详情页沿用同规则

### 2.2 首页 Ping 摘要
- NodeCard 底部加 PingMini：默认首个公开 Ping 任务的最近 20 次丢包格（绿/红）+ 平均延迟
- 数据源 `GET /api/records/ping?uuid=&hours=1`；懒加载（IntersectionObserver 进入视口才请求），结果缓存 60s
- 无 Ping 任务时不渲染该区域
- 配置开关 `ping_summary`（默认 true）

### 2.3 收藏节点
- localStorage `ikun_favorites`（uuid 数组）；NodeCard 右上角 ★ 切换
- 顶栏「★ 收藏」筛选开关，只看收藏

### 2.4 节点横向对比
- 卡片选择模式：顶栏「对比」按钮进入选择态，点选 2–4 台后打开 ComparePanel
- 对比字段：状态、CPU、内存、磁盘、网速、累计流量、uptime、价格/周期
- 价格为 -1 显示「免费」，0/未设置显示「-」

### 2.5 总览扩展格
- OverviewBar 在现有 3 格后追加可选格：离线数、高负载数（CPU>90）、即将到期（≤10 天）、月成本（price>0 且 billing_cycle>0 → price/cycle*30，按 currency 分组取第一组）
- 配置开关：`ov_offline`、`ov_highload`（默认 false），`ov_expiring`、`ov_cost`（默认 true）

### 2.6 详情页增强
- GPU 图：历史记录 `gpu` 字段（GET /api/records/load 扁平字段），有非零数据时渲染「GPU %」图表
- 磁盘耗尽预测：`predictDiskFull(records)` 对 disk 用量做最小二乘线性回归，斜率 > 0 时估算「按当前增速约 x 天后塞满」，否则显示「稳如老狗」；斜率无意义（R² 过低或数据点 < 10）时不显示
- 时间范围扩为 1h / 4h / 12h / 24h / 3d / 7d 六档（hours = 1/4/12/24/72/168）

### 2.7 搜索增强
- `matchNode(node, query)`：name/region/cpu_name/group/os/tags 小写包含；支持 `*` 通配（`hk*三号`）
- 替换 HomePage 现有过滤逻辑

### 2.8 自定义背景
- 配置：`bg_url_dark`、`bg_url_light`（string，留空不用）、`bg_blur`（number px，默认 0）
- body 背景图 + 半透明遮罩（暗色 rgba(14,14,18,.82)，亮色 rgba(244,244,247,.85)），保证可读性

### 2.9 动画减弱
- 配置 `reduce_motion`（默认 false）：开启后根元素加 `.reduce-motion` 类，CSS 关闭全部动画与过渡

## 3. 第二期 · 运维工具

入口：顶栏「🧰 工具」（meme 文案「小黑子工具箱」）。需要登录态（`GET /api/me` 的 logged_in），未登录点击提示「制作人请先登录」。
配置总开关 `enable_tools`（默认 true）。

### 3.1 健康摘要「塌房预警」
- `computeHealth(nodes, liveMap, online)` 聚合异常：离线、CPU>90、内存>90、磁盘>90、即将到期 ≤10 天
- 按异常数降序输出排行，面板列出每项异常及节点

### 3.2 性价比排行「身价排行」
- `computeValue(nodes)`：仅取 price>0 且 billing_cycle>0；指标 = 每周期价格 / (cpu_cores + mem_total/GB)，升序
- 免费（price=-1）单独列示

### 3.3 快照导出「全家福导出」
- JSON / CSV 导出当前节点 + 实时数据（登录后可用）
- CSV 公式注入防护：以 `= + - @ |` 开头的单元格前加 `'`

### 3.4 厂牌矩阵「厂牌战力图」
- 按 group 聚合：每组显示 总数/在线数 + 每节点状态色块（绿/红/灰）
- 无分组节点归入「未分班」

## 4. UI/动画优化

### 4.1 修复 v1 已知毛病
- OverviewBar 第三格语义：全部在线 → 「厉不厉害你坤哥 💯」；有离线 → 「x 台塌房」；无节点 → 「暂无练习生」
- 离线卡片紧凑化（印章区域减小留白）
- Rap·语速条改对数刻度：`netPercent(bytesPerSec)` = `log10(1+bps)/log10(1+1e9)*100`（1GB/s 满格）
- uptime 坤值 < 0.1 时显示「不足 0.1 坤」替代「0.0 坤」

### 4.2 动画
- 卡片入场 stagger fade-up（每卡延迟 30ms，仅首次渲染）
- 路由过渡：淡入淡出 150ms
- 总览数字 count-up（300ms）
- 骨架屏：节点未加载时显示卡片骨架
- 卡片 hover 抬升 2px + accent 描边过渡
- SkillBar 填充条加高光流动动画（reduce_motion 时关闭）

## 5. 新增主题配置（managed，追加到既有配置）

| key | 类型 | 默认 | 说明 |
|---|---|---|---|
| `ping_summary` | switch | true | 首页卡片 Ping 摘要 |
| `show_expiry_on_card` | switch | true | 卡片到期预警 |
| `ov_offline` | switch | false | 总览格：离线数 |
| `ov_highload` | switch | false | 总览格：高负载数 |
| `ov_expiring` | switch | true | 总览格：即将到期 |
| `ov_cost` | switch | true | 总览格：月成本 |
| `bg_url_dark` | string | "" | 暗色背景图 URL |
| `bg_url_light` | string | "" | 亮色背景图 URL |
| `bg_blur` | number | 0 | 背景模糊 px |
| `reduce_motion` | switch | false | 动画减弱 |
| `enable_tools` | switch | true | 运维工具箱入口 |

前端 `parseThemeSettings` 同步扩展；所有新 key 缺失时回退默认（向后兼容 v1 配置）。

## 6. 文案新增（meme / plain 双字典）

- tools: 小黑子工具箱 / 工具
- toolsNeedLogin: 制作人请先登录 / 请先登录
- healthTitle: 塌房预警 / 健康摘要
- valueTitle: 身价排行 / 性价比
- exportTitle: 全家福导出 / 快照导出
- matrixTitle: 厂牌战力图 / 分组矩阵
- compareTitle: 练习生 PK / 节点对比
- favoriteOnly: 只看收藏 / 收藏
- diskFull: 按当前增速约 {days} 天后塞满 / 预计 {days} 天后写满
- diskStable: 稳如老狗 / 增长平缓
- kunTooSmall: 不足 0.1 坤
- free: 免费（两模式相同）
- 其余沿用 v1 文案表

## 7. 不做的事（YAGNI）

- 不做地球/地图、色觉辅助、访客审计、拓扑 ASN 分析、费用估算器、内嵌管理端（第三期或不做）
- Ping 摘要不做 Metric Store 适配（用 /api/records/ping 兼容接口）

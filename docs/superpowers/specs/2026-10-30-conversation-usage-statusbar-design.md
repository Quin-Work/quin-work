# 对话底部用量状态栏设计

日期：2026-10-30
状态：待评审

## 1. 背景与目标

参考项目 `zcode-token-usage-statusbar`（ZCode 第三方插件）在对话输入框下方提供一条常驻状态栏：生成速度、本轮 token、会话累计、工具调用、今日合计、子智能体、额度 chip。

Quin Work 需要在**不采用任何注入手段**的前提下重建同等信息密度：全部按 Quin 现有数据面与组件体系原生实现，插件源码只作为统计口径与厂商协议的参考。

首期目标（P1）：生成速度、本轮用量、会话累计、上下文剩余四项常驻展示，悬停出明细。
二期目标（P2）：额度 chip，仅覆盖 Quin 中已配置 key 的厂商；查询所需专用凭据在厂商配置页单独配置。
三期目标（P3）：工具调用、子智能体、今日合计、面板内压缩入口。

## 2. 取向与原则

1. **不注入、不改宿主程序文件**：不参考插件的 asar 注入、渲染桥、安装器与自动更新链路。
2. **数据只来自 Quin 自己**：用量取自 v4 快照与 agent SQLite（`model_usage`/`turn_usage`/`tool_usage`），额度取自厂商官方接口；不读 ZCode 数据库、不读插件 `quota-secrets.json`、不读其他应用的凭据文件。
3. **查不到不补零**：接口不支持、认证失败、解析失败分别有独立状态文案；合法零值才显示 0。
4. **不引入遥测**：额度请求只发往厂商官方域或用户配置的同域中转，不经 Quin 服务端上报。
5. **renderer 不发网络请求**：额度查询只在 host/services 进程执行，renderer 通过既有 RPC 拿结果。
6. **遵守仓库治理**：新文件 < 400 行；UI 只用 `packages/ui/src/components/ui/` 与四套主题变量，不硬编码色值；文案 zh-CN / en-US 双份。

## 3. 现状对接点（探索结论）

| 对接物 | 现状 | 位置 |
|---|---|---|
| 上下文用量 | 快照已有 `usedTokens/maxTokens/autoCompactThresholdTokens/cache/breakdown` | `packages/shared/src/quin-protocol-v4/snapshot.ts:189-207` |
| 会话累计 | 快照已有 `cumulative.{input,output,cacheRead,cacheWrite}Tokens`，renderer 无消费者 | 同上 |
| 单轮用量 | `turnHeader` 仅投影 `outputTokens` 与各类时长 | `packages/shared/src/quin-protocol-v4/rows.ts:66-111` |
| 单轮完整用量 | `turn_usage` 已有 input/output/reasoning/cache/请求数/工具数/首字延迟 | `apps/quin-cli/packages/adapters/src/storage/session-store/repositories/usage.ts:190-217` |
| 单轮详细用量写入口 | `ModelComplete` 事件 → 投影累加 | `apps/quin-cli/packages/bootstrap/src/quin-protocol-v4/product-projection.ts:4848-4885` |
| 速度计算先例 | `calculateOutputTps`（输出 token / 生成时长） | `packages/shared/src/session-debug.ts:85-101` |
| 流式字符估算先例 | tracker 按 2s 窗口字符增量估算 | 参考项目 `turn-stats.js`（重写，不复制注入逻辑） |
| 上下文面板 | `ChatContextUsage` 已完整（占比、breakdown、缓存命中率） | `packages/ui/src/chat-input-toolbar/contextUsage.tsx:261-282` |
| 压缩入口 | 宿主编排已接好，面板内未渲染按钮 | `packages/ui/src/v4/SessionPane.tsx:4151-4160` |
| Composer 挂载点 | 编辑器之后、快捷任务之前；工具栏之后无 footer 插槽 | `packages/ui/src/v4/ConversationComposer.tsx:2410-2513` |
| Provider 配置 schema | `.strict()`，无扩展位，唯一键值袋是 `api.headers` | `packages/provider/src/config/provider-data-schema.ts:106-138` |
| Provider 覆盖仓储 | `read/update/onDidChange`，原子写，1s 轮询 | `packages/provider-node/src/personal-provider-config-repository.ts:28-109` |
| Provider 表单 | 手写 label + Input/Switch，草稿防抖保存 | `packages/ui/src/settings/model-provider-section/ProviderCardSections.tsx:190-355` |
| 凭据加密 | AES-256-GCM，`enc:v1:` 前缀，`credentials.json` | `packages/services/src/credential/credentialService.ts:95-131` |
| 额度服务 | 源码只剩 App Usage 转发与空态桩 | `packages/services/src/usage-stats/usageStatsService.ts:32-80` |
| 额度归一类型 | `UsageQuotaSnapshot` / `UsageEntitlementSnapshot` 仍在 shared | `packages/shared/src/usage-quota.ts:9-41` |
| 厂商目录 | 数据驱动：26 模板 + 10 账号型 provider；无 SiliconFlow、无火山 | `config/provider/quin-builtin.json` |
| 测试连接按钮先例 | 模型级 `handleTest` + `ProviderDetailFeedback` 三态 | `packages/ui/src/settings/model-provider-section/ProviderFormControls.tsx:138-221` |

关键缺口：首字延迟、本轮输入/缓存/请求次数、工具计数未进 v4 快照；`cumulative` 无 UI 消费者；Composer 无底部状态行；额度适配器在源码层已整体下线。

## 4. 架构与数据流

```
agent CLI ──► model_usage / turn_usage ──► product-projection ──► snapshot.usage + turnHeader
                                                                        │
renderer (packages/ui) ◄────────────────────────────────────────────────┘
   V4UsageStatusBar
     ├─ 纯计算：速度、缓存率、上下文剩余、工具计数
     └─ 额度 chip ◄── IUsageStatsService（host 进程）──► 厂商官方接口
                            ▲
                            └─ usageQuery 配置 + 加密凭据
```

## 5. 状态栏 UI 规格

挂载：`ConversationComposer` 内、`ChatPromptEditor` 卡片之后、快捷任务 chips 之前（与参考图一致：状态栏在输入卡外侧下方，快捷任务在最底部）。不改共享编辑器，避免影响「编辑历史消息」链路。

参考图形态（Quin 版去掉竖线，改用留白分组）：

```text
⚡ 48.2 t/s    29.77万 4次 45.6s ⇒ 4.9s    109.4万 2轮 15次    17 🔴2    29.77万    0
   速度        本轮：token/请求/耗时/首字     会话：token/轮次/请求   工具   今日   子智能体
```

空会话（本地无数据）：

```text
⚡ —    0 0次 — ⇒ —    0 0轮 0次    0    29.77万    0
```

| 属性 | 规格 |
|---|---|
| 位置 | 输入卡外侧下方，左右与卡片内边距对齐，与卡片同宽 |
| 尺寸 | 行高 22px，`text-[11px]`／`text-xs`，图标 `size-3`，数字 `tabular-nums` |
| 分隔 | 不用竖线、不用背景块：组内 `gap-1`、组间 `gap-4`，靠留白分组 |
| 颜色 | 默认 `text-muted-foreground`，数字略亮一档；错误计数用 `text-destructive` |
| 分组顺序 | 速度 → 本轮 → 会话 → 上下文 → 工具 → 今日合计 → 子智能体 → 额度 |
| 与参考图差异 | 去掉竖线与齿轮；「会话」后插入「上下文」，末尾追加「额度」 |
| 悬停 | 每组用 ui `Tooltip` 展示明细（本轮：input/output/缓存/思考/请求数；上下文：used/max/阈值） |
| 空态 | 本地指标显示真实零值 `0`；速度为 `—`；额度不可查显示 `—`，不补 0 |
| 窄窗 | 自动折叠（纯响应式，不做用户开关）：子智能体 → 今日 → 工具 → 会话，保留速度/上下文/额度 |
| 刷新 | 跟随 v4 delta；流式速度按 500ms 节流渲染 |
| 常驻 | 所有分组默认展示，不提供显隐开关，不显示设置入口 |
| 组件 | ui 现成件（Tooltip/Separator）+ 主题变量，图标用仓库现有 lucide |

## 6. 指标口径

| 指标 | 计算 | 数据源 | 期 |
|---|---|---|---|
| 完成态速度 | `outputTokens / modelDurationMs * 1000`；`modelDurationMs` 缺失时用 `activeMs` 兜底并标记 | turnHeader | P1 |
| 流式速度 | 2s 窗口内字符增量估算；完成时切真实值 | rows 文本 | P1 |
| 本轮 token | input/output/reasoning/cache + 请求次数 | 扩展 turnHeader | P1 |
| 本轮耗时 | `activeMs` 优先，缺失用 `endedAt - startedAt` | turnHeader | P1 |
| 首字延迟 | `timeToFirstTokenMs` | 扩展 turnHeader | P1 |
| 缓存命中率 | `cacheReadTokens / inputTokens`；input 是否含 cacheRead 以实现时 DB 口径为准，并在悬停文案注明 | 扩展 turnHeader | P1 |
| 会话累计 | `cumulative` 四项；轮次先按快照窗口内的 turn 数显示，长会话窗口被裁剪时以 P3 的会话级 RPC 校正 | snapshot | P1 |
| 上下文剩余 | `maxTokens - usedTokens`；另给「距自动压缩阈值」 | snapshot | P1 |
| 工具调用/错误 | 本轮及会话累计计数 | 扩展 turnHeader | P3 |
| 子智能体 | 子会话 `cumulative` 求和，运行中标记 | 子会话 store | P3 |
| 今日合计 | 新增单条 SQL 按天聚合，TTL 60s | 新 RPC | P3 |
| 额度 | 适配器归一为 plan 窗口或 balance | 新服务 | P2 |

速度口径沿用参考项目规则：含思考的请求用完整生成窗口，其余用首字窗口；时间窗口异常（< 200ms 或 ≥ 1h）不显示速度，而不是显示离谱值。

## 7. 协议扩展

`turnHeaderRowSchema` 增加**全部可选**字段：

```ts
inputTokens?: number
cacheReadTokens?: number
cacheWriteTokens?: number
reasoningTokens?: number
modelRequestCount?: number
toolCallCount?: number
toolErrorCount?: number
timeToFirstTokenMs?: number
```

写入点在 `product-projection.ts` 的 `ModelComplete` 累加分支，数据来自同一条事件里已有的 usage 字段。字段在 P0 一次性加齐（避免二次改协议），其中工具计数等 P3 才展示的字段先只投影不消费。向后兼容：老客户端与老快照读到 undefined 时按「未知」降级，不补零。恢复种子（`product-projection.ts:667-725`）需同步回填，避免重开会话后本轮明细丢失。

## 8. 额度子系统

位置：`packages/services/src/usage-stats/providers/`（当前为空）。

```ts
interface UsageBalanceAdapter {
  id: string
  credential: 'reuse-api-key' | 'dedicated' | 'account-oauth'
  credentialFields?: Array<'apiKey' | 'accessKeyId' | 'secretAccessKey' | 'cookie'>
  matches(ctx: { templateId?: string; providerId: string; baseUrl?: string }): boolean
  query(ctx: AdapterContext): Promise<UsageBalanceSnapshot>
}

interface UsageBalanceSnapshot {
  providerId: string
  adapterId: string
  kind: 'plan' | 'balance'
  windows?: Array<{ label: string; usedPct?: number; remaining?: number; resetAt?: number }>
  balance?: { amount: number; currency: string }
  fetchedAt: number
  stale?: boolean
  unavailableReason?: 'no_plan' | 'auth_failed' | 'unsupported' | 'parse_error' | 'network'
}
```

不复用 `UsageQuotaSnapshot`（BigModel 专用口径），也不扩展 `UsageStatsSnapshot.source` 联合类型。

运行策略：
- 按需查询：状态栏可见 + 设置页打开时触发；不做后台轮询。
- TTL：plan 10 分钟、balance 15 分钟；失败退避 30s / 2min / 10min；解析失败 30 分钟。
- 并发上限 2；单厂商 10s 超时；响应体 ≤ 256 KB。
- 厂商识别：`templateId` 优先，其次 `providerId` 前缀，最后 `baseUrl` 域名；自定义供应商只有声明了适配器才匹配。
- 安全：仅 https；域名白名单；自定义 baseUrl 严格同域；不跟随跨域重定向；错误信息不含凭据。
- 展示归属：状态栏额度格为主显；工具栏既有 `CodingPlanUsageHeaderAction` 保持现有逻辑（无数据时维持空态隐藏），两者共用同一份缓存结果，不重复发起请求。

首批适配器按 **Quin 内置模板清单**逐一落位（不是照搬插件清单）：

| 厂商 / 模板 | 凭据 | 接口语义 | 期 |
|---|---|---|---|
| `deepseek` | 复用推理 key 或专用 key | 官方余额（`/user/balance`） | P2 主线 |
| `bigmodel-api` / `bigmodel-standard-api` / `account:bigmodel-*` | 账号 OAuth 或 Coding Plan key | Coding Plan 套餐窗口 | P2 主线 |
| `zai-api` / `zai-standard-api` / `account:zai-*` | 同上 | Coding Plan 套餐窗口 | P2 主线 |
| `openrouter` | 专用 management key | 账户 credits | P2 主线 |
| `moonshot-kimi` | 专用 key 或复用 | Coding 套餐，401 回落 PAYG 余额 | P2 收尾 |
| `minimax` | 复用推理 key | Coding 套餐（剩余比例转已用） | P2 收尾 |
| `xiaomi-mimo` / `xiaomi-mimo-token-plan` | 控制台 Cookie | Token Plan 额度 | P2 收尾 |
| `opencode-go-chat` / `-messages` / `-responses` | 复用推理 key | `/zen/go/v1/usage` 三窗口（仅百分比） | P2 收尾 |
| `opencode-zen-*`（按量版） | — | 无用量接口，明确 unsupported | 不实现 |
| `qwen-alibaba-model-studio-*` | — | 无公开余额接口，明确 unsupported | 不实现 |
| `anthropic` / `openai` / `xai` | — | 无余额接口；且不读跨应用 OAuth，明确 unsupported | 不实现 |
| `local-*`（Ollama / vLLM / LM Studio 等） | — | 本地无账务，不展示额度格 | 不实现 |
| 自定义供应商 | 用户自填 | 仅当声明了适配器才匹配；插件式同源 `/v1/usage` 探测放 P2 收尾之后评估 | 暂不实现 |

不实现的厂商在状态栏**不显示额度格**（而不是显示 0 或「不支持」），设置页对应区块显示「该厂商暂不支持额度查询」。
Kimi/MiniMax/小米/OpenCode Go 的适配器在参考项目中均只做过夹具验证，上线文案不得写「已验证」。

首期不实现：Anthropic OAuth 跨应用读取（违反凭据边界）、SCNet 本地估算、重置卡（依赖宿主登录态）。

## 9. 配置项设计

厂商配置页新增「额度用量查询」区块，仅在 `matches()` 命中的厂商显示：

| 字段 | 交互 |
|---|---|
| 启用额度查询 | Switch，默认关 |
| 查询方式 | 单选：复用当前 API Key / 使用专用凭据 |
| 专用凭据 | 按 `credentialFields` 动态渲染（Management Key / AccessKey ID + SecretAccessKey / Cookie） |
| 测试查询 | 按钮，复用 `ProviderDetailFeedback` 的 pending/success/failure 三态 |
| 最近结果 | 时间 + 摘要；失败显示具体原因 |

配置落点（四处必须同时改）：

1. `packages/provider/src/config/provider-data-schema.ts`：新增 `usageQuery?: { adapterId, enabled, credentialMode }`，同步 `completeProviderConfigDataSchema`。
2. `packages/provider/src/config/provider-config.ts`：`ProviderConfig` 字段 + `toJSON()` + `overlay()`。
3. `packages/ui/src/settings/model-provider-section/ProviderDraftSave.ts`：草稿补丁合成。
4. `packages/ui/src/settings/model-provider-section/`：新增 `ProviderUsageQuerySection.tsx` 并挂进 `ProviderCardSections.tsx`。

凭据存储：专用凭据经 `credentialService` 加密写入 `credentials.json`，键 `usage-query:<providerId>:<field>`；`provider_config.json` 只存适配器 id、开关与凭据模式。主推理 key 维持现状（明文 + 文件权限），本期不改动。

## 10. 文件布局

新增（均 < 400 行）：

| 文件 | 职责 |
|---|---|
| `packages/ui/src/v4/composer/usageStatusBar/computeSpeed.ts` | 速度与窗口有效性纯函数 |
| `.../usageStatusBar/streamRateTracker.ts` | 流式字符增量估算 |
| `.../usageStatusBar/formatUsage.ts` | 万/亿、百分比、剩余量格式化 |
| `.../usageStatusBar/useUsageStatusBarModel.ts` | 快照 → 视图模型 |
| `.../usageStatusBar/V4UsageStatusBar.tsx` | 状态栏容器与分组 |
| `.../usageStatusBar/UsageStatusGroup.tsx` | 单组展示 + Tooltip |
| `packages/services/src/usage-stats/providers/types.ts` | 适配器与归一类型 |
| `.../providers/registry.ts` | 识别与注册 |
| `.../providers/queryRunner.ts` | TTL、退避、并发、超时 |
| `.../providers/adapters/deepseek.ts` | DeepSeek 余额 |
| `.../providers/adapters/bigmodelZai.ts` | BigModel/Z.ai 套餐 |
| `.../providers/adapters/openrouter.ts` | OpenRouter credits |
| `packages/ui/src/settings/model-provider-section/ProviderUsageQuerySection.tsx` | 配置区块 |

改动：

- `packages/shared/src/quin-protocol-v4/rows.ts`：turnHeader 可选字段。
- `apps/quin-cli/packages/bootstrap/src/quin-protocol-v4/product-projection.ts`：累加与恢复种子。
- `packages/ui/src/v4/ConversationComposer.tsx`：挂载状态栏。
- `packages/provider/src/config/provider-data-schema.ts`、`provider-config.ts`、`ProviderDraftSave.ts`、`ProviderCardSections.tsx`：配置项。
- `packages/services/src/usage-stats/usageStatsService.ts`：额度查询接线（复用 `getEntitlementSnapshot` 返回套餐，另加余额查询方法）。
- `packages/ui/src/i18n/locales/zh-CN.ts`、`en-US.ts`：`usageStatusBar.*`、`settings.modelProvider.usageQuery.*`。

## 11. 分期

| 期 | 交付 | 验收 |
|---|---|---|
| P0 | 协议字段 + 状态栏骨架 + 挂载 + i18n | 旧快照无字段时不报错；状态栏显示 `—` |
| P1 | 速度（含流式）、本轮、会话、上下文、悬停明细 | 真实会话中四项数字与 DB 对得上；新会话空态正确 |
| P2 | 适配器框架 + DeepSeek/BigModel/Z.ai/OpenRouter + 配置区块 + chip | 配置页可配、可测；失败态文案正确；凭据变更（按凭据内容哈希生成指纹）后缓存立即失效并重查 |
| P3 | 工具、子智能体、今日合计、压缩入口 | 工具与子智能体计数与 DB 一致；今日合计与时区一致 |

## 12. 测试

- 纯函数单测：速度窗口、缓存率、上下文百分比、格式化、折叠优先级。
- 协议兼容：旧快照缺字段 → undefined 降级；恢复种子回填正确。
- 适配器：每个厂商一份响应夹具 + fetch mock，覆盖 success / no_plan / auth_failed / unsupported / parse_error / network。
- UI：状态栏渲染、空态、窄窗折叠、开关持久化。
- e2e：新增 `data-usage-statusbar-*` 锚点，复用现有 desktop e2e 框架。
- 不引入真实账号凭据的自动化请求。

## 13. 风险与边界

1. **厂商接口未真账号验证**：DeepSeek/OpenRouter/Kimi/MiniMax 在参考项目中仅夹具验证，上线文案写「可查询」，不写「已验证」。
2. **协议改动跨层**：turnHeader 扩展会碰 `apps/quin-cli`，后续同步上游时需留意冲突；字段全部可选以降低风险。
3. **多会话串台**：状态栏必须绑定当前 pane 的 `sessionId`，切换会话时清空瞬时值（流式估算）。
4. **窄窗可读性**：折叠规则需真机验证，不能出现半截数字。
5. **额度语义**：显示的是账号池/余额，不是单模型账单；悬停必须写明。
6. **自定义供应商**：无法自动识别厂商，显示「该厂商暂不支持额度查询」，不猜测协议。
7. **凭据一致性**：主推理 key 明文、查询凭据加密，两种边界需在配置页文案中说明。

## 14. 当前采用的默认值（可随时调整）

1. 状态栏视觉：已按 2026-10-30 提供的参考图对齐，并按要求去掉竖线与齿轮；所有格子常驻、无显隐开关；「会话」后插入上下文、「末尾」追加额度。
2. P2 厂商范围：按 Quin 内置模板清单落位——主线 DeepSeek、BigModel/Z.ai、OpenRouter；收尾 Kimi、MiniMax、小米 MiMo、OpenCode Go。无公开额度接口的（OpenAI、xAI、Anthropic、阿里云百炼、OpenCode Zen 按量版、本地模板）不显示额度格。
3. 专用凭据：走 `credentials.json` 加密存储（键 `usage-query:<providerId>:<field>`），`provider_config.json` 只存适配器 id、开关与凭据模式。
4. 协议：接受 turnHeader 的可选字段扩展（P0 一次加齐）。

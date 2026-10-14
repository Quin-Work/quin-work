# 贡献指南

感谢你愿意为 Quin Work 花时间。本文只讲**怎么改得进来**：环境、命令、约定、提交前的验证。
产品规则与实现细节见 [AGENTS.md](AGENTS.md)，界面规范见 [DESIGN.md](DESIGN.md)，
插件领域词汇见 [CONTEXT.md](CONTEXT.md)。

## 一、开发环境

Node 与 pnpm 的版本**以仓库配置为准**，不要用系统里凑巧装的版本：

```bash
mise install        # 读取 mise.toml（node / pnpm）
corepack enable     # 让 packageManager 字段生效
pnpm install --frozen-lockfile
```

离线或内网环境：依赖必须能解析到本机缓存或私有镜像，否则 `--frozen-lockfile` 会失败——
这是有意的，**不要让 lockfile 与 `package.json` 漂移**。

## 二、常用命令（都在仓库根目录跑）

| 用途                         | 命令                                       |
| ---------------------------- | ------------------------------------------ |
| 桌面端开发                   | `pnpm dev:desktop`                         |
| Web 开发（服务端 + 前端）    | `pnpm dev:web`                             |
| 服务端开发                   | `pnpm dev:server`                          |
| 类型检查                     | `pnpm typecheck`                           |
| Lint                         | `pnpm lint`                                |
| 单测（全仓库，含嵌套工作区） | `pnpm test`                                |
| 格式检查                     | `pnpm fmt:check`                           |
| 架构策略检查                 | `pnpm architecture:check`                  |
| 未使用文件/解析失败/可执行位 | `pnpm knip:check`                          |
| 品牌残留 / 官方集成残留      | `pnpm brand:check` / `pnpm official:check` |
| i18n 键齐（UI 与 CLI 两套）  | `pnpm i18n:check`                          |

### 桌面端有一条容易踩的坑

`packages/desktop` 在开发模式下**只**从 `packages/desktop/bundled-agents/<platform>-<arch>/<agent>/quin.cjs`
解析 Agent 二进制，没有 `cli/dist/` 兜底。改了 `apps/quin-cli` 之后必须先重跑：

```bash
node scripts/build-desktop-agent-cli.mjs
```

否则你验证的是上一次打包留下的旧二进制，会把"改动没生效"误判成"代码没作用"。

## 三、代码约定（与 [AGENTS.md](AGENTS.md) 一致）

- **单文件 ≤ 400 有效行**（`max-lines` 不计空行与注释）。超了就按内聚性拆模块，不要堆。
- **统一 LF**。用脚本批量改文件时特别注意：别把整份文件改成 CRLF，`pnpm fmt:check` 会当场发现。
- **图标只用 `lucide-react`**，用仓库既有的 `XxxIcon` 导出名；不自绘字符或 emoji、不另引图标库。
  图标按钮保留 `aria-label`（或 `title`），图标元素加 `aria-hidden="true"`。
- **文案双语**：新增界面文案要同时补 `zh-CN` 与 `en-US`，`pnpm i18n:check` 要求两边键数一致。
- **界面先读 [DESIGN.md](DESIGN.md)**：复用既有组件，兼顾桌面与移动 Web 的布局、交互、主题。
- **不要自作主张加依赖**：新增依赖要走一次依赖评审（体积、许可、可维护性、是否已有等价能力）。
- **状态只有一个所有者**：避免重复状态与多条写入路径；远端/异步同步要写清事件顺序与幂等边界。
- **日志**：UI 用 `packages/ui/src/logger.ts`，服务用 `createServiceLogger(scope)`；不要在日志里写凭据或真实用户数据。
- **安全**：不要把 HTML 直接塞进 DOM（新增注入点会过不了 `pnpm sinks:check`）；不要新增未登记的官方服务引用
  （`pnpm official:check` 会失败，且那份白名单同时是移除进度表）。

## 四、测试

- 测试入口**以目标包当前的 `package.json` 为准**，不假定存在统一的单测命令。
- 新增测试文件后必须确认所在包有 `test` 脚本，否则文件存在但永远不会被执行。
- 行为改动补单测；交互改动说明实际验证方式（截图、录屏、复现步骤）。**没验证过的不要写成已验证。**
- 修 bug 时在代码里用中文注释写清原因与修复依据，而不是只写"修了一个 bug"。

## 五、提交前的最后一步

```bash
pnpm verify:pre-push
```

它会跑：品牌残留、i18n 键齐、HTML 注入点、协作房间 id、社区文件、区域格式、逻辑方向类名、lint、
架构策略（仅改动项）、knip、官方集成残留。CI（`.github/workflows/ci.yml`）还额外跑 typecheck、
全量单测、CLI 工作区类型检查、三端生成物漂移检查。

## 六、Pull Request

- **小而聚焦**：一个 PR 解决一件事。顺手的重构请单独开。
- **说清验证**：改了什么、怎么验的、哪些**没有**验证（环境受限时尤其重要）。
- **别带无关改动**：不要把整份文件重排、不要恢复已移除的模块或内部依赖。
- **UI 改动附截图或录屏**，并说明在深色/浅色与窄窗口下的表现。
- 提交信息用 Conventional Commits（`feat:` / `fix:` / `docs:` / `refactor:` / `test:` / `chore:`）。

## 七、许可

本仓库以 [Apache-2.0](LICENSE) 分发。提交贡献即表示你同意以同一许可分发你的贡献；
第三方组件与声明见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) 与 [NOTICE.md](NOTICE.md)。
请在提交前确认你有权贡献相关代码（尤其是从别处复制来的片段）。

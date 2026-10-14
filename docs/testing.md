# 测试与门禁

两条主线：**改动该配哪种测试**，以及**每条门禁分别守什么坏情况**。
前提是一条仓库既有的事实：测试入口以目标包当前的 `package.json` 为准，不存在统一的单测命令。

## 一、怎么跑

```bash
pnpm --filter @luan/collab run test   # 包级：改动集中在哪个包，就只跑哪个包
pnpm test                             # 根级：pnpm -r --if-present run test
```

- 根级是 `pnpm -r --if-present run test`（[package.json](../package.json)），会收集**所有声明了 `test` 的包**，
  包括嵌套的 CLI 工作区（`apps/luan-cli` 及其 `packages/*`、`tools/*`，见 [pnpm-workspace.yaml](../pnpm-workspace.yaml)）。
- `apps/luan-cli` 自身的 `test` 是 `turbo run test`，而它的内部包同样是根工作区的成员——
  所以那批用例会被跑到不止一次。想只看一个包就直接用 `--filter`。
- 大多数包的脚本形如 `node ../../node_modules/tsx/dist/cli.mjs --test test/*.test.ts`：
  **只有 `test/` 目录下的 `*.test.ts` 会被收集**。换目录或换后缀等于没写测试。
- **新增测试文件后必须确认所在包有 `test` 脚本**，否则文件存在但永远不会执行。

哪些地方放测试会被收集：

| 范围                       | 有 `test` 脚本的包                                                                                          |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `packages/*`               | collab、desktop、identity、luan-server-cli、provider、rpc、server、services、shared、ui、web |
| `apps/luan-cli/packages/*` | adapters、bootstrap、chatbot、cli、contracts、core                                                          |

其余包**没有 `test` 脚本**（`packages/client`、`packages/formal-proof`、`packages/luan-cua`、
`packages/model-option-map`、`packages/provider-node`，以及 `apps/luan-cli` 下的
browser-use-plugin、debug、dynamic-workflow、dynamic-workflow-runtime、i18n、node-repl-host、
shared-types、swift-bridge、telemetry、tui 与 `tools/*`）。在这些包里加测试文件不会被任何命令执行；
要么先给该包补 `test` 脚本，要么把用例放到已有的宿主包里。

## 二、门禁清单：各自守什么

| 命令                           | 守的坏情况                                                                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm brand:check`             | 改名前的那套品牌标识重新出现在仓库里。第三方许可材料、`.git/`、以及被显式标注豁免的"以旧品牌输入为数据源"的代码除外                                     |
| `pnpm official:check`          | 白名单之外的官方服务引用重新出现；白名单条目**变陈旧**（文件删了忘了清）也失败，所以那份清单同时是移除进度表；条目缺 `category` / `reason` 也失败       |
| `pnpm i18n:check`              | 两套语言目录的**缺键、多键、空值、占位符不一致**。"键都在"发现不了漏掉的 `{count}`，界面会把参数原样漏出来                                              |
| `pnpm sinks:check`             | 有人新增 `dangerouslySetInnerHTML` / `srcDoc` / `.innerHTML =` 这类 HTML 注入点，却没写下"内容来自哪里、为什么可以注入"的声明                           |
| `pnpm collab-roomids:check`    | 有人绕过 `resolveCollabRoomId(...)` 手拼房间 id（曾经的现场事故：Windows 盘符里的冒号抢走分隔符，整块聊天区被错误边界接管）                             |
| `pnpm locale-formats:check`    | 调 `toLocaleString()` 一类 API 时**不给语言**，于是格式跟随系统区域而不是应用语言；只在"中文系统 + 英文界面"这类组合下才现形                            |
| `pnpm logical-direction:check` | 新增 `pl-` / `mr-` / `text-left` 这类物理方向类名（RTL 是布局问题，不是翻译问题）。棘轮只允许数字往下走                                                 |
| `pnpm native:tokens:check`     | 改了配色忘了重跑生成、或有人手改生成物：三端颜色会悄悄和 Web 不一样                                                                                     |
| `pnpm native:protocol:check`   | 三端协议模型与 zod schema 不一致（改协议忘了重跑生成）                                                                                                  |
| `pnpm native:sdk:check`        | 三端要照着的**一致性向量**与参考实现脱节：参考实现一改而向量没重生成，三端就会照着过期标准通过自己的测试                                                |
| `pnpm knip:check`              | 有文件没人 import、import 解析不到、脚本声明了不存在的可执行文件等**能长期保持绿色**的类别                                                              |
| `pnpm architecture:check`      | 分层与依赖：循环依赖、深引实现细节、UI 直连实现、模块越权依赖、契约/文件超长、`disable` 注释堆积、过期例外（细节见 [architecture.md](architecture.md)） |
| `pnpm community:check`         | 社区入口文件被删/改名/掏空，以及 `docs/**.md` 出现了没登记进 [docs/README.md](README.md) 的孤儿文档                                                     |

后面这几条都是**棘轮**：允许的数字只减不增，基线空了就再也回不去。

## 三、CI 与本地对应

[.github/workflows/ci.yml](../.github/workflows/ci.yml) 分成两个 job：

1. `brand`：只跑 `node scripts/check-brand-residuals.mjs`。单独成 job 且最先跑，因为它不依赖依赖安装，
   失败最快、成本最低。
2. `verify`：`pnpm install` → `pnpm typecheck` → `pnpm lint` → 构建 CLI 工作区（`turbo run build`）→
   CLI 工作区类型检查 → `pnpm test` → `pnpm architecture:check` → i18n / sinks / collab-roomids / community /
   locale-formats / logical-direction → native:tokens / protocol / sdk 三条漂移检查 → `pnpm knip:check` → `pnpm official:check`。

本地对应的是 `pnpm verify:pre-push`，它跑：品牌残留、i18n、HTML 注入点、协作房间 id、社区文件、
区域格式、逻辑方向、lint、架构策略（`-- --changed`，只看改动文件）、knip、官方集成残留。

| 只在一侧跑的 | 说明                                                                                |
| ------------ | ----------------------------------------------------------------------------------- |
| 只在 CI      | `pnpm typecheck`、全量 `pnpm test`、CLI 工作区构建与类型检查、三条 `native:*:check` |
| 只在本地     | 架构检查带 `--changed`（CI 是全量，本地是改动文件）                                 |

"本地记得跑"不算保障——CI 里跑过的才算。提交前想全绿，就把上表左边那几条也跑一遍。

## 四、测试怎么写（仓库既有习惯）

- **用例名写"钉住的行为"**，不写"测试 X 函数"。例如
  `LUAN_SERVER_PORT：未设置时保持随机端口，合法值被采纳，非法值当场失败`。
- **注入依赖，不要打桩全局**。[packages/web/test/sessionLogin.test.ts](../packages/web/test/sessionLogin.test.ts)
  用一张"路径+方法 → 响应"表构造注入的 fetch 端口，于是可以断言**探测顺序**与状态码到语义的映射
  （429 必须显示成"稍后再试"，否则用户会越试越被限流）。
- **用例头注释写清"判错就很难查"的那件事**：为什么是这个顺序、为什么这条边界不能删。
  没有这行注释的用例，下一个人只会在它变红时删掉它。
- 行为改动补单测；交互改动要说明实际验证方式（截图、录屏、复现步骤）。
  **没验证过的不要写成已验证。**
- 测试文件豁免 400 行上限（`.oxlintrc.json`），因为用例天然会堆叠场景；生产代码不豁免。

## 五、当前环境的已知缺口

以下内容在**本仓库当前状态下未验证**；写验证结论时不要把它们算作已通过：

| 缺口             | 具体情况                                                                                                                                                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 三端原生测试套件 | 仓库里**没有** iOS / Android / HarmonyOS 原生工程（`native/` 只有生成物与测试向量，[native/README.md](../native/README.md) 的"还没做的"一节也这么写）。CI 跑的是**生成物漂移检查**，不是三端各自的测试                                                                                                                   |
| 原生工具链       | 本机没有 `swift` / `kotlinc`，也没有 macOS/Linux 环境，因此任何依赖它们的构建与测试都没有跑过                                                                                                                                                                                                                            |
| Docker / Helm    | 本机没有 `docker` 与 `helm`：`docker compose up`、`scripts/self-host.sh` 与 [deploy/helm/luan-work](../deploy/helm/luan-work) 都没有实跑（相关内容见 [self-hosting.md](self-hosting.md)）                                                                                                                                |
| 端到端（E2E）    | 仓库里有 E2E 用的桥接与覆盖率钩子（例如 [packages/shared/src/e2e-test-bridge.ts](../packages/shared/src/e2e-test-bridge.ts)，要求 `VITE_LUAN_E2E_STORE_BRIDGE=1` 与 `LUAN_E2E_RUN_ID` 同时命中才启用），但**没有 E2E 用例与运行脚本**，CI 也不跑 E2E。`playwright-core` 在仓库里的用途是桌面端浏览器控制，不是端到端测试 |
| 桌面打包与签名   | 桌面打包需要对应平台的工具链与凭据：macOS 侧是 Developer ID 签名与独立公证阶段（见 `packages/desktop/electron-builder.config.js` 里的说明）。本机是 Windows，这部分没有跑过                                                                                                                                              |

在这个环境里能真正跑通并已跑过的：包级单测（例如 `pnpm --filter @luan/collab run test`，39 条全过）、
以及不依赖构建产物的静态门禁（例如 `node scripts/check-brand-residuals.mjs`）。

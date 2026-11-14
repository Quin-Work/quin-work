# Quin Work

<div align="center">
  <img src="public/logo/icons/1024x1024.png" alt="Quin Work" width="128" height="128" />
</div>
<p align="center">
  <strong>囊藏万卷，求索知章</strong><br />
  Seek wisdom, empower team collaboration
</p>
<p align="center">
  <a href="https://applink.feishu.cn/client/chat/chatter/add_by_link?link_token=47ag983c-8fcb-4d6d-814b-5395193a712c&amp;qr_code=true">飞书社群</a> ·
  <a href="https://discord.gg/z9aBcQXZQ3">Discord</a>
</p>
<p align="center">
  简体中文 | <a href="README.en.md">English</a>
</p>

Quin Work 是 AI 编程工作台，提供桌面应用、浏览器界面和终端 Agent。本仓库包含客户端、后端服务、共享 UI，以及 Agent CLI 与运行时源码。


| 入口                     | 用途                                                           | 开发命令                      |
| ------------------------ | -------------------------------------------------------------- | ----------------------------- |
| Desktop                  | Electron 桌面应用                                              | `pnpm dev:desktop`            |
| Web / Quin Work 命令行版 | 终端与浏览器工作台；将 TUI、Web、后端和 Agent 组装为独立运行包 | `pnpm dev:web`                |
| Agent CLI                | 在终端中使用 `quin`，也为 Desktop 和 Web 提供 Agent 运行时     | `pnpm --filter @quin/cli dev` |

## 功能概览

| 方向 | 能力 |
| --- | --- |
| 工作台 | 会话工作台（草稿 / 队列 / Goal）、任务列表与分组、命令中心、终端、内建浏览器、文件树与 Git 面板 |
| Agent | Provider 与模型路由、插件（含 UI Plugin）、MCP、技能、斜杠命令、钩子、子智能体、动态工作流、自动化与定时任务 |
| 远程与协同 | SSH / WSL 远程工作区、远程设备管理、手机远控（局域网扫码配对 + Bot Channel）、会话分享、协作在线状态 |
| 数据 | 数据同步（技能 / MCP / 插件 / 子智能体 / 命令 / 钩子按设备推送）、使用统计、数据导入、归档管理 |
| 团队与自托管 | 团队与成员、自托管实例接入、OIDC 单点登录、SCIM 目录同步、MDM 托管策略、审计 |
| 个性化 | 语音（转写 / 朗读 / 全局热键）、皮肤与光效、桌面宠物、回复风格与人设 |
| 知识生产 | 资料库、白板 / 看板、PDF 与演示文稿相关插件 |

与上游 ZCode 的功能差异（哪些是 Quin 新增、哪些尚未迁移、哪些口径更严格）见
[docs/quin-vs-zcode.md](docs/quin-vs-zcode.md)。

## 更新

- 2026-11-14：v1.0.0。完成上游 ZCode v3.17.2 主体迁移（v4 gateway、session lifecycle、数据同步）；
  远端同步入口统一到数据同步弹窗；手机远控改为局域网配对并修复其启动崩溃；
  迁入 workspace-config-catalog / settings-scope / project-workflow / conversation-share-interaction
  等模块，会话分享交互整体替换为上游实现；修复会话标题在 runtime 未就绪时长期为空；
  整理功能概览与上游差异对比（[docs/quin-vs-zcode.md](docs/quin-vs-zcode.md)）。
- 2026-10-10：更新至 Quin Work v3.15.1 版本。
- 2026-9-23：更新至 Quin Work v3.14.3 版本。

## 初始化

准备 Git、Node.js **24.14.0** 和 pnpm **10.33.2**，版本以 [mise.toml](mise.toml) 为准。以下开发和打包命令均在仓库根目录执行。

```bash
pnpm bootstrap
```

`pnpm bootstrap` 安装 workspace 依赖、准备桌面本地运行资源，再执行 `build:bootstrap`。

Agent CLI 与运行时源码位于 [apps/quin-cli/](apps/quin-cli/)，作为普通目录随本仓库一起克隆，无需单独拉取或初始化 Git submodule。

根据需要选择其他初始化或构建入口：

| 命令                           | 用途                                                              |
| ------------------------------ | ----------------------------------------------------------------- |
| `pnpm install`                 | 安装依赖                                                          |
| `pnpm prepare:desktop-runtime` | 准备桌面运行资源，默认包含远程资源准备                            |
| `pnpm prepare:remote-assets`   | 单独准备远程运行资源                                              |
| `pnpm bootstrap:with-remote`   | 初始化依赖、本地与远程资源，并串行构建相关包；跳过桌面应用 bundle |
| `pnpm build`                   | 递归执行各 workspace 包的构建脚本，包括包内的资源准备步骤         |

默认 `bootstrap` 跳过远程资源准备，适合本地桌面开发。使用远程工作区或验证远程发行资源时，再运行对应准备命令。

## 开发与运行

### 桌面版

```bash
pnpm dev:desktop

# 使用测试环境
pnpm dev:desktop:test
```

`pnpm dev:desktop` 默认等同于 `pnpm dev:desktop:prod`，使用生产服务配置。启动脚本会准备本地运行资源、构建桌面 Agent，再启动 Electron 和源码监听。

需要独立开发数据目录时，可设置 `QUIN_DATA_BASE_DIR`。例如在 macOS / Linux 中：

```bash
QUIN_DATA_BASE_DIR="$HOME/.quin-dev-home" pnpm dev:desktop:test
```

### 远程功能（SSH/WSL）

先执行 `pnpm bootstrap:with-remote` 准备远程资源（mock-cdn），再 `pnpm dev:desktop`；连接远程项目时资源选择「本地下载后上传」。开发态资源取自本地 `packages/desktop/mock-cdn` 和本地构建产物，经 SFTP 上传到远程，不访问 CDN。

### Web 开发

修改 Web 或后端源码时，使用开发模式：

```bash
pnpm dev:web

# 指定后端工作区（macOS / Linux）
QUIN_SERVER_WORKSPACE=/path/to/project pnpm dev:web
```

该命令同时启动 Web 开发服务器（默认 `http://localhost:5173`）和后端（默认 `http://localhost:3030`）；浏览器访问前者。`/ws` 和一般 `/api` 请求代理到本地后端，`/api/v1/oauth/token` 单独代理到当前配置的产品服务。

Agent 源码修改后，执行 `pnpm --filter @quin/cli... build` 并重启服务。需要验证完整发行包时，按下方“Quin Work 命令行版”打包章节解压运行。

### Quin Work 命令行版

命令行发行包包含 TUI、Web 和 Agent，统一使用 `quin` 启动：无参数进入 TUI；第一个参数为 `--web` 时启动 Web；其他参数交给现有 Agent CLI 处理。两种模式都在本机运行，无需 Electron。

```bash
# 默认进入终端交互界面
quin

# 启动 Web 界面
quin --web

# 指定项目和端口，不自动打开浏览器
quin --web --workspace /path/to/project --port 3030 --no-open

# 查看 CLI 或 Web 参数
quin --help
quin --web --help
```

Web 模式默认工作目录为当前目录，监听 `127.0.0.1`，默认不启用访问令牌，自动选择空闲端口并打开浏览器。访问终端输出的地址，按 `Ctrl+C` 停止服务。局域网访问可使用 `--host 0.0.0.0`；监听非本机地址时默认生成访问令牌，使用终端输出的带令牌链接。可通过 `--token` 指定令牌或 `--no-token` 关闭令牌认证。

直接启动通用 Web 服务的 HTTP 入口时，通过 `QUIN_SERVER_AUTH_TOKEN` 配置 API／WebSocket 认证；通过程序接口创建服务时，使用 `authToken` 选项。

**原生 TLS 终止**：设置 `QUIN_SERVER_TLS_CERT` 与 `QUIN_SERVER_TLS_KEY`（PEM 文件路径）后，Core 直接用证书监听，不依赖前置代理。**两个变量必须同时提供**——只给一个会让启动失败，因为静默忽略会让人以为已经加密。未配置时保持明文（本机回环与「前面已有反代」都是合法部署）；对外监听且无 TLS 时启动日志会给出明确告警。

**反向代理后的来源识别**（`X-Forwarded-For` / `X-Forwarded-Proto` 默认**完全不被采信**）：只有显式声明信任关系后才会读这些头。用 `QUIN_SERVER_TRUSTED_PROXIES` 列出代理的地址或 CIDR（逗号分隔，如 `10.0.0.0/8,::1`），或用 `QUIN_SERVER_TRUSTED_PROXY_HOPS` 声明信任最靠近的 N 跳（适用于代理地址不固定的云负载均衡）。两者可同时使用。**不声明时的后果是「按来源限流退化成全局限流」**，而不是安全漏洞；声明后 `X-Forwarded-For` 只按跳数从右往左采信，客户端自己塞的前缀不会被当真。配置写错（如 `10.0.0.0/33`）会让启动直接失败，不会静默忽略。

**目录同步（SCIM 2.0）**：设置 `QUIN_SCIM_TOKEN`（**至少 24 字符**，可用 `openssl rand -base64 32` 生成；太短会让启动失败）后，Core 在 `/scim/v2` 开放用户供给端点，供 Okta / Entra ID 这类目录系统推送账号。该凭据**必须与 `QUIN_SERVER_AUTH_TOKEN` 分开**：后者是服务器级破窗凭据（能管团队、能导出审计），而 SCIM 凭据要长期存放在第三方目录的连接器里，权限只到账号生命周期。**未设置该变量时整组端点返回 503**——「没配置」绝不等于「不校验」，不会出现匿名开户接口。支持的端点是 `GET|POST /scim/v2/Users`、`GET|PATCH|DELETE /scim/v2/Users/:id` 与 `GET /scim/v2/ServiceProviderConfig`；过滤器只支持 `userName eq "…"`（其它写法返回 400，而不是当成「没有过滤」返回全量，那会让目录重复建号），`PATCH` 只支持 `replace active`。**停用与删除都实现为禁用账号并立即撤销其全部会话**（不硬删：审计与历史会话需要归属），每次变更都写入审计日志，主体是 `scim-directory`。

**单点登录（SSO / OIDC）**：设置 `QUIN_OIDC_ISSUER` 与 `QUIN_OIDC_CLIENT_ID` 后，Core 暴露 `/api/auth/oidc/start` 与 `/api/auth/oidc/callback`（授权码 + PKCE S256，`/api/auth/oidc/status` 报告是否启用）。可选：`QUIN_OIDC_CLIENT_SECRET`（有密客户端；缺省时按公共客户端走纯 PKCE）、`QUIN_OIDC_SCOPES`（默认 `openid email profile`，必须含 `openid`）、`QUIN_OIDC_REDIRECT_URL`（反代后面**必须**显式给，否则回调地址按请求 origin 推导）、`QUIN_OIDC_AUTO_PROVISION`（默认 `true`：首次登录自动开户，角色固定为 `member`、本地口令为随机不可用值）。只配一项会让启动失败——半配置静默跳过会让问题看起来在前端。安全口径：issuer 必须用 https（仅回环地址允许 http）；只接受 RS256/PS256/ES256（拒绝 `alg: none` 与 HS256 混淆）且密钥只从 IdP 的 JWKS 取；`iss`/`aud`（多受众时还要 `azp`）与一次性 `nonce` 逐字校验；未被标记验证过的邮箱、以及**本地已停用的账号**一律拒绝登录；密钥轮换时自动刷新 JWKS 重试一次。桌面端/Web 登录页的 SSO 入口随后接入，直接用上述端点即可完成登录。

**托管策略（MDM / 企业约束）**：把一份 JSON 放在机器上的托管位置即可强制约束，**用户配置只能更严、不能更松**。默认路径：Linux `/etc/quin/managed-policy.json`、macOS `/Library/Application Support/Quin/managed-policy.json`、Windows `C:\ProgramData\Quin\managed-policy.json`；也可用 `QUIN_MANAGED_POLICY_FILE` 显式指定（容器与 CI 用这个）。Windows 上还支持**注册表载体** `HKLM\SOFTWARE\Policies\Quin`：值名用帕斯卡命名（`RequireSandbox`、`FallbackMode`、`DisallowedTools`、`HttpProxy`…），类型支持 `REG_DWORD`（开关）、`REG_SZ` 与 `REG_EXPAND_SZ`（字符串与逗号分隔列表，后者按环境变量展开）；两个载体同时存在时**以文件为准**，`quin doctor` 会标出被影子覆盖的那一个。支持的键：`requireSandbox`（强制开 OS 沙箱）、`allowedPermissionModes` + `fallbackMode`（权限模式白名单与回退值，成对给出）、`disallowedTools`（与用户清单取并集）、`forbidAutoApproveHighRisk` / `forbidMediumRiskInAuto`、`disableMemory` / `disablePlugins` / `disableMcp`、`httpProxy` / `caCertFile`（钉住出口与证书）。**未知键/值名、类型错误、自相矛盾的组合都会让启动失败**——静默忽略一个拼错的键，等于让管理员以为约束已生效。`quin doctor` 会显示策略来自哪个载体、强制了哪些值（`managed policy: INVALID …` 表示策略坏了而不是没有策略）；注册表读不到时它还会用另一个必然存在的键做二次探测，区分「没配策略」与「reg.exe 用不了」。**平台原生的下发载体**用 `quin policy templates --out <目录>` 生成：Windows 的 `QuinWork.admx` + `en-US`/`zh-CN` 的 `QuinWork.adml`（模板按同一份值名映射生成，放进 GPMC 的 `PolicyDefinitions` 即可），macOS 则加 `--from <策略.json>` 生成 `QuinWork.mobileconfig`（`com.apple.ManagedClient.preferences` 载荷，把策略强制写进偏好域 `com.quinwork.Quin`；描述文件强制的是**具体值**，所以要求显式给一份策略内容）。macOS 上策略文件与托管偏好两个来源都会被读取，同一台机器上只有一个时用那个。

构建方式见下方打包章节。`pnpm build:quin` 只生成发行包，不会替换 `PATH` 中已有的 `quin`。如果命令仍指向旧安装或其他源码目录，macOS / Linux 可用 `command -v quin` 检查，Windows 可用 `where.exe quin` 检查。

### CLI 源码开发

直接开发 TUI 或 Agent 时，运行源码入口：

```bash
pnpm --filter @quin/cli dev --help
pnpm --filter @quin/cli dev

# 构建 CLI 及其 workspace 依赖
pnpm --filter @quin/cli... build
node apps/quin-cli/packages/cli/dist/quin.cjs --help
```

这个入口直接运行 Agent CLI，不经过发行包的 `--web` 分流。开发 Web 用 `pnpm dev:web`；验证统一的 `quin` 命令，用下方解压后的 `bin/quin.mjs`。

### UI Plugin 开发

参见 [UI Plugin：能力、API 与调试](UI_PLUGIN.md)，从 Excalidraw 的画布协作示例开始，了解插件安装更新、页面 API 和宿主联调入口。

**向 `quin-plugins` 提交插件 PR 时，必须在 PR 模板中声明是否为 UI Plugin，并填写插件名称。** 判断标准见[提交 PR 时声明插件类型](UI_PLUGIN.md#提交-pr-时声明插件类型)。

## 配置

根目录 [.env.example](.env.example) 提供服务地址与构建配置示例，可按需复制到 `.env`，本地覆盖放入 `.env.local`。Desktop 的开发环境通过 `dev:desktop:test` / `dev:desktop:prod` 选择。

| 配置                                | 用途                                             |
| ----------------------------------- | ------------------------------------------------ |
| `QUIN_DATA_BASE_DIR`                | 应用数据基目录，数据写入其下的 `.quin/`          |
| `QUIN_SERVER_WORKSPACE`             | Web 后端的工作区路径                             |
| `QUIN_BUILTIN_PROVIDER_CONFIG_FILE` | 本地 Provider 配置文件路径；未设置时使用内置配置 |
| `QUIN_DIST_BASE_URL`                | 命令行安装脚本使用的下载根地址                   |

运行时变量可在启动命令的环境中显式设置。随客户端发布的默认配置见 [config/README.md](config/README.md)。

## 打包

第三方声明生成、发行校验流程及声明在发行物中的位置见 [third-party/README.md](third-party/README.md)。

### 桌面版

```bash
pnpm bundle:desktop

# 指定目标平台与 CPU 架构
pnpm bundle:desktop -- --os win --arch x64

pnpm bundle:desktop -- --help
```

默认目标为 macOS arm64，默认输出目录为 `packages/desktop/dist/`。`--os` 支持 `mac`、`win`、`linux`，`--arch` 支持 `x64`、`arm64`；实际打包与签名需要目标平台对应的工具和配置。

安装：双击打开产物 DMG，将 Quin Work 拖入"应用程序"。本地构建未签名，首次打开若被 macOS 拦截，执行：

```bash
sudo xattr -rd com.apple.quarantine /Applications/Quin Work.app
```

### Quin Work 命令行版

构建入口为 `pnpm build:quin`。脚本会依次构建 CLI/TUI、后端和 Web，收集 TUI 的原生库、worker 与运行时依赖，再组装发行包；运行发行包仍需要 Node.js，版本以 `mise.toml` 为准。

打包前必须设置下载根地址 `QUIN_DIST_BASE_URL`（可放在 `.env`、`.env.local` 或环境变量中），也可以通过 `--base-url` 传入。以下地址是占位示例，发布时替换为实际托管地址：

```bash
pnpm build:quin --base-url https://downloads.example.com/quin/

# 已配置 QUIN_DIST_BASE_URL 时
pnpm build:quin

# 仅重新组包，复用已有的 Agent、后端和 Web 构建产物
pnpm build:quin --skip-build

# 查看版本、输出目录等可选参数
pnpm build:quin --help
```

默认版本取根目录 `package.json`，输出目录为 `dist/quin/`：

- `releases/<version>/quin-<version>.tar.gz`：运行包。
- `releases/<version>/sha256.txt`：校验摘要。
- `latest.json`、`install.sh`：版本索引和安装脚本。

完整目录可上传到配置的下载根地址。安装脚本从该地址下载运行包，默认安装到 `~/.quin/runtime`，并在 `~/.local/bin` 创建 `quin` 命令。安装目录可通过 `QUIN_DIST_HOME` 修改，命令目录可通过 `QUIN_DIST_BIN_DIR` 修改。

旧 Lite 用户需要改用上述构建命令、环境变量和新的安装脚本。新安装不会删除旧 Lite 目录，也不会迁移或删除已有会话数据。

本地调试打包产物时，可直接解压运行，无需上传或安装：

```bash
quin_version=$(node -p "require('./dist/quin/latest.json').version")
mkdir -p dist/quin/debug
tar -xzf "dist/quin/releases/$quin_version/quin-$quin_version.tar.gz" \
  -C dist/quin/debug
# 默认启动 TUI
node dist/quin/debug/quin/bin/quin.mjs

# 启动 Web
node dist/quin/debug/quin/bin/quin.mjs --web \
  --workspace "$PWD" --port 3030 --no-open
```

浏览器打开 `http://127.0.0.1:3030`，即可验证同一后端服务托管 Web 页面和 Agent 的完整链路。该端口需要空闲；如正在运行 `pnpm dev:web`，可改用其他 `--port`。

## 仓库结构

| 目录                                                 | 职责                                       |
| ---------------------------------------------------- | ------------------------------------------ |
| `packages/desktop`                                   | Electron Main、Host、Renderer 与桌面打包   |
| `packages/web`                                       | Web 客户端                                 |
| `packages/server`                                    | HTTP / WebSocket 服务与远程连接            |
| `packages/quin-server-cli`                           | 独立 Server 启动与进程管理                 |
| `packages/ui`                                        | 共享 React 组件、hooks 与 Zustand 状态     |
| `packages/services`                                  | 业务服务与持久化                           |
| `packages/shared`、`packages/rpc`、`packages/client` | 共享协议和类型、RPC 框架、Agent 客户端 SDK |
| `packages/provider`、`packages/provider-node`        | Provider 公共能力与 Node 实现              |
| `apps/quin-cli`                                      | Agent CLI、TUI、运行时与工具               |
| `scripts`、`config`、`third-party`                   | 构建维护脚本、内置配置与第三方声明材料     |

## 项目声明

功能与优惠范围、维护规则、执行与数据风险，以及许可和第三方版权说明，详见 [NOTICE.md](NOTICE.md)。

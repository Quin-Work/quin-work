# Quin 迁移会话交接单（2026-11-06）

> 上一份交接：`2026-11-05-quin-migration-handoff.md`（R3 服务端 L0–L5 已完成，全仓 tsc 绿）。
> 本份聚焦 **2026-11-06 这一轮**：R3 桌面侧接线收尾 + 远程设备 UI 迁移。
> **git 全部由用户手动操作**（不建分支、不提交、不 stash/reset、不主动跑 git status）。

---

## 一、本环境（必须先读，中期不建这套跑不起来）

| 项 | 值 |
|---|---|
| 启动应用 | `cd /d/projects/Quin/quin-work && export PATH="/d/install/docker/docker:$PATH" && export DOCKER_HOST="tcp://172.27.215.171:2375" && pnpm --filter @quin/desktop dev:local-cli` |
| WSL | 发行版 `QuinRemote`（Ubuntu 24.04，systemd 已开） |
| SSH | `172.27.215.171:22222`，用户 `quin`/`quin`，私钥 `D:\install\ssh\quin_test` |
| Docker | daemon 在 WSL 内（TCP 2375），Windows CLI `D:\install\docker\docker`，测试容器 `quin-test` |
| 备份 | `D:\projects\Quin\_backup-r3\`（所有被替换的原文件 `.local`） |

**五个必踩的坑**（每条都真实浪费过时间）：

1. **5174 端口被旧 vite 占用时，dev 会静默失败或跑旧代码**。改完必须 `netstat -ano | grep ":5174 " | grep LISTENING` 确认是新进程；启动失败日志在 `%TEMP%\claude\...\tasks\<id>.output`。
2. **vite 会缓存 `@quin/client` 预构建**（`packages/desktop/node_modules/.vite`），依赖包源码改动后要删该目录。
3. **UI 说"不一样"→ 先实跑一遍看真实渲染，再读源码**。连续几轮我只读代码不跑，反复误判。
4. **界面上某块一直是加载态/空白 → 先查该模块依赖的服务进程日志**。移动端二维码空白最终发现是 `node:sqlite` 被 tsup 剥离导致配对服务崩溃，跟 UI 无关。
5. **批量字符串 replace 必须 `grep -c` 复核落盘**，出现过多次"脚本打印成功但文件没变"，以及把 JSX 改出语法错误。

---

## 二、本轮已完成（全仓 `pnpm typecheck` EXIT 0，oxlint 0 error）

### A. R3 桌面侧装配（服务端 → 桌面侧接线）

- 移植 10 个 `desktop/src/host/sourceServer*.ts`（4,517 行）+ `windowRemoteConnectionRegistry` 831→1,776 行 + `serverRemoteDuplexTransport.ts` + `services/session/controllerRemoteIdentityMigration.ts`。
- 补 `AppSettings` 4 字段、`IServiceAccessor` 若干字段、`@quin/server` 的 `./source-server` exports。
- Host 初始化：Directory / ConnectionManager / ManagementService 实例化并注册 `ISourceServerManagementService`；shutdown 加 `source-server-manager-dispose`。
- `source-settings` attachment scope 打通（手机端被 registry 明确拒绝）。
- server 直连分支加 `commitMembership`（成员关系落库）。

### B. 阶段 8 第 0 期：手机 RPC 安全前置

- `ServiceCollection` 加 `ServiceExposurePolicy`；`windowHostAttachmentRpcPolicy.ts` 给 `web-remote-replayable` 显式 allowlist（40 频道），MCP 按方法放行。

### C. 设置页「远程设备」

- 导航项按上游位置：`浏览器 → 远程设备(HardDrive 图标) → 电脑控制`；设置页移除「移动端」。
- 面板改为上游 `SourceServerManagementPanel`（自研 `QuinSourceServerPanel` 已删）。
- **「新建连接」走设备管理模式**：上游 `RemoteConnectionWizardChrome` 早已支持 `deviceManagement`（隐藏步骤条），开关来自 flow 的 `completion === "device-management"`。接线：`remoteConnectionDialogStore.requestOpen("device-management")` → Root → `<SSHDialog completion={...}>`。**实测已是截图里的单窗口表单**（SSH/Server/WSL/Docker tab + `user@host:22` + 取消/添加并连接，无步骤条）。

### D. 移动端远程控制

- 上游 `web-remote-control/`（10 文件）+ `components/mobile-ui/`（6 文件）整目录迁入；`WorkspaceWebRemoteControlTrigger` 指向上游 index。
- **二维码来源改本机局域网配对**（Quin 不接官方 relay）：`WebRemoteControlDialog` 加 `pairingUrl` state + `platform.mobilePairing` 的 `onStatus` 订阅与自动 `start()`；二维码取 `status.qrUrl ?? pairingUrl`。
- **relay 误报已消除**：`syncWebRemoteControlStatus` 在 `platform.mobilePairing` 存在时直接 return（第 135 行），实测日志中 `relay device did not reach QR-ready` 出现 0 次。
- 按钮 `disabled` 已改绑 `pairingUrl` / `platform.mobilePairing`。

### E. 顺带修复的真实缺陷

- **`tasksDatabase/startup.ts` 漏 await**：迁移已 async 但调用点没改，导致 `BEGIN IMMEDIATE` 后直接 `db.close()`。全量测试 16 个 `database is not open` 由此而来。
- **`node:sqlite` 被 tsup 剥离成 `sqlite`**：`packages/server/scripts/fix-node-protocol.mjs` 构建后补回 `node:` 前缀（`tsup.config.ts` 的 `nodeProtocol: "preserve"` 对多入口不生效）。

---

## 三、未完成（下次按顺序做）

### 1. 移动端「停止」按钮仍不可点 ⚠️

- 现状：复制链接已变可用态（截图佐证），**停止按钮仍是灰的**。
- 已改：`disabled={loading || (!platform.mobilePairing && status.status === "idle")}`。
- 两种可能：① 只做了页面刷新没重启，新代码没加载；② `loading` 卡在 `true`。
- **第一步**：重启（不要只刷新）后复验；若仍灰，在 `syncWebRemoteControlStatus` 前后打 `loading` 值日志，确认 early-return 是否真的跳过了 `setLoading(true)`。
- 另需：状态文案目前显示「未开启 · 未开启」，局域网模式下应显示 pairing 的「等待手机连接 / 已就绪」。

### 2. 新建连接弹窗组件统一 ⚠️

- 用户要求：**弹窗内所有控件用 Quin 现有组件**，不要原生控件，下拉统一。
- 现状：`RemoteConnectionFields.tsx`（1168 行，上游原件）里仍有原生 `<select>` / `<input>`；`docker.inputMode.select/manual` 那个分段控件样式也与 Quin 不一致。
- 做法：先 `grep -n "<select\|<input" packages/ui/src/RemoteConnectionFields.tsx` 列出清单，逐个换成 `@/components/ui/*` 下已有的 Select / Input / ToggleGroup。

### 3. 设备行「连接」按钮

- `onConnectProfile` / `onDisconnectSource` 未接（上游从 `remoteWorkspaceController` 取，Quin 没有该 controller）。

### 4. 更早的遗留（来自上一份交接单）

- 阶段 7 R3 的 L5 管理 UI（已用自研精简版替代，上游完整版依赖约 11,000 行，未迁）。
- 阶段 8 数据同步主体（第 1–5 期）。
- 阶段 9 版本 1.0.0 发布。
- v3.17.2 增量（方案 `2026-11-04-zcode-v3.17.2-migration.md` 已定稿待执行，36–55 人日）。

---

## 四、下次开工第一步

```bash
cd /d/projects/Quin/quin-work
./node_modules/.bin/tsc -b packages/rpc packages/provider packages/provider-node packages/shared \
  packages/services packages/client packages/server packages/quin-server-cli packages/ui \
  packages/web apps/dev-docs packages/e2e-report \
  packages/desktop/tsconfig.host.json packages/desktop/tsconfig.e2e.json
# 期望 EXIT 0

# 清理残留后启动（必须先确认 5174 空闲）
taskkill //F //IM electron.exe
netstat -ano | grep ":5174 " | grep LISTENING   # 有则 taskkill //PID <pid> //F
export PATH="/d/install/docker/docker:$PATH"
export DOCKER_HOST="tcp://172.27.215.171:2375"
pnpm --filter @quin/desktop dev:local-cli
```

然后按「三、未完成」的 1 → 2 顺序推进，每步**实机截图验证**再报完成。

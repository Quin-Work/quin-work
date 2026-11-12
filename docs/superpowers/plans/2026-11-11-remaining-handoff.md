# v3.17.2 收尾 · 剩余工作交接

> 生成时间：2026-11-11。前置文档：`2026-11-07-v3.17.2-handoff.md`（§8–§14 是已完成项的逐条台账）。
> 本文件只写**还没做完的事**，新会话从这里接手即可。

## 一、当前基线（2026-11-11 实测）

| 套件 | 结果 |
|---|---|
| bootstrap 全量 | **2922 passed / 21 skipped / 0 failed** |
| 根 `npx vitest run --project unit` | **16877 passed / 392 skipped / 0 failed**（1870 文件；删掉 5 个旧同步用例后计数） |
| `pnpm run test:unit`（含 CLI 三包与 fork-isolated） | **23673 passed / 516 skipped / 1 failed**——失败是既有的 `services/test/quinTaskIndexSyncer.test.ts`（高负载下 1 例，单跑 65/65 通过） |
| `apps/quin-cli/packages/adapters` | 2083 passed / 69 skipped / 0 failed（已挂到根 projects） |
| `apps/quin-cli/packages/contracts` | 329 passed / 0 failed（已挂到根 projects） |
| `apps/quin-cli/packages/core` | 4000 passed / 32 skipped / 0 failed（已挂到根 projects） |
| node:test（adapters / contracts / core / shared） | 283 / 41 / 186 / 1087，全 0 failed |
| `tsc -b`（主仓 + CLI + `desktop/tsconfig.main.json`）、preload、e2e、host | 0 错误 |
| `pnpm architecture:check` | 0 违规 |
| `pnpm run lint` | 139 warnings / 4 errors（全部是 `packages/ui`、`services` 的既有 `max-lines`） |

> **fork-isolated 三件事的处理结果（2026-11-11）**：
> - `desktop/test/windowsInstallerCompile.test.ts`：**真修**。用例只认 electron-builder ≤25 的 `targets/nsis/nsisUtil.js`
>   （`NSIS_PATH`/`NsisTargetOptions`），升到 26 后这些导出消失 → `nsisDir` 为 undefined。已改为双 API 解析
>   （旧 API 优先，否则用 `toolsets/windows.js` 的 `getMakeNsisPath`/`getNsisPluginsPath`），现稳定通过。
> - `services/test/quinAgentProcessManager.test.ts`（2 条）：判定为**负载敏感 flake**。当时机器上残留数十个僵死 node 进程
>   且同时跑过多次全量/构建，cleanup 的 3.5s 预算被调度打穿而报「process tree cleanup incomplete」；环境恢复后
>   单跑 48/48、全量也通过。**排查顺序**：先看 `Get-CimInstance Win32_Process -Filter "Name='node.exe'"` 有无残留，
>   再单跑该文件；不要为此放宽 `processTreeWaiter` 的生产预算。
> - 门禁命令 `--project unit` 本来就不含 fork-isolated。

## 二、硬约束（沿用，不可违反）

1. **git 全部由用户手动**：不建分支、不提交、不 stash/reset，连 `git status` 也别主动跑。
2. **不迁上游遥测**；`local-ttft` 同属观测类。
3. **不得改动 Quin Work 主界面布局**，只允许改状态语义与可见性判定。
4. 全程简体中文；超长文件（`SessionPane.tsx`、`v4-gateway.ts`、`migrations.ts`）一律 **Read + Edit**，不要用脚本猜行号。
5. 上游参照仓库：`D:\projects\ZCode`（CLI 包在 `apps/zcode-cli/packages/*`，其余在 `packages/*`）。

## 三、剩余工作

### A（唯一实质代码工作）阶段 8 第 4 期：settings 入口整合

> **执行结果（2026-11-11）：已完成。** 与计划不同的两处，见本节末尾「执行记录」。

**现状盘点（已核实）**：阶段 8 的第 2、3 期**其实已经完成**——`packages/services/src/data-sync/*` 与 `packages/ui/src/data-sync/{ui,domain,app}/*` 的文件清单与上游一一对应，抽查内容只差品牌与 lint 头；`packages/shared/src/remote-sync.ts`、`services/src/remote-sync/` 也在。目前只有「远程连接向导」一处接了新入口（`RemoteConnectionDialogContent.tsx:494` 的 `useDataSyncEntry()`）。

**待办**：

1. 把 4 个 settings 入口切到 `data-sync`
   - `packages/ui/src/settings/McpSettingsSection.tsx`
   - `packages/ui/src/settings/PluginsSection.tsx`
   - `packages/ui/src/settings/SkillsSection.tsx`
   - `packages/ui/src/settings/settingsPageConfig.ts`（上游把它作为「数据与统计」首项，仅桌面端显示，见上游该文件 174 行附近注释）
   - 上游同名文件已完全不含旧对话框引用，按 hunk 移植（**不要整文件覆盖**，Quin 的插件页/品牌分支有差异）。
2. 删除 7 个 Quin 专有的旧实现（上游已删）：
   - `settings/RemoteMcpSyncDialog.tsx`、`RemotePluginSyncDialog.tsx`、`RemoteSkillSyncDialog.tsx`
   - `RemoteSkillSyncResultList.tsx`、`RemoteSkillSyncSelectionList.tsx`、`RemoteSkillSyncTitle.tsx`
   - `RemoteSyncActions.tsx`
   - 删前先 `grep -rn` 全仓确认没有漏网引用。注意：`RemoteSyncActions.tsx` 的引用方就是 `McpSettingsSection` 与 `PluginsSection`（这两处迁完即可删）；`RemoteConnectionDialogContent.tsx` 用的是 `data-sync` 的新入口 `useDataSyncEntry()` / `DataSyncEntryDropdownButton`，不在删除面内。
3. 若 settings 侧需要新的导出（如 `DataSyncEntry`），从 `packages/ui/src/data-sync/index.ts` 补导出。

**验证**：
```bash
cd /d/projects/Quin/quin-work
./node_modules/.bin/tsc -b packages/ui packages/web
npx vitest run --project unit packages/ui/test
```
再桌面端手验 4 处入口（技能 / 插件 / MCP / 设置页首项）能打开数据同步对话框。

**坑**：`data-sync` 的对话框依赖 Host 侧 `requestDeviceSettingsAttachment` 等通道；Quin 的 `windowHostAttachmentRpcPolicy` 白名单已含相关频道（阶段 8 第 0 期做过），若新增频道要同步白名单。

**执行记录（2026-11-11）**

计划里两处判断与实测不符，按实测执行：

1. **旧实现的引用方是 5 处，不是 2 处**。除计划列出的 `McpSettingsSection` / `PluginsSection` / `SkillsSection` 外，还有 `WorkspaceHeaderSections.tsx`（上游已改 data-sync）与 `WorkspaceSidebarItem.tsx`（Quin 专有，无上游可参照）。这 5 处已全部切到 data-sync，旧实现才具备删除条件。
2. **「按上游 hunk 移植」不成立**。上游 3 个 settings 段的 `dataSyncSourceServerId` 来自 `settings-scope` 的「按设备分组的 Scope 菜单」，还依赖 `workspace-config-catalog`；Quin 这两个子系统都不存在（Scope 仍是「user + tab 平铺」）。因此改为：仍用 Quin 现有 Scope，从选中的远端 tab 反解设备。

**新增的前置能力（计划外，必要）**：`packages/ui/src/data-sync/ui/entryResolution.ts` 的 `useDataSyncEntrySourceServerId()`。
原因是 Quin 的远端 tab 仍带 legacy identity（`remote:ssh:…`），`resolveDataSyncEntrySourceServerId()` 只认 server 形态 identity，实测解析不出设备——直接用会让四处入口全部消失。该 hook 按三级顺序解析设备：

1. tab identity（server 形态）；
2. `sourceServerWorkspaceHistory` 的 legacy alias（与 data-sync 推送后刷新、Source 管理面板同一份映射）；
3. `connectionProfiles` 按连接目标反查（唯一归属才算数，避免按 host 猜错设备）。

`domain/entry.ts` 的 `resolveDataSyncEntrySourceServerId()` 相应新增可选 `{ workspaceHistory }` 参数。

**实际改动清单**

- 切到 data-sync 的入口：`settings/{SkillsSection,McpSettingsSection,PluginsSection}.tsx`、`WorkspaceHeaderSections.tsx`、`WorkspaceSidebarItem.tsx`。`settingsPageConfig.ts` 的 `dataSync` 首项**本来就有**（含 `DESKTOP_ONLY_SETTINGS_SECTIONS`），未改。
- 删除：7 个旧实现（`RemoteMcpSyncDialog` / `RemotePluginSyncDialog` / `RemoteSkillSyncDialog` / `RemoteSkillSyncResultList` / `RemoteSkillSyncSelectionList` / `RemoteSkillSyncTitle` / `RemoteSyncActions`）与 5 个只测旧实现的用例（`remoteSyncActions` / `remoteMcpSyncDialog` / `remotePluginSyncDialog` / `remoteSkillSyncDialog` / `remoteSkillSyncEntryVisibility`）。
- `useSettingsDataSyncEntry()` 新增可选 `workspace` 参数：设置页仍按 Scope 项目传本地↔远端映射（项目级 MCP/插件配置才推得到对应目录），行为与旧弹窗一致。
- 推送后刷新沿用 data-sync 的 `afterPush`（技能/插件/MCP 分类自带），Header/侧栏不再手工串联三套 refresh。
- 行为差异（与旧入口对比）：① 入口多覆盖 **docker**（旧入口只认 ssh/wsl，与 data-sync 口径对齐）；② 设备离线时按钮禁用，不再允许打开空弹窗；③ 设备解析不出时入口不显示（旧入口只要有 remoteSessionId 就显示）。

**验证（实测全绿）**：`tsc -b packages/ui packages/web` 0 错误；`oxlint`（改动文件 0/0，全量 139 warnings / 4 errors，比基线 141/4 少 2 条，4 个 error 仍是既有的 `max-lines`）；`pnpm architecture:check` 0 违规；全量根 unit **16877 passed / 392 skipped / 0 failed**（1870 files；基线 16928，差额为删掉的 5 个旧用例文件）。

**遗留**：`packages/desktop/test/e2e/.../conversation-session-plugin-remote-explicit-sync-workspace.test.ts` 是旧弹窗的端到端用例（`remote-plugin-sync-*` 复选框、「同步已选项」按钮、菜单文案「同步 Plugin」）。新弹窗选择器为 `remote-sync-row-*` / `remote-sync-push` / `data-sync-entry-plugins`，该用例需按新选择器重写（属 manual-review/pending，不在门禁内）。

### B 阶段 8 第 1 期尾巴：`packages/ui/src/workspace-config-catalog/`

> **结论（2026-11-11）：划掉，不需要迁移。** `grep -rn "workspace-config-catalog" D:/projects/ZCode/packages` 的消费方全部在 `settings/`（CommandsSection、HooksSection、SubagentsSection、McpSettingsSection、PluginsSection、SkillsSection、CommandForm、HookForm、McpServerForm、PluginScopeMenu）与 `settings-scope/`，**data-sync 一处都不引用它**。它属于「按设备作用域」子系统，与阶段 8 无关；将来若迁 settings-scope 再整目录搬。

### C 阶段 8 第 5 期（可选，8–10 人日）

marketplace 插件分类 + Linux 容器 E2E。口径见上游 `docs/remote/data-sync.md`。**不做也不影响前四期的功能闭环。**

### D D6 E2E 实跑（代码前置已全部就位）

用例：`packages/desktop/test/e2e/conversation-session/manual-review/pending/conversation-session-remote-draft-prewarm.test.ts`
静态校验已通过（`tsc -p packages/desktop/tsconfig.e2e.json`、`check-e2e-fixtures.mjs --spec <用例>`）。

还差 4 件**环境/接线**的事：

> **执行结果（2026-11-11）**：1–3 已完成并静态校验通过；4 与实跑受环境限制未做，见下。
>
> 1. ✅ **renderer 侧「按 Host 项目唯一 root 反解归属」回退**：新增 `packages/ui/src/root/draftProjectAttribution.ts`
>    （纯函数，多个项目共享同一 root / 已删除项目 / host 不匹配都不认定），
>    `composerDraftIntent.ts` 增加 `restoreComposerDraftProjectIntentFromProjectTree()`，
>    `Root.tsx` 的冷恢复在导航作用域没有记录时读一次 `projectService.readTree()` 兜底（I/O 失败只告警、不拦首屏）。
>    单测：`packages/ui/test/draftProjectAttribution.test.ts`（6 例）。
> 2. ✅ **项目侧栏**：用例首行 `seedSettings({ projectSidebarEnabled: true })`（默认 false，见 `project-sidebar/flag.ts`）。
> 3. ✅ **手机 Web 前端**：新增 `packages/desktop/scripts/e2e-mobile-web-server.mjs` + `pnpm --filter @quin/desktop e2e:mobile-web`；
>    `QUIN_E2E_MOBILE_WEB_ORIGIN` 默认仍指 `http://127.0.0.1:5173`。
> 4. ⛔ **SSH 夹具**：`ssh-remote-p0.ts` 已按 `QUIN_E2E_SSH_HOST/_USERNAME/_PASSWORD`（可选 `_PORT`/`_WORKSPACE_PATHS`）读取并在缺失时明确报错，**凭据需要你提供**。
>
> 实跑：`bash scripts/test-desktop-e2e-container.sh conversation-session-verified`。当前机器**没有 docker**（`docker: command not found`），
> 且没有 SSH 目标机，因此本轮无法实跑；代码侧前置已全部就位（`tsc -p packages/desktop/tsconfig.e2e.json` 与
> `check-e2e-fixtures.mjs --spec` 均通过）。

### E 待你拍板的产品问题（不阻塞，但会影响后续）

> **执行结果（2026-11-11）**：1、4、5 已落地；2、3 是行为/运维决策，本轮**未改代码**，给出结论与建议。

1. ✅ **媒体四件套的 `runtimeOutputSchema` 已补齐**（generate_image / generate_video / speak_text / transcribe_audio）。
   - `GenerateImageOutput` / `GenerateVideoOutput` 增加可选 `routing`（真降级时才有）；视频新增后台句柄形态并合成 `generateVideoRuntimeOutputSchema` 联合。
   - `tool-contracts.test.ts` 的「登记豁免」已删除，现在**全量强制**要求 runtime 输出 schema。
   - 新增 `apps/quin-cli/packages/core/tests/media-tool-output-contracts.test.ts`：逐一验证真实返回形状被接受、多余字段被拒。
   - **仍保留** provider 侧自由形状 `cost` / `audio` / `transcription` 的登记豁免：改成严格 properties 会改变发给 provider 的 schema，
     在没跑过真实 provider 的环境里风险高于收益。
2. **`createSession` 预留 task 事实**：维持上游设计。建议后续加「无 CLI 事实且超过 N 天」的惰性清理（读取列表时顺带删，不做后台任务），
   阈值与是否删除需要你定，本轮不动以免误删可恢复事实。
3. **`startNewTaskFromActiveWorkspace` 不继承归属**：**未改**。改成异步 `readTree` 会让 `startDraft` 之后的
   `persistV4ComposerDraft` 变成"归属晚一拍"，属于时序回归面；而 D1 的冷恢复兜底已经覆盖「重启后恢复」这一主要场景。
   若要把快捷键新建也覆盖，建议做成「先同步沿用已有归属，后台解析到唯一项目后再补写并刷新」的两段式，单独一轮做。
4. ✅ **CLI 三包已纳入根配置**：`vitest.config.ts` 的 `projects` 增加 `apps/quin-cli/packages/{adapters,contracts,core}`（各自配置照旧）。
   实测：329 / 2083 / 4000 passed，`pnpm test:unit` 现在覆盖它们（`--project unit` 仍只跑 `packages/*`）。
5. ✅ **`tsconfig.main.json` 的 5 个基线错误已清零**：autoUpdater 的 `channel` 用类型谓词收窄；genUiProtocol 夹具按合同只在 gen-ui 时显式传
   `contentKind`；两条 TS6305 是过期 `tsbuildinfo` 与 tsup 产物冲突，清缓存重建即消除。
   同时**把 `packages/desktop/tsconfig.main.json` 加进 `package.json` 的 `typecheck` 门禁**，src/main 的真实错误不再漏。

### F 真机验证清单（代码已就位，无法在 Windows CI 验证）

> **执行结果（2026-11-11）**：本轮**未做**——三条都必须在对应真机上跑（macOS 系统应用图标 / Windows 托盘与任务栏 /
> 手机端扫码远控），当前环境只有一台 Windows 开发机，无 macOS 主机、无可用手机端配对环境，也没有可运行的应用实例。
> 代码侧已由单测覆盖到能覆盖的部分（图标回退分支、托盘角标判定、`cmd` cwd 单行串联），下列各项仍需你在真机上逐条过一遍。

- **macOS**：B3 图标三层回退（Books 等只在 `Assets.car` 有图标的系统应用），日志应出现 `[editors] .icns 图标全透明，图标将回退到 NSWorkspace`；托盘应无红点。
- **Windows**：托盘无红点、任务栏 overlay 与 Dock badge 行为不变；编辑器/文件应用菜单图标与改动前一致；`cmd` 的 cwd 捕获（多行命令已改单行串联）在真实 Bash 工具调用链上正常。
- **手机端**：项目行「新建任务」带 `projectId`；远端草稿缺归属时发送按钮禁用。

## 四、工具与环境

```bash
cd /d/projects/Quin/quin-work

# 根 unit（packages/*）
npx vitest run --project unit

# bootstrap（独立 root；约 9 分钟，maxWorkers=3 稳定）
npx vitest run --root apps/quin-cli/packages/bootstrap tests --maxWorkers=3

# CLI 三包（已挂到根 vitest projects；下面单跑仍然可用）
npx vitest run --root apps/quin-cli/packages/{adapters|contracts|core}

# 全量（含 CLI 三包）
pnpm run test:unit

# node:test 套件（按包目录跑，脚本会自己找 tsx）
cd apps/quin-cli/packages/adapters && node ../../../../scripts/run-node-tests.mjs test

# 类型 / 架构 / lint
./node_modules/.bin/tsc -b packages/{rpc,provider,provider-node,shared,services,client,server,quin-server-cli,ui,web} apps/dev-docs packages/e2e-report packages/desktop/tsconfig.host.json
./node_modules/.bin/tsc -b apps/quin-cli/packages/{contracts,core,dynamic-workflow,bootstrap,cli,adapters}
pnpm architecture:check && pnpm run lint
```

**已知 flake（单跑必过，别当回归）**：`services/test/quinTaskIndexSyncer.test.ts`（高负载下 1 例）、`services/test/atomicFileUtils.test.ts`（时序锁）、`desktop/test/guarded-workflow.test.ts`。e2e 的 GitHub clone 用例需外网，慢时会在 300s 超时前被跳过。

**备份**：`D:\projects\Quin\_backup-r3\`（替换前的 gateway、删除的托盘角标测试与实现、各次尝试稿）。

## 五、已完成项索引

- 迁移主体（D1 gateway/生命周期/路由/门禁、A/B/C/D/E 各批、附加目录全链路、C6、B3、E1）→ `2026-11-07-v3.17.2-handoff.md` §8–§13
- 测试债清理（bootstrap 160→0、unit 72→0、CLI 三包 131/138→0、node:test 首次可跑）→ 同上 §10、§11、§13
- 本轮收尾（D6 前置、core 缺陷 ×5、Windows 缺陷 ×2）→ 同上 §14

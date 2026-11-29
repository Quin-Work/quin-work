# v3.18 剩余缺口收口记录（2026-11-27 晚）

承接 `2026-11-27-v318-zero-residue-review.md` 的 44 条 C。按用户要求「从第 1 项开始全部做完」，本批开了 6 条并行工作流 + 1 条最终收口。

## 一、已完成

### 1. 架构门禁修复（报告第 5 项）
- 新增 `scripts/architecture/resolver.mjs`：`@quin/*`、`@/*`、`#src/*`、`dist→src` 回映、workspace 通配；探针验证越界能被报出（探针已删）。
- 重写 `scripts/architecture/git-base.mjs`：`--base` → 环境变量 → CI → `@{upstream}` → 默认分支 merge-base → HEAD；复用既有 `selectDefaultBranchRef`，不重复实现基线选路。
- 门禁因此「睁眼」，暴露 **26 条既有真实违规**，全部按代码/策略修复、**未进 baseline**：
  - A 组 16 条：`architecture-policy.yaml` 把 `packages/rpc/src/index.ts` 登记为公开入口（包级入口，与 contract.ts 同源），顺带订正 `rpc/module.ts`、`CONTRACT.md` 里已过时的口径。
  - B 组 9 条：`plugin-ui` 的 `requires` 补 `services`（9 处中 2 处必须取 `IServiceAccessor`，bridge 公开面没有；同仓 gen-ui / managed-worktree-ui 等子模块本来就声明了）。
  - C 组 1 条：`usePluginUiOpenRequest` 改从兄弟文件导入，拆掉真环。
- 结果：`architecture:check` = 0 violations，`.architecture-baseline.json` 仍为空数组。

### 2. 工作区 MCP 信任（P1）——**代码与测试就绪，装配待拍板**
- 移植 `bootstrap/src/workspace-mcp-trust/{contract,digest,guard,index,module}.ts` + `shared/src/workspace-mcp-trust.ts`，8 例测试全通过（首次待确认→授权→允许、摘要变更重确认、未授权拒绝、guard 拒绝码、identity 隔离、store 锁与 schema）。
- **关键发现**：Quin 根本不读工作区 `.mcp.json`（项目级 MCP 只来自 `.quin/config.json` 的 `mcp.servers`）；且「project MCP 默认 trusted 并自动连接」是**既有产品决策**，被 4 条测试锁定。接闸门后这 4 条立刻失败，已回退装配、留注释。
- **需拍板**：A 保持开箱即用（先不接）／B 改成默认待确认（并改 4 条测试）。

### 3. native tool search（P2）——能力链打通，模式未翻转
- 新增 `adapters/src/model/tool-search.ts`；`contracts` 的 `requestCapabilities` 补到上游形状（`foldRemindersIntoToolResults` / `dropReasoningOnlyOrBlankAssistants` 可选）；`runner-options` 两个 header 组装点接入。
- **修掉一个真实漏点**：`prepareRequest` 重建请求时丢掉 `toolSearchEnabled`，导致头根本发不出去；`toLegacyRequest` 也漏了转发。wire 测试直接断言 `anthropic-beta` 出现在 `fetch` 的 headers 上。
- **未翻转产品行为**：`resolveToolSearchMode` 仍拒绝 native（Quin 只有 local）。剩余接线 5 点（`deferLoading` 转换、工具名分裂、handler 身份、两个请求形态开关消费、模式切换）已在报告列出。

### 4. P4 六处缺陷
| 项 | 结果 |
|---|---|
| `composerSubmissionSettlement` | 逐行移植 + 接到 `ConversationComposer`/`SessionPane` 三处发送；修掉「ACK 丢失 + 卸载导致正文重复归属」；8 例测试 |
| `ConversationImageFileMention` | **选择移植组件**（删引用会让 `useImageFilePreview` 变死代码）；顺带补 `mentionMarkdown` 的 `href`——否则图根本打不开 |
| `serviceAuthorityKey` | 移植并接入 subagents/Skill/clientScenes 四处缓存桶；5 例测试 |
| `sourceServerUpdateNotifications` | 343 行移植 + toast 变体 + 设置导航意图（补 `isSettingsSectionId` 的 `remoteDevices`）；11 例测试 |
| `pluginUiBackgroundRetention` | 页面注册表 + 回收流程 + 拆分超限文件；7 例测试。**本轮已补 shared `McpAppResourceMeta.backgroundRetention` 与 desktop `resourceMetaOf` 透传，开关现已可被声明激活**（未声明页面仍沿用「不强回收」，防止销毁 guest 内存） |
| `isRemoteConversationWorkspace` | 移植并在 CommandCenter 过滤远端无项目聊天；3 例测试 |

### 5. Windows runtime host（P1）
- `services/src/windows-runtime-host/{contract,index}.ts`（323 行）+ 回退编排 `quinAgentRuntimeHostSpawn.ts`；`quinAgentProcessManager` / `quinStdioTransport` 接线（关闭走 Job `close(deadline)` 而非 `taskkill`）。
- 原生 helper 源码 + CMake target 移植；`electron-builder` 的资源映射已补齐。
- **C++ 未在本机编译验证**（无 CMake/MSVC，`spawn cmake ENOENT` 已留档）。回退链完整：非 Windows / `QUIN_RUNTIME_HOST_DISABLE` / helper 缺失 / 握手失败 → 逐字回到原 `spawn + taskkill /T`，win32 降级 warn 带原因。

### 6. 项目侧栏远程树 18 件（P3）
判定：**a 可直迁 6 / b 需小前置 10 / c 排除 1 / A 已等价 1**。已落地 15 个文件（含 `useProjectTree` 477 行）。
- **纠正一条旧结论**：交接里「`useProjectTree` 依赖的 store/service 在 Quin 不是同一套」**已过时**（`removeTaskState` / `taskListVersion` / `onDynamicWorkspaceEvent` 俱全），只需补 3 处小前置（`windowControllerTaskListRegistry` 的 directory/source revision + activities、`mergeProjectTrees` 的 `onlineHostIds`、`RemoteWorkspaceSession.workspaceIdentity`）。
- 窗口级目录 owner 已换成 `useProjectTree`，`directory/availability/onlineHostIds/hostReadErrors` 从「恒空」变成真实数据；未读信号改由它内部挂载（删掉重复的 `UnreadSignalBridge`）。
- **未挂载 4 件**：`useProjectTaskNavigation` / `useProjectFileTree` / `useProjectConnectionDiagnostics` / `RemoteProjectDetailsPopover`——需要 Root 注入远端导航回调与在途重连集合，属主窗口 shell 接线。
- **顺带修掉一处真故障**：5 个语言包的 3 条文案把 `\n` 写成真实换行（生成脚本 `add-i18n-keys-extra.mjs` 的问题），语言文件本身非法，`typecheck` 一度是假绿。

## 二、仍需拍板

1. **MCP 信任**：A 不接（保持开箱即用）／B 接（改 4 条测试）。
2. **远程树 4 件挂载**：要不要把 Root 的远程导航回调接进 `ProjectSidebarMount`（会动主窗口 shell）。
3. **`packages/ui/src/**/*.test.ts` 是否纳入门禁**：现在根 vitest 只收 `packages/*/test/**`，plugin-ui 的一批既有用例日常从不执行。

## 四、第四批（用户拍板后收尾，2026-11-27 深夜）

1. **MCP 信任接上 + 授权入口闭环**：`create-app.ts` 用 `guard(rawMcpPort)`，`untrustedProjectMcpServers` 由 gate 真实产出；协议方法 `workspace/mcp/trust/{inspect,set}`（shared schema 同名）+ 设置页 MCP 行内「信任 / 拒绝 / 撤销」+ 投影时重读（选方案①，不接事件面）。装配时修掉一个真 bug：`guardPort` 曾把「准入未读出」的**非工作区** MCP 也标成 untrusted。
   **遗留**：`trusted=false` 对未授权摘要幂等（刷新仍显示待信任，只有失败 toast）；已连接会话的工具可见性要等下次连接；`onAdmissionChanged` 仍 no-op。
2. **远程树 4 件已挂载**：新增 `ProjectSidebarHostProps` 能力包 + `RemoteProjectRowDetails` 载体；远端任务导航走连接门、文件树目标解析、连接诊断、行内详情浮层全部生效，5 例新测试。
   **遗留**：`fileTreeOpenRequest` 通道 owner 仍在 `WorkspaceSidebar`（双挂会开两次文件树）；`remoteWorkspaceRecoveryByWorkspaceKey` 在 Root 无生产者（详情浮层不显示「自动恢复第 N 次」）。
3. **`packages/ui/src/**/*.test.ts(x)` 已纳入门禁**：全仓新收集 23 个文件（ui 10 / desktop 7 / services 4 / shared 1 / client 1），**首跑即全绿，无需改任何用例**；`packages/ui` 从 1129→1139 文件、9555→9621 用例。
4. **工具链与 runtime host 已构建**：MSVC 本机已存在（`C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools`，未装 winget、无 UAC）；CMake 4.5.1 portable 装到 `D:\install\cmake`（SHA256 校验通过）；`quin-runtime-host.exe` 已产出（167424 B）+ `build.json`；原生 acceptance 全 PASS（graceful/tree/root-exit/control-loss/helper-loss/cancel/ownership）。
   踩坑：acceptance 的 `argv[1]` 是 runtime host 而非 installer helper（源码变量名误导），传错会静默挂死。

**第四批终态**：`architecture:check` 0 / `typecheck` 0 / `lint` 0 error·145 warning / `vitest packages/ui` 1139 文件·9621 用例 0 failed / bootstrap 3039 passed（仅外网类残红）。

## 三、验证状态（最终，2026-11-27 17:30 实测）

```
pnpm run typecheck            0 error（20 个 project + session-control noEmit）
pnpm run lint                 0 error / 145 warning（基线持平）
pnpm run architecture:check   0 violations / baseline 0（新 resolver 已真实生效）
pnpm run i18n:check           UI 9040 键 / CLI 190 键，2 语言完全对齐
vitest packages/ui           1128 files / 9550 passed / 0 failed（连跑两次，第二次晚于最后一次 ui 源码改动）
vitest bootstrap/tests       3039 passed / 0 failed（第 2 次全量；3 次运行无同一用例重复失败）
vitest core/tests            4151 passed / 0 failed
```
bootstrap 残红全部归类为环境类：`marketplace-import-e2e` 需外网（第 2 次自行 skip）、residency 收尾计数为负载时序、`skills.test` 缺 `docx` 为 Windows 高并发下插件 seed 瞬态失败后静默降级（单跑 4/4 通过）——后者若 CI 复现频率升高，值得查 seed 路径是否吞了 fs 瞬态错误。

**出包唯一前置**：`packages/desktop/bundled-tools/win32-x64/runtime-host/` 目前只有 installer helper，**没有 `quin-runtime-host.exe`**；`electron-builder` 的新映射会被 `appFileCopier` 静默跳过（不报错）。出包验收前需在装好 VS/cmake 的机器上跑 `node scripts/build-windows-runtime-host.mjs --ensure`。


# v3.18 零残留复核报告（2026-11-27）

> 结论先行：**此前「55/55 C 类完成 = 零残留」的说法口径过窄，不成立**。用同一个脚本对全部 559 条重新逐条判定后，仍有 **44 条被判定为 C（真缺）**，其中约一半可归入既定排除口径或依赖已排除子系统，另一半是**从未登记过的真实缺口**。

## 一、复核方法

- 脚本：`D:/projects/Quin/.audit/missing-substantive.mjs`（与 §7.7 同一份，2026-11-27 重跑 = **559**，本轮开工时 614）。
- 展开：`.audit/build-inventory.mjs` → `audit-inventory.txt`（559 条）。
- 判定：切成 5 份（`.audit/chunk-{1..5}.txt`），5 个只读代理逐条给出 `A 已等价 / B 排除 / C 真缺 / D 仅测试`，结果在 `.audit/verdict-{1..5}.tsv`（每条含依据与 Quin 对应物）。
- 判定口径沿用 §7.7：B = 遥测/官方服务/远程登录/官方插件/relay v2 多设备/语音 ASR/local-ttft/内存诊断/资源采样/e2e 等。

## 二、总体分布

| 判定 | 条数 | 含义 |
|---|---|---|
| A 已等价 | 113 | Quin 用不同结构实现了同一能力（TSV 里逐条给了 Quin 对应文件） |
| B 排除 | 134 | 按口径不做 |
| **C 真缺** | **44** | 需逐条裁决，见 §三 |
| D 仅测试/夹具/脚本 | 268 | 不补产品代码 |

分片：C1 A24/B46/C4/D38；C2 A10/B39/C7/D56；C3 A51/B26/**C30**/D5；C4 A19/B19/C2/D72；C5 A9/B4/C1/D97。

## 三、44 条 C 的裁决

### 3.1 归入既定排除口径（12 条，建议判 B，无需动作）

| 条目 | 理由 |
|---|---|
| `core/runtime/session-features/{session-features,contract}.ts` | 唯一产出是出站 `x-zcode-session-features` 官方统计头 → 用量统计口径 |
| `desktop/main/web-remote-relay/webRemoteControlActionRequests.ts`、`webRemoteControlRendererAction.ts` | 手机动作请求，挂在 relay v2 payload 通道 |
| `services/window-project-directory/{contract,index}.ts` | 窗口级项目目录三频道，手机项目树专用 |
| `services/zcode-agent/resident-rows-range/contract.ts` | 手机任务列表 `resident-only` 预载 |
| `ui/project-sidebar/useWebRemoteControlRendererActions.ts` | 同上（renderer 动作） |
| `web/src/web-remote-control/app/webRemoteControlTaskView.ts` | 手机 task-view 发布方；Quin 已改用 `activeWorkspaceKey` |
| `ui/remote/remoteWorkspaceController.ts` | §7.3-2 已判死代码（上游 `open-conversation` 硬拒绝） |
| `ui/hooks/useComposerConnectionSwitch.ts`、`lib/composerPlanGroups.ts`、`lib/providerFamilyConnectionTransition.ts`、`hooks/usePlanIdentitySnapshot.ts` | 套餐/计划身份切换（§一 已排除的 Coding Plan 家族） |
| `ui/voice-input/ui/useMicrophonePermissionGuide.ts` | 依赖语音输入；Quin 走自配 STT，权限引导无挂载面 |

### 3.2 真实产品缺口（需排期）

**P1 安全 / 进程健壮性（3 个能力、5 个文件）**
- `bootstrap/src/workspace-mcp-trust/{contract,index}.ts`——工作区 `.mcp.json` 声明服务器的信任审查（摘要持久授权、摘要不符即拒）。Quin 只有 `workspace-hook-trust`（hooks）与 `officialMcpTrust`（官方 MCP），**工作区声明的 MCP 目前无人看守**。
- `services/windows-runtime-host/{contract,index}.ts` + `scripts/windows-runtime-host/main.cpp`——Windows Job 对象托管（suspended 启动、`KILL_ON_JOB_CLOSE`、1800ms 宽限回收）。Quin 现状是 `taskkill /T`，孤儿进程防护明显更弱；需编译原生 helper。

**P2 模型能力（1 条）**
- `adapters/src/model/tool-search.ts`——native tool search（`anthropic-beta: advanced-tool-use-2025-11-20` 注入 + 能力解析 + 两个请求形态开关）。Quin 只有 local 实现（`core/tool/handlers/tool-search.ts` 注释自证），contracts 的 `requestCapabilities` 只有 `toolSearch` 一个字段。

**P3 项目侧栏的远程树（18 条，最大一块）**
`OfflineRemoteProjectRows` / `ProjectSidebarNavigation` / `RemoteHostSection` / `RemoteProjectMenu` / `RemoteProjectPicker` / `RemoteProjectDetailsPopover`（popover 壳）/ `RemoteConnectionProgressSection` / `remote-navigation` / `remote-project-connection` / `project-file-navigation` / `useProjectConnectionDiagnostics` / `useProjectFileTree` / `useProjectPinIntent` / `useProjectRemoteSync` / `useProjectTaskNavigation` / `useProjectTree` / `useRemoteWorkspaceConnectionGate` + `useProjectRemoteSync.tsx`。
特征：全部依赖上游的 window-controller 数据面与远程连接控制器；Quin 现在的 `useProjectSidebarTree`（30 行只读投影）替代了 `useProjectTree`，其余 17 件从未移植。**是否补，取决于你要不要「侧栏里直接看/连/同步远程设备项目」这一整套体验**。

**P4 单点缺陷与小件（5 条）**
- `ui/v4/composer/composerSubmissionSettlement.ts`——ACK 丢失 + composer 卸载导致正文重复归属的真实 bug 修复。
- `ui/v4/ConversationImageFileMention.tsx`——组件缺失，但 `image-preview-editor/module.ts` 仍把它列为 public entrypoint（悬空引用）。
- `ui/store/serviceAuthorityKey.ts`——§7.7.2 已记的跨 RPC 复用缺陷。
- `ui/root/sourceServerUpdateNotifications.ts`——Source Server 更新提示。
- `ui/plugin-ui/app/pluginUiBackgroundRetention.ts`——插件 UI 后台保留（4 页 / 30 分钟）。
- `ui/conversation-workspace-target/purpose.ts`——缺 `isRemoteConversationWorkspace`，CommandCenter 会把远端无项目聊天列进候选。

### 3.3 复核中顺带发现的「非 C 但真实」问题（代理在 D/A 依据里标注）

- `scripts/architecture/resolver.mjs`：Quin 的 `resolveImport` **只解析相对路径**，跨包 `@quin/*`、`@/`、`#src/*` 一律返回 null——即上游 2026-09 修掉的「依赖规则全失明」bug 在 Quin 仍在，`architecture:check` 的跨包规则实际不生效。
- `scripts/architecture/git-base.mjs`：只有 `git diff --name-only HEAD`，缺 merge-base / added-files / 准入过滤 → CI 与本地基线不一致。
- core tool-search 仅 528 行（上游 711 + description 134），缺 goal 校验、结果预算、轨迹公告（4 个上游测试为此存在）。
- `context-refresh` 上游 17 个导出 vs Quin 6 个（缺环境变更、技能清单、compact 前置公告等）。
- `core/context/instruction-files.ts`：Quin 内联了渲染，但缺「指令变更公告」（冷恢复回放用）。

## 四、验证状态（本批已落地部分）

```
pnpm run typecheck 0 · lint 0 error/145 warning · architecture:check 0 · i18n:check 9030 键
packages/ui 9512 passed / 249 skipped · bootstrap 3028 passed（3 例环境类）
dynamic-workflow 2591 · core 4149 · desktop C3 回归 73
```

## 五、建议

1. **P1 安全两项立刻排**：工作区 MCP 信任（纯 TS，无原生依赖）+ Windows Job 托管（含原生 helper，工作量较大）。
2. **P2 tool-search** 属模型能力，随下次「模型适配」批次做。
3. **P3 远程项目树 18 条**要不要做，需你定：它是「侧栏直接操作远程设备项目」的一整块体验，不是补几个文件。
4. **P4 的 6 条**建议按 bug 优先（`composerSubmissionSettlement` 是真实缺陷、`ConversationImageFileMention` 是悬空引用）。
5. **§3.3 的两个架构脚本 bug** 建议单独修——它们让现有门禁「看起来绿、实际失明」。

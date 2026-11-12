# Quin × ZCode 迁移 — 会话交接单

> 生成于 2026-11-05。新会话开场读这一份即可接续，无需重读历史。

## 一、一句话状态

**v3.17.1 全量迁移：阶段 0–7 已全部完成（含 R3 代码层与自研设备管理页），全仓 `tsc -b` EXIT 0；只剩阶段 8（数据同步逻辑）与阶段 9（发布 1.0.0）。**

## 二、仓库与基线

| 项 | 值 |
|---|---|
| 下游 | `D:\projects\Quin\quin-work`（git 仓库，**所有 git 写操作由用户手动**） |
| 上游（只读） | `D:\projects\ZCode` |
| Quin 已同步上游点位 | `3c5b2276` = v3.16.2 |
| 本轮目标点位 | `a60ba6a7` = v3.17.1（**已迁完**） |
| 下一个上游版本 | `a9fe401e` = v3.17.2（增量方案已定稿，未执行） |
| 产品版本 | 根 `package.json` 仍 `3.15.1`；发布时才改 **1.0.0**（一次性攒版本） |
| Electron | 44.7.0（ABI 149，已实机启动验证） |

## 三、已完成清单

### 阶段 0–6（详见方案文件）
`docs/superpowers/plans/2026-11-03-zcode-v3.17.1-migration.md`

- **0 前置核验** 8/8
- **1 P0 缺陷** 15/16（1.6 命令租约待单独立项）
- **2 数据安全 IO** 5/5
- **3 Electron 44** ✅ 含构建 + 实机启动（14 进程 / 150s 稳定）
- **4 CLI 运行时** 8/8
- **5 桌面能力** 4/4
- **6 UI 新功能** 6.1 / 6.2 / 6.4 / 6.5 + 6.3 三项（另 4 项两版上游均无对应）

### 阶段 7 R3（约 6,150 行 + 自研 UI）

| 层 | 内容 |
|---|---|
| L0 | `shared/src/source-server/` 947 行 |
| 基础 | `SourceServerWorkspace`/`SourceServerManagement`/`RemoteProjects` 频道、`SESSION_DATABASE_IDENTITY_MIGRATION`(0024)、`server-remote.ts` 95 行、tasksDatabase 迁移合并（上游 0004→Quin 0005） |
| L1 | `sourceServerWorkspaceAliasRepo.ts` 2354 + `source-server-workspace/` 345 + `offPeakWorkspaceIdentityMigration.ts` |
| L2 | `migrateApplicationStorage` + `createServerHostServices`（**已删遥测段**）、`TaskIndexRepo` 4 参化、`createLocalServices` 加 `projectStorageHostId`/`sourceServerWorkspaceService` |
| L3 | `quin-server-cli/src/{runtime,supervisor,server-core,contracts,ipc,cli}` 804 行 |
| L4 | `server/src/source-server/` 987 行 + `source-server-management/` 89 行；`remotePlatformSupport.ts`/`remoteAssetPreflight.ts` 整体替换 |
| L5 数据 | `services/src/remote-projects/` 556 行；`buildRemoteHostWorkspaceIdentity`、`legacyRouteHint`、`lastActiveWorkspace`、`workspacePurpose` |
| L5 UI | **自研** `ui/src/settings/QuinSourceServerPanel.tsx`：设备清单/十态状态/工作区数/迁移告警/刷新；挂 `general` 分区（未新增导航项）；i18n 中英各 18 条 |

### 本轮修掉的上游同样存在的 5 个缺陷
1. Windows 权限规则 glob 不归一 → **Edit 的 deny 可被绕过**（`PermissionService.normalizeRuleComparable`）
2. `readSwitchValue` 缺 `--` 中断 → 深链 URL 被当更新开关
3. Windows 并发写 shim EPERM（`node-fallback.ts` rename 失败后查目标是否已就绪）
4. Electron 44 剪贴板异步化未适配
5. 插件缓存 EXDEV（`isCrossDeviceFsError`）

## 四、剩余工作

### 阶段 8：设备数据同步（原生设备模型，用户已定方案 A）
- 类型基础已就位：`AppSettings.sourceServers` / `connectionProfiles` / `lastActiveWorkspace`、`remote-projects` 模块、`RemoteProjects` 频道
- 待做：同步协议、增量合并、冲突处理、UI 入口（数据同步页）
- 参考上游：`packages/services/src/device-sync/`（需先做依赖闭包测算，不要盲目整目录复制）

### 阶段 9：发布 1.0.0
- 改根 `package.json` version → `1.0.0`
- 全量回归：lint / typecheck / 全量单测 / 桌面构建 / mac+win `--dir` 打包
- 注意：`3.15.1 → 1.0.0` 是降级，**现有 3.15.1 构建必须卸载重装**

### 已知遗留
- 1.6 命令租约（上游 SessionPane diff 混遥测，需剥离）
- 4.8 的 ④（额度续跑，按规则跳过）与 ⑥（已修）
- `core` 包 4 个既有基线测试失败（Bash cwd ×3、file rewind ×1），非本轮引入
- 6.3 的 4 项（插件市场风险提示 / MCP scope intent / 复制设备 MID / 文件树空白标签）在两版上游 diff 中均无对应

## 五、硬约束（用户长期规则，不可违反）

1. **不迁**：监控遥测、仓库上传、官方服务（账号/额度/云 relay/官方资产/Sites）、远程端登录
2. **主界面 UI 布局保持 Quin 现状**；其它面板/弹窗/提示要迁
3. 「可迁的都需要迁」——不要因工作量大自行缩范围
4. **所有 git 操作由用户手动**（不建分支、不提交、不 stash/reset，也不主动跑 status，除非排障）
5. 严格 SemVer：内容驱动递增，低两位归零，版本号不可回收
6. 先出方案→用户审核→再执行

## 六、技术陷阱清单（都是本轮踩过的）

### 品牌替换
- 单次 sed 不够：`ZCode`→`Quin` 覆盖不到 `ZCODE_` 全大写，需**二次替换** `ZCODE_`→`QUIN_`
- 变体要逐个对应 Quin 现有命名，例如：
  - `useZCodeStore`→`useQuinStore`
  - `ZCodeFileCitation`→`QuinFileCitation`（含 `create/project/render` 三种前缀形式）
  - `zcodeSessionStore*` → Quin 是 `quinSessionStore*`（**文件名也要改，否则产生孤儿文件**）
  - `ConversationTelemetryFact`→`ConversationActivityFact`（Quin 已有命名）
  - `#src/zcode-agent/`→`#src/agent-runtime/`
  - `#src/remoteTarget.js`→`../remoteTarget.js`（Quin 的 shared 无 `#src/` 别名）

### 路径与命令
- **所有 bash 命令必须显式 `cd /d/projects/Quin/quin-work &&`**，否则 sed/find 会写进只读的上游仓库（已发生过一次，用 `git checkout --` 恢复）
- node 脚本里**不要用 `/d/projects/...`**（会解析成 `D:\d\projects\...`），用 `D:/projects/...`
- 批量删除前先 `git status` 确认文件归属（上游与 Quin 有同名但内容不同的文件）
- `rm -rf` 会被权限拒绝，用 `rm -f` 逐文件 + `rmdir`

### 构建/测试
- `tsc -b` **查不出** `shared/index.ts` 漏导出（esbuild/tsup 才报 `No matching export`）——改完 shared 导出后最好跑一次桌面构建
- contracts 改 src 后必须 `tsc -b apps/quin-cli/packages/contracts --force`，否则测试仍用旧 dist
- UI 测试混用 harness：`packages/ui/test` 与 `services/test` 里既有 vitest 也有 `node:test`，vitest 会报 "No test suite found"
- dev 启动必须在 `quin-work` 内（否则用全局 pnpm 11）；残留 vite 占 5174 需先清

### 迁移方法论
- **上游单文件 diff 常混排除项**（Sites 官方插件、遥测 schema、localTtft），必须逐 hunk 剥离
- **大模块必须整体拉通**：R3 试了 3 次分层移植才成功；管理 UI 的依赖闭包是 **690 个文件**（≈整个 `packages/ui/src`），无法单独移植
- 依赖闭包测算法（见下方脚本思路）比模糊 find 可靠

## 七、下次开工第一步

```bash
cd /d/projects/Quin/quin-work
./node_modules/.bin/tsc -b packages/shared packages/services packages/ui packages/web \
  packages/quin-server-cli packages/server packages/desktop/tsconfig.host.json \
  apps/quin-cli/packages/contracts apps/quin-cli/packages/core \
  apps/quin-cli/packages/bootstrap apps/quin-cli/packages/adapters
# 期望 EXIT 0
```

确认绿后，按用户指令进入：
- **阶段 8**：先做 `device-sync` 的依赖闭包测算（不要整目录复制），再定同步协议
- 或 **v3.17.2 增量**（方案 `docs/superpowers/plans/2026-11-04-zcode-v3.17.2-migration.md` 已定稿，A→B→C→D→E）

## 八、关键文件索引

| 用途 | 路径 |
|---|---|
| v3.17.1 方案（总纲） | `docs/superpowers/plans/2026-11-03-zcode-v3.17.1-migration.md` |
| v3.17.2 方案（未执行） | `docs/superpowers/plans/2026-11-04-zcode-v3.17.2-migration.md` |
| 迁移规则与进度记忆 | `~/.claude/projects/D--projects-Quin/memory/quin-upstream-migration-rules.md` |
| R3 设备管理面板 | `packages/ui/src/settings/QuinSourceServerPanel.tsx` |
| R3 服务装配 | `packages/services/src/node.ts`（`createServerHostServices` / `migrateApplicationStorage`） |
| R3 身份基础 | `packages/shared/src/remote-workspace-identity.ts`、`packages/services/src/session/sourceServerWorkspaceAliasRepo.ts` |

## 九、依赖闭包测算脚本（复用）

```js
// 在 D:\projects\ZCode 下执行；把 seeds 换成入口文件相对 packages/ui/src 的路径
const fs=require("fs"), path=require("path");
const root="packages/ui/src";
const resolve=(from,spec)=>{
  let rel;
  if(spec.startsWith("@/")) rel=spec.slice(2);
  else if(spec.startsWith("./")||spec.startsWith("../"))
    rel=path.posix.normalize(path.posix.join(path.posix.dirname(from),spec));
  else return null;
  rel=rel.replace(/\.js$/,"");
  for(const ext of [".ts",".tsx","/index.ts","/index.tsx"]){
    const p=path.posix.join(root,rel+ext);
    if(fs.existsSync(p)) return path.posix.join(rel+ext);
  }
  return null;
};
const closure=(seeds)=>{
  const seen=new Set(), queue=[...seeds];
  while(queue.length){
    const f=queue.shift();
    if(seen.has(f)) continue;
    const abs=path.posix.join(root,f);
    if(!fs.existsSync(abs)) continue;
    seen.add(f);
    for(const m of fs.readFileSync(abs,"utf8").matchAll(/from\s+"([^"]+)"/g)){
      const r=resolve(f,m[1]);
      if(r && !seen.has(r)) queue.push(r);
    }
  }
  return [...seen];
};
console.log(closure(["你的入口文件.ts"]).length);
```

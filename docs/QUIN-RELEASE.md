# Quin Work 发版操作手册

> 流水线：`.github/workflows/release.yml`（三平台矩阵 / 5 个文件含 SHA256SUMS；Windows arm64 已停用）。
> 产物集与上游产品对齐：**不产** Linux、CLI SEA、`latest*.yml`、COS 镜像。
> 版本号唯一来源：根 `package.json` 的 `version`。

---

## 一、一次性准备（推仓库后做一次）

| # | 操作 | 说明 |
|---|---|---|
| 1 | 推送仓库到 GitHub | 私有/公开均可 |
| 2 | Settings → Actions → General | 保持默认；workflow 已声明 `permissions: contents: write` |
| 3 | ~~`windows-11-arm` runner~~ | **已停用**：该 runner 仅在公共仓库免费，私有仓库需付费 larger runner，已从矩阵里注释掉。将来配好再按 `release.yml` 顶部注释恢复 |
| 4 | 无需 Secrets | 当前不接官方服务、不签名 |
| 5 | （可选）代码签名 | mac 需 Developer ID、win 需 Authenticode；不配也能出包，安装时 Gatekeeper / SmartScreen 会拦一下 |

---

## 二、每次发版

### 1. 改版本号

根 `package.json` 的 `version` 是唯一权威。按本项目约定：

- 严格 SemVer，**按内容递增**（不按上游来源）；
- 低两位必须归零，版本号不可回收（`3.0.0` 用过就不能再用）。

### 2. 提交并推主分支

```bash
git add <按批次拆分的路径>
git commit -m "chore: release v<version>"
git push origin main
```

> 工作树里若还有未拆分的批次（v4.0.0 迁移等），先按 `2026-12-03-handoff.md` §六 的建议拆 commit 再发版。

### 3. 打 tag（触发流水线）

```bash
git tag v<version>        # 必须与 package.json version 一致，例如 v3.0.0
git push origin v<version>

git push origin --delete v2.2.0
git tag -d v2.2.0
```

tag 与版本号不一致会让**每个平台**在构建前直接失败（防发错版本）。

#### 打错 tag 的删除方法

tag 打错（版本号写错、与 `package.json` 不一致、或误推了已有版本）时按顺序清理，**先取消流水线 → 删 Release → 删远端 tag → 删本地 tag**：

1. **流水线还在跑就取消**：Actions → Release → 对应 run → Cancel workflow。并发组按 ref 隔离（`release-${{ github.ref }}`），旧 tag 的 run 不会被新 tag 顶掉，必须手动作废。
2. **已生成 GitHub Release 的话先删 Release**（只删 tag 不删 Release 会留下悬空 Release）：
   - 页面：Releases → 该 Release → Delete
   - 或者 `gh release delete v<wrong> --yes`（连 tag 一起删可加 `--cleanup-tag`）
3. **删远端 tag**：`git push origin --delete v<wrong>`
4. **删本地 tag**：`git tag -d v<wrong>`
5. **确认删干净**：`git ls-remote --tags origin | grep 'v<wrong>'` 应无输出。
6. **改对版本号后重新打**：先把根 `package.json` 的 `version` 改对并推 `main`（tag 必须等于 `package.json` 的 `version`，prepare 阶段会校验），再 `git tag v<正确版本>` + `git push origin v<正确版本>`。

> 版本号按本项目 SemVer 约定不可回收：删 tag 只是撤掉这次误触发，不要拿已发过的版本号换内容再用。

### 4. 流水线执行顺序

```
prepare   → 读根版本号 + 生成平台矩阵
package×3 → macos-14 / macos-15-intel / windows-latest
release   → 校验产物集（必须 5 个）→ 生成 SHA256SUMS → 挂 GitHub Release
```

### 5. 下载产物

Release 页面：

```
Quin Work-<version>-mac-arm64.dmg / .zip
Quin Work-<version>-mac-x64.dmg  / .zip
Quin Work-<version>-win-x64.exe
SHA256SUMS
```

> Windows arm64（`win-arm64`）已从矩阵停用，产物集为 5 个文件（4 安装包 + 校验单）。

校验：`sha256sum -c SHA256SUMS`

---

## 三、只发部分平台 / 补发

Actions → **Release** → *Run workflow*：

| 输入 | 取值 |
|---|---|
| `platforms` | `all`，或 `mac-arm64,mac-x64,win-x64` |
| `release_tag` | 留空 = `v<package.json version>`；补发旧版填 `v3.0.0` |
| `attach_release` | `true` 挂 Release；`false` 只构建产 artifact |

手动触发时，release 阶段按**实际选择的平台数**校验，不会误挂半个版本。

---

## 四、常见坑

1. **tag 与 package.json 不一致** → 构建前失败（设计如此）。
2. **`windows-11-arm`（win-arm64）已停用** —— 该 runner 仅在公共仓库免费，私有仓库需付费 larger runner；不配的话 job 会无限 queued，`release` 的 `needs` 永远不满足，导致**所有平台都构建完了但 Release 和 SHA256SUMS 不生成**（`fail-fast: false` 只防止相互取消，救不了依赖关系）。
   - 当前矩阵已只剩三项，正常发版即可；
   - 恢复方法：`release.yml` 顶部注释里写了——取消 `all_plats` 中那一行的注释，并把 release 阶段默认平台串补回 `win-arm64`；
   - 若临时手动填 `win-arm64` 触发，`prepare` 会以 `unknown platform(s)` 直接失败（防止误以为能发）。
3. **不产 `latest.yml`** → electron-updater 不走 GitHub，客户端更新走服务端 manifest provider。
4. **不产 Linux / CLI SEA** → 与上游一致，别加。
5. **未签名包**：mac 用户右键「打开」，win 有 SmartScreen 提示；要消除必须配证书。

---

## 五、本地预检（发 tag 前强烈建议）

### 1. 门禁

```bash
pnpm typecheck        # 期望 0 error
pnpm run lint         # 期望 0 error（warning 为既存基线）
pnpm run test:unit    # 或至少 services / ui / shared / bootstrap
```

> release workflow **只跑 typecheck，不跑单测**。

### 2. `TS6305 ... has not been built` 报错处理

现象：`typecheck` 报 `packages/desktop/src/preload/index.ts ... TS6305: Output file 'out/app-control-navigation/contract.d.ts' has not been built`。

原因：`tsconfig.app-navigation.json` 的 tsc 产物在 `out/` 下，而它的 `tsbuildinfo` 曾在仓库根；只要 `out/` 被清理一次（dev 重启、tsup 等），tsc 会误以为「已构建」而跳过重建，引用它的 main/preload 就报 TS6305。

现状：`buildinfo` 已改到 `out/tsconfig.app-navigation.tsbuildinfo`，与产物同生共死，清理 `out/` 会自动触发全量重建，**正常情况下不会再复现**。

若历史工作树里仍残留旧的根级 buildinfo，删掉即可：

```bash
rm -f packages/desktop/tsconfig.app-navigation.tsbuildinfo
pnpm typecheck
```

紧急兜底（不推荐日常用）：

```bash
npx tsc -b packages/desktop/tsconfig.app-navigation.json --force
```

### 3. 本地打包（可选）

本机 Windows x64 **只能打 win-x64**（交叉架构会把错误架构的原生模块打进去）：

```bash
pnpm install
pnpm typecheck

QUIN_SKIP_REMOTE_ASSETS=1 pnpm prepare:desktop-runtime
pnpm run build:bootstrap

QUIN_SKIP_PREPARE=1 QUIN_SKIP_BUILD=1 pnpm bundle:desktop -- --os win --arch x64
# 产物：packages/desktop/dist/
```

mac 两包只能在 macOS runner（或对应架构的 Mac）上打；Windows 只保留 x64。

---

## 六、产物命名与身份

- `productName` = `Quin Work`，产物名模板 `${productName}-${version}-${platform}-${arch}.${ext}`（文件名含空格，属既有约定）。
- 生产包与 Preview 测试包的区分：**`QUIN_ENV=production`**（workflow 已设）。不设会产出 `Preview` 名称、`_TEST` 后缀并连测试后端。
- 产物后缀只标记后端环境；身份由 `productName` 区分。

# 迁移记录：ZCode `design-plugin` → Quin Work `@quin/design-plugin`

- 上游：`D:\projects\ZCode\apps\zcode-cli\packages\design-plugin\`（v0.8.0）
- 目标：`D:\projects\Quin\quin-work\apps\quin-cli\packages\design-plugin\`（v0.1.0）
- 迁移方式：整树复制，排除 `node_modules` / `dist` / `.git`（上游本来就没有这三者）
- 文件数：**466 个文件 / 166 个目录**，复制阶段逐字节相同；品牌化后 16 个文件内容有差异（清单见第二节末）；本文件为新增的第 467 个文件
- 二进制资产：上游**不含任何**图片、字体、zip、pdf、pen 文件（按扩展名扫描为 0 个），因此「不得修改二进制」这条没有实际用例

## 一、目录与清单改造

| 变更 | 说明 |
| --- | --- |
| `.zcode-plugin/` → `.quin-plugin/` | 目录改名。Quin 的插件发现顺序是 `.quin-plugin` 优先、`.claude-plugin` 兜底（见 `adapters/src/plugins/index.ts`），因此 `.quin-plugin` 为主清单 |
| `.claude-plugin/` 保留 | 上游同名目录原样保留，内容与 `.quin-plugin/plugin.json` **逐字节一致**（上游 `test/design-plugin.test.ts` 就有这条一致性断言，保留它等于保留该测试的价值） |
| `hooks/` 不改名、不在清单里声明 | Quin 从 `hooks/hooks.json` 自动发现 hook（与 `superpowers-plugin` 一致），清单不需要 `hooks` 字段 |
| 无 `commands/` | 上游本来就没有命令目录，因此 `plugin.json` 不写 `commands` 字段（避免指向不存在的目录） |

## 二、品牌化替换统计

只改文本文件（`.md` `.ts` `.tsx` `.mjs` `.js` `.json` `.html` `.css` `.svg` `.txt`，外加无扩展名的 `hooks/design-rules`）。
按以下顺序执行，总共 **36 处**：

| # | 模式 | 次数 | 说明 |
| --- | --- | --- | --- |
| 1 | `zcode-design` → `quin-design` | **16** | 主要是 `data-zcode-design` 标记与 vitest 临时目录前缀 |
| 2 | `ZCode Design` → `Quin Design` | **0** | 全库没有精确大小写的该串 |
| 3 | `ZCode` → `Quin` | **7** | 文档与描述文案 |
| 4 | `Z.ai` → `Quin Work`（仅文案） | **3** | `README.md`、`README_CN.md`、`skills/design/references/image.md` |
| 5 | `Z.ai` → `Quin Work`（清单作者） | **2** | `.quin-plugin/plugin.json`、`.claude-plugin/plugin.json` 的 `author.name` |
| 6 | `.zcode` → `.quin` | **3** | `test/design-plugin.test.ts` 里的 `.zcode-plugin` 路径 |
| 7 | `ZCODE_PLUGIN_ROOT` → `QUIN_PLUGIN_ROOT` | **4** | `hooks/design-rules` + 3 处测试 env。属**功能修正**：Quin 在 hook 进程里注入的是 `CLAUDE_PLUGIN_ROOT` 与 `QUIN_PLUGIN_ROOT`（`core/src/hooks/configured-runner-input.ts`），从不注入 `ZCODE_PLUGIN_ROOT`，不改就只剩死分支 |
| 8 | `@zcode/design-plugin` → `@quin/design-plugin` | **1** | `package.json` 重写 |
| 9 | 测试局部变量 `zcode` → `manifest` | 2 行 | 仅变量名，非文案 |

### 一处必须单独点出的对齐

`data-zcode-design` → `data-quin-design` **不只是品牌改名，而是宿主契约对齐**：
Quin 桌面端的设计模式判定读的就是 `data-quin-design`（`packages/design-runtime/src/pageSignals.ts:38`、`packages/ui/src/browser-use/useBrowserDesignMode.ts:69`）。
改名后「交付稿能被内置浏览器识别为设计稿」这条链路才通。

### 未替换的 `zcode`（按判断保留）

| 位置 | 原文 | 原因 |
| --- | --- | --- |
| `test/design-plugin.test.ts:140` | 禁用名单正则中的 `zcode-file-citation` | 这是「技能正文不得点名上游宿主专有工具」的**反向**守卫名单，改名反而会让守卫失效 |
| `test/design-plugin.test.ts:213` | 注释「国内出图带『由 Z.ai 生成』可见水印」 | 描述的是**上游图片上真实显示的水印文字**，不是本产品名 |

### 内容有差异的 16 个文件（全量对照）

```text
.claude-plugin/plugin.json          author + version
README.md                           ZCode→Quin、Z.ai→Quin Work、Playwright 策略
README_CN.md                        同上（中文）
package.json                        包名/版本/描述
hooks/design-rules                  ZCODE_PLUGIN_ROOT → QUIN_PLUGIN_ROOT
skills/design/SKILL.md              data-zcode-design → data-quin-design
skills/design/references/check.md   新增 AUDIT_MANUAL_REQUIRED 说明
skills/design/references/image.md   Z.ai → Quin Work
skills/design/scripts/audit.mjs     Playwright 策略（顶部注释 + 标记 + 清单）
test/audit.test.ts                  临时目录前缀 zcode-design → quin-design
test/catalog.test.ts                同上
test/design-lint.test.ts            同上
test/design-plugin.test.ts          .zcode-plugin→.quin-plugin、QUIN_PLUGIN_ROOT、变量名
test/import-design-system.test.ts   临时目录前缀
test/fixtures/lint/clean.html       data-zcode-design → data-quin-design
test/fixtures/lint/violations.html  同上
```

其余 450 个文件与上游逐字节相同（含全部 41 个许可证/声明文件）。

## 三、保留未改的清单（许可证 / 声明原文）

按要求**一个字都没改**，共 **41 个** `LICENSE*` / `NOTICE*` / `THIRD_PARTY*` 文件：

- `skills/design/design-resources/LICENSE.md`、`LICENSE-html-ppt`、`NOTICE.md`
- `skills/design/design-resources/skills/*/` 下 10 个（`LICENSE` / `LICENSE.txt` / `NOTICE.md`）
- `skills/design/design-resources/design-skeletons/html-ppt-zhangzara-*/LICENSE` 共 28 个

其中**只有 1 个**含品牌字样：

| 文件 | 内容 | 原因 |
| --- | --- | --- |
| `skills/design/design-resources/NOTICE.md:34` | ``每个文件内都有一行 `Modified by ZCode:` 说明改了什么（Apache-2.0 第 4(b) 条）`` | Apache-2.0 4(b) 修改声明，原文不可改 |

**文件名品牌**：本次没有任何 `LICENSE-zcode` 这类含品牌的许可证文件名，故无改名、无需同步引用。

### 连带保留：18 处 `Modified by ZCode:` 文件头

`craft/anti-ai-slop.md`、`design-skeletons/{mobile-app,orbit-notion,saas-landing,web-prototype,wireframe-sketch,html-ppt-hermes-cyber-terminal,open-design-landing-deck}/`、`skills/{frontend-design,taste-skill}/` 等 18 个文件的开头都有这行。其中 17 处是 `<!-- ... -->` 注释，1 处（`open-design-landing-deck/schema.ts`）是 `//` 行注释。

**判断**：保留不改成 `Modified by Quin`。理由是与上面那份不可改的 `NOTICE.md` 第 34 行逐字对应，改了会让「NOTICE 指认的文件头」对不上号，破坏 Apache-2.0 4(b) 的可追溯性。这属于许可证署名而非产品文案。

> ⚠️ 需人工确认：若坚持把署名换成 Quin，必须同时改 `NOTICE.md` 第 34 行，而该文件按规则不可改。当前选择是两者都保留原样。

## 四、Playwright / Chromium 策略

**决策：不打包、不安装；运行时找不到就 exit 2 + 打印人工核对清单。**

- 依赖 Playwright 的脚本只有 **1 个**：`skills/design/scripts/audit.mjs`。`audit-page.js` 与 `probe.js` 是「在页面里求值的单表达式」，由宿主的浏览器工具执行，本身不 require Playwright。
- 脚本顶部新增一段 `Packaging policy (Quin Work)` 注释，写明为什么这条路径不能抛栈、不能看起来像「页面没问题」。
- 找不到 Playwright 或 Chromium 时的行为（已实测）：

```text
AUDIT_MANUAL_REQUIRED: no headless browser was available (<原因>), so nothing was measured; this is not a clean page.

audit not run: <原因>. Evaluate .../audit-page.js in an available browser tool at 1440 and 390 ...

manual checklist — each key audit-page.js / audit.mjs can report, with the fix it names:
  - smallText: raise to >=12px ...
  - lowContrast: darken or tint the text from its surface hue until 4.5:1 ...
  ...（共 40 条）
next: ...
```

  退出码 **2**，无堆栈。
- 实现要点：
  - 新增导出 `AUDIT_MANUAL_REQUIRED`（机器可读标记，便于 wrapper/测试判别「没量过」与「量了且干净」）。
  - 新增导出 `manualChecklist()`，**由 `HINTS` 表生成**：以后新增一项检查会自动出现在清单里，不会漏。
  - `notRunText()` 前置该标记 + 完整清单；「找不到 Playwright」「找不到可启动的 Chrome」「运行中崩溃」三条路径共用它，都走 exit 2。
- 文档同步：`references/check.md`、`README.md`、`README_CN.md` 各加了一句说明该标记与清单。
- 实测命令（模拟无浏览器环境，退出码 2）：

```bash
env -i PATH=/nonexistent HOME=<tmp> USERPROFILE=<tmp> APPDATA=<tmp> \\
  node skills/design/scripts/audit.mjs test/fixtures/audit/base.html 1440
```

## 五、`package.json` / `plugin.json` 终稿

`.quin-plugin/plugin.json`（与 `.claude-plugin/plugin.json` 逐字节一致）：

```json
{
  "name": "design",
  "version": "0.1.0",
  "description": "Design workflow for UI, web, app prototypes and HTML decks, delivered as workspace files.",
  "description_i18n": {
    "en": "Design workflow for UI, web, app prototypes and HTML decks, delivered as workspace files.",
    "zh-CN": "设计工作流：UI、网页、App 原型与 HTML 演示稿，交付为工作区文件。"
  },
  "author": {
    "name": "Quin Work"
  },
  "license": "Apache-2.0",
  "skills": "./skills"
}
```

`package.json`：

```json
{
  "$schema": "https://json.schemastore.org/package.json",
  "name": "@quin/design-plugin",
  "version": "0.1.0",
  "private": true,
  "license": "Apache-2.0",
  "description": "Design workflow skill for HTML design drafts, prototypes and HTML decks, published as a built-in official Quin plugin.",
  "type": "module",
  "scripts": {
    "test": "vitest run test"
  },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "vitest": "^4.1.5"
  }
}
```

要点：

- `package.json`：`@quin/design-plugin`，`0.1.0`，`private: true`，`type: module`，`license: Apache-2.0`，保留上游的 `scripts.test` 与 `devDependencies`（`@types/node`、`vitest`）。
- `.quin-plugin/plugin.json`：字段结构沿用上游（`name` / `version` / `description` / `description_i18n` / `author` / `license` / `skills`），`author.name` 改 `Quin Work`，版本随包升到 `0.1.0`。
  - `skills` **保留上游的 `"./skills"`**。Quin 的加载器在 `adapters/src/plugins/plugin-components.ts:210` 就做了 `raw.replace(/^\.\//, "")`，`./` 前缀会被正常剥掉，所以两种写法等价；保留上游写法可以让上游那条「manifest 只声明技能」的测试原样通过，少一处偏离。
- 上游 `package.json` 的 `0.8.0` 不继承：Quin 新包从 `0.1.0` 起算。

## 六、验证

新包还没有自己的 `node_modules`，因此用 `quin-work` 根目录已装好的 vitest 直接跑，并给了一个临时配置绕开根配置里指向 `apps/quin-cli/vitest-setup-chokidar-mock.ts` 的 `setupFiles`（临时配置跑完即删，不入库）。

| 测试文件 | 本包结果 | 上游原目录同条件结果 | 结论 |
| --- | --- | --- | --- |
| `test/design-plugin.test.ts` | 12 passed / 7 failed | **12 passed / 7 failed（完全一致）** | 失败全部由 Windows 环境导致，与迁移无关 |
| `test/design-lint.test.ts` | 通过 | — | — |
| `test/import-design-system.test.ts` | 通过 | — | — |
| `test/catalog.test.ts` | 整套报错：`catalog 缺少 ## Skills` | **同样报错** | CRLF 检出导致 `indexOf("\n## Skills\n")` 失配，与迁移无关 |
| `test/audit.test.ts` | `classify` 单测通过（2 passed）；45 条浏览器用例未跑完 | — | 浏览器用例需逐个拉起 Chromium，全量耗时超 10 分钟，本次未跑完；`audit.mjs` 的成功路径与兜底路径已各自单独端到端实测 |

那 7 个一致的失败分两类，均为上游 ZCode 仓库在本机以 CRLF 检出 + Windows 路径分隔符 + `sh` 解析引起：

1. 断言里写死了 `\n`，但文件是 CRLF（`/^---\nname: design\n/`、`indexOf("\n## Skills\n")`）。
2. `spawnSync("sh", ...)` 在测试里把 `PATH` 覆盖成 `/usr/bin:/bin`，Windows 上找不到 `sh` → `status` 为 `null`。
3. 断言用 `/` 拼路径，Windows 上 `path` 给的是 `\references\image.md`。

`audit.mjs` 的兜底路径单独实测：清空用户配置目录后运行，输出 `AUDIT_MANUAL_REQUIRED:` + 40 条清单，**退出码 2，无堆栈**（命令见第四节）。

## 七、仍待办 / 需人工确认

1. **上游 icon 资产缺失（确认属实）**：整个上游目录不含任何图标文件，清单里也没有 `icon` 字段。Quin 插件商店面板如果要展示图标，需要另外出 assets（按 Quin 品牌规范做），本包内没有可迁的东西。
2. **依赖安装与测试**：新包尚无自己的 `node_modules`，需在 `quin-work` 根跑一次 `pnpm install`（`pnpm-workspace.yaml` 已包含 `apps/quin-cli/packages/*`，会自动纳入）。
3. **根测试收集范围**：`quin-work/vitest.config.ts` 的 `|unit|` 分组 `include` 是 `packages/*/test/**`，**不含** `apps/quin-cli/packages/*`。新包的 `test/` 不会被根 `pnpm test` 自动收集，需要人工确认是补 include 还是走子包 `pnpm --filter @quin/design-plugin test`。
4. **内置插件接线未做**：`bootstrap/src/app/bundled-plugins.ts`、官方插件运行时等尚未登记 `design`，本任务只建包。是否默认启用、是否可卸载需另行决定。
5. **生图表述**：`README.md` / `README_CN.md` / `references/image.md` 里的「image-generation 插件、Coding Plan、Quin 服务端」是上游表述的品牌化直译；Quin 目前没有 `image-generation` 插件包，这段是否保留、怎么改写需要产品判断。
6. **`.claude-plugin/` 是否保留**：当前保留以维持上游双清单约定与那条逐字节一致性测试；若确定不再兼容 Claude Code，可删除并同步删掉该测试。
7. **`NOTICE.md` 与 18 处 `Modified by ZCode:` 文件头**：见第三节，当前都保留原样，如需改署名必须两者同时改（与「NOTICE 不可改」冲突，需上层拍板）。
8. **Playwright 相关测试**：`test/audit.test.ts` 在无 Playwright/Chromium 时会跳过浏览器用例，设了 `CI` 环境变量则直接失败。CI 上需要决定是否提供 Chromium。

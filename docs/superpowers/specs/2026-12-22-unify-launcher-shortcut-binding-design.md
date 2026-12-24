# 统一启动器 / 按住听写快捷键到 shortcutBindings — 设计

日期：2026-12-22

## 1. 背景与现状

设置 › 快捷键里同时出现两行同为 `Alt Right` 的条目：

| 行 | 定义 | 默认值 | 真实消费方 |
| --- | --- | --- | --- |
| 按住听写快捷键 | `SHORTCUT_COMMANDS.voiceDictationHold`（`packages/shared/src/shortcutCommands.ts:110`） | `AltRight` | **无** |
| 唤起快捷键 | `settings.launcherShortcut`（`packages/shared/src/launcher.ts`，`resolveLauncherShortcut`） | Win/mac `AltRight`，Linux `Control+Shift+Space` | 主进程 `desktopLauncherService` + `createLauncherPressController` |

事实：

- `voiceDictationHold` 只在命令表与 i18n 文案里出现，全仓库没有任何处理器（`App.tsx` 的 `useAppKeyboard` 只注册了 `voiceDictationToggle`）。改它不改变行为；但它仍参与 `checkShortcutBindingConflict` / `checkGlobalHotkeyConflict`，占用着 `AltRight`。
- 真正的行为全部挂在 `settings.launcherShortcut` 上：主进程经 `GlobalHotkeyArbitrator` + 键盘钩子 helper（`desktopHotkeyBackend.ts`，down/up 两相、Win 下吞键）注册，由 `createLauncherPressController`（`launcherPressController.ts:78-111`）按状态分流：
  - 主窗聚焦且可见 → 不唤起，把 down/up 转发给主窗；`VoiceInputButton` 的 `useLauncherHotkeyTrigger` 按住录音、松手停止；
  - 启动器在屏 → 长按 ≥400ms 听写、短按收起（mini 态先恢复完整编辑态）；
  - 其它（主窗隐藏/失焦）→ 唤起启动器，显示后长按 ≥400ms 进入听写。
- 两行的持久化字段互相独立：`shortcutBindings` vs `launcherShortcut`。快捷键内核的冲突检测与抢绑只看 `SHORTCUT_COMMANDS`，看不到 `launcherShortcut`。
- 两个格式不兼容：`launcherShortcut` 旧值由设置页自定义录制器产出（Electron 加速键风格：`Control`/`Alt`/`Shift`/`Super`、`Space`、大写字母、裸 `AltRight`/`AltLeft`）；快捷键内核格式为 `CmdOrCtrl`/`Ctrl`/`Alt`/`Shift`/`AltGr` + 小写单字符或命名键白名单，且目前 **`Space` 不在命名键白名单**。
- 语音设置里独立的 `voice.globalHotkey`（`settings.voice.globalHotkey*`）设置入口已移除（`VoiceSettingsSection.tsx:16` 注释），仅剩未被 UI 打开的残留 bridge；本期不碰。

## 2. 目标与非目标

目标：

1. 两行合成一行：一个语义（唤起 + 按住听写）、一个快捷键、一个持久化字段（`shortcutBindings.<id>`）。
2. 语音录制与唤起逻辑不变：`createLauncherPressController` 的三路分发、`VoiceInputButton` 的 `useLauncherHotkeyTrigger` 均原样保留。
3. 快捷键内核的冲突检测、抢绑能看见这条快捷键；设置页录制/恢复默认/清空走同一套内核。
4. 旧用户的 `settings.launcherShortcut`（含 `""` = 禁用）无损兼容。

非目标：

- 不动 `settings.voice.globalHotkey*` 残留代码、`settings.voice.dictation.*` 死文案。
- 不动 `screenshotShortcut` / `recordingShortcut`（仍是独立设置字段）。
- 不改变 `voiceDictationToggle`（Ctrl+Shift+D，隐藏）及其行为。
- 不改变 `launcherEnabled` 总开关语义。

## 3. 核心决策

- **D1 单一命令**：在 `SHORTCUT_COMMANDS` 新增 `openLauncher`（显示名「唤起 / 按住听写」）；`ShortcutChannel` 新增 `"global"` 表示 OS 级热键（仅主进程注册）。删除 `voiceDictationHold`。
- **D2 唯一存储**：规范存储为 `settings.shortcutBindings.openLauncher`（内核格式字符串数组）；`settings.launcherShortcut` 降级为只读兼容字段。
- **D3 平台默认进命令表**：`defaultBindingsByPlatform`：`win32`/`darwin` → `["AltRight"]`，`linux` → `["CmdOrCtrl+Shift+Space"]`（内核规范格式）。内核补 `Space` 命名键。
- **D4 裸修饰键录制仅对该命令开放**：命令条目带能力标记（如 `allowsModifierOnlyKey: true`），内核录制器收到该标记时允许 `AltLeft`/`AltRight` 单键绑定（对齐现有 launcher 自定义录制）。
- **D5 冲突检测自动纳入**：`openLauncher` 进入命令表后，`checkShortcutBindingConflict`、`checkGlobalHotkeyConflict`、抢绑天然覆盖它；不再需要额外名单。

## 4. 详细设计

### 4.1 命令表（`packages/shared/src/shortcutCommands.ts`）

- `ShortcutChannel = "window" | "menu" | "global"`。
  - `useAppKeyboard` 只处理 `channel === "window"`（已有过滤），渲染层不会响应；
  - 菜单构建只消费 `channel === "menu"`；
  - 设置页 `ShortcutBindingRow` 无 channel 过滤，正常渲染一行；`menuChannelUnavailable` 仅对 `menu` 生效。
- 新增条目（顺序放在列表末尾附近，具体位置按文件内注释分组）：

  ```ts
  {
    id: "openLauncher",
    channel: "global",
    defaultBindings: ["AltRight"],
    defaultBindingsByPlatform: { linux: ["CmdOrCtrl+Shift+Space"] },
    allowsModifierOnlyKey: true,
  }
  ```

- 删除 `voiceDictationHold` 条目与 `ShortcutCommandId` 中的对应成员。
- `ShortcutCommandEntry` 新增可选字段：`defaultBindingsByPlatform?: Partial<Record<"win32" | "darwin" | "linux", readonly string[]>>`、`allowsModifierOnlyKey?: boolean`。
- 平台默认解析：`getDefaultShortcutBindings(id, platform?)`、`resolveEffectiveShortcutBindings(overrides, platform?)` 增加可选平台参数；缺省按现有平台探测（renderer 走 navigator / `KeyboardShortcutPlatformInfo`，main 显式传 `process.platform`）。持默认回退：平台条目不存在时用 `defaultBindings`。
- 内核键表补 `Space`：`NAMED_KEYS` 加 `"Space"`，`CODE_TO_KEY` 加 `Space: "Space"`，录制器通过 `event.code === "Space"` / `event.key === " "` 产出 `Space`。

### 4.2 录制器（`packages/ui/src/shortcuts/bindings.ts`、`useShortcutRecording.ts`）

- `recordShortcutBinding(event, platformInfo?, options?: { allowModifierOnlyKey?: boolean })`：
  - 现有行为不变（纯修饰键 → `pending`）；
  - 仅当 `options.allowModifierOnlyKey === true` 且 `event.code` 为 `AltLeft`/`AltRight`、无 ctrl/shift/meta（altKey 自然为真）时返回 `{ kind: "binding", binding: "AltRight" | "AltLeft" }`；
  - 其他命令维持 `pending`。
- `useShortcutRecording` 按当前录制命令的 `allowsModifierOnlyKey` 传参。
- `parseShortcutBinding("AltRight")` 已合法（`AltRight`/`AltLeft` 在 `NAMED_KEYS` 中），冲突检测无需额外分支。

### 4.3 解析与旧值迁移（`packages/shared/src/launcher.ts`）

新增共享纯函数（主进程与 renderer 共用，避免两边各写一套）：

1. `LAUNCHER_SHORTCUT_COMMAND_ID = "openLauncher"`。
2. `migrateLegacyLauncherAccelerator(value: string, platform): string | null`
   - 旧串 → 内核规范串；无法表达返回 `null`。
   - 规则：
     - 修饰键：`Control` → mac `Ctrl` / 非 mac `CmdOrCtrl`；`Alt` → `Alt`；`Shift` → `Shift`；`Super` → mac `CmdOrCtrl`、非 mac 不可表达（`null`）；
     - 键：单字符统一小写；`Space` → `Space`；`Plus` → `=`；`AltRight`/`AltLeft` 原样；`F1..F12` 原样；
     - 其它内核白名单外的命名键（如 `Escape`、`Tab`）→ `null`；
     - 结果用 `serializeShortcutBinding(parseShortcutBinding(...))` 规范化为内核格式，非法即 `null`。
3. `resolveLauncherShortcutBindings(settings, platform): readonly string[]`（优先级 + 语义）：
   1. `settings.shortcutBindings?.openLauncher !== undefined` → 按内核覆盖语义解析（过滤非法项；`[]` = 显式未设置/禁用；全部非法 → 回退平台默认，与 `resolveEffectiveShortcutBindings` 一致）；
   2. 否则 `typeof settings.launcherShortcut === "string"` → `trim()` 为 `""` → `[]`（用户显式禁用）；非空 → `[migrated]`，`migrated === null` → 回退平台默认；
   3. 否则平台默认（取自命令表，`resolveLauncherShortcut` 的旧默认常量可删除或仅被本函数引用）。
4. `withLegacyLauncherOverride(settings, platform): Record<string, readonly string[]>`（或等价函数）：
   - 返回一个「合并后的 overrides」：若 `shortcutBindings.openLauncher` 未定义且 `settings.launcherShortcut` 已定义，则把迁移后的值作为 `openLauncher` 覆盖合入。
   - 供 `useEffectiveShortcutBindings` / 设置页生效表 / 冲突检测使用，保证旧值在设置页真实显示为当前绑定，而不是显示默认值。

说明：旧 `launcherShortcut` 字段保留在 schema（`launcher.ts`、`protocol.ts`、`validationAppSettings.ts`）做只读兼容，设置页不再写它。**设置页对 `openLauncher` 的任何写入（替换/清空/恢复默认）都在同一次 `settings.update` 里附带 `launcherShortcut: ""` 清除哨兵**：否则「恢复默认」删除 `shortcutBindings.openLauncher` 覆盖后，旧 `launcherShortcut` 会重新成为第 2 优先级而复活旧值。RPC 会吞掉 `undefined`（见 `normalizeSettingsPatch.ts` 里 `terminalFontFamily`/`httpProxy` 等先例），因此在 `packages/services/src/setting/normalizeSettingsPatch.ts` 增加规则：`launcherShortcut` 在场且 `trim()` 为空串 → `undefined`（删除该键，持久层不再保留）。旧语义「`launcherShortcut: ""` = 禁用热键」仍由读取侧 `resolveLauncherShortcutBindings` 兼容（仅有旧数据、未发生新写入时生效）。

### 4.4 主进程消费（`desktopLauncherService.ts`、`desktopHotkeyBackend.ts`、`index.ts`）

- `refreshHotkey`（`desktopLauncherService.ts:528-600`）：
  - `desired: string[]` 改为 `resolveLauncherShortcutBindings(settings, process.platform)`（测试注入 `getShortcutOverride` 时仍支持：单串按 `[value]` / 空串按 `[]` 处理，保持现有测试协议）。
  - `launcherEnabled === false` 或 `desired.length === 0` → 注销已注册绑定、`pressController.cancelPress()`、状态 `disabled`。
  - 与已注册列表不一致（集合比较）→ 逐个 `arbitrator.unregister(ownerId, old)` 再逐个 `arbitrator.register("launcher", binding, handlers)`（同一份 press/release handlers 复用，长按逻辑不按绑定数变化）。
  - 全部注册成功 → `registered`，状态里的 `accelerator` 取 `desired[0]`（`LauncherHotkeyStatus` 结构不变，单绑定为主）；任一失败 → `unavailable` + 失败原因（保持现有 `onStatusChange` 语义）。
- **内核绑定串 → 注册加速键**：新增纯函数（如 `packages/desktop/src/main/hotkeyAccelerator.ts` 或 shared 内主进程可用的位置）`toElectronAccelerator(binding): string | null`：
  - 修饰键映射：`CmdOrCtrl` → `CommandOrControl`、`Ctrl` → `Control`、`Alt` → `Alt`、`Shift` → `Shift`、`AltGr` → `AltGr`；
  - 键：单字符大写化（`k` → `K`、`0` → `0`）、`Space` → `Space`、`Enter` → `Enter`、`Delete` → `Delete`、方向键 `ArrowUp` → `Up` 等、`Home`/`End`/`PageUp`/`PageDown`/`Insert`/`F1..F12` 同名；无法映射 → `null`（注册判为 `unavailable`）；
  - 单 token 绑定（`AltRight`/`AltLeft`/`F1..F12`）不转换，仍按现状走键盘钩子 helper（`resolveHookHelperArgs` 只看是否含 `+`，天然兼容）；组合键仍走 Electron `globalShortcut`（单击触发）。
- `desktopLauncherService` 的 `buildRuntimeState().shortcut` 改取生效绑定首条（无则 `""`），用于启动器 onboarding / 输入胶囊提示；渲染层现有 `AltRight`/`AltLeft` 替换文案保留，其余时显示原始绑定串或后续做 label 化（不阻塞本期）。
- `index.ts`：
  - `syncImmediateAppSettings` 的 `patch.shortcutBindings !== undefined` 分支追加 `void refreshDesktopToolHotkeys();`（现有逻辑：重建菜单 + 广播 `SettingsChanged` 全窗口）。
  - `patch.launcherEnabled !== undefined || patch.launcherShortcut !== undefined` 分支保留（兼容旧 patch 与开关）。

### 4.5 设置页（`packages/ui/src/settings/ShortcutSettingsSection.tsx`）

- 删除自定义的 launcher 行整块渲染（`launcherShortcutParts`、`launcherRecording`/`launcherPreview` 状态及 `useEffect` 录制监听、`resolveLauncherShortcut` 调用、该行的 Kbd/Pencil/Trash 按钮）。
- `openLauncher` 由 `visibleCommands` 自然包含、以标准 `ShortcutBindingRow` 渲染（替换/清空全部/录制/冲突与抢绑全部走内核）。
- `LauncherHotkeyStatusNotice` 保留，放在快捷键表格下方；渲染条件改为「`openLauncher` 生效绑定非空」，状态数据来源不变（main 广播）。
- `visibleCommands` 隐藏名单不变（`openOnboarding`、`toggleInterfaceMode`、`voiceDictationToggle`）；`voiceDictationHold` 删除后自然不再出现。
- `useEffectiveShortcutBindings` / 本页 `effective` 改用 4.3 的合并 overrides（让旧 `launcherShortcut` 展示为当前覆盖）并传平台参数。
- `persistBindings` 这类写入口：写入键为 `openLauncher`（替换 / 追加 / 清空 / 恢复默认删除覆盖）时，同一次 `update` 里附带 `launcherShortcut: ""` 以清除旧字段（见 4.3 说明，`normalizeSettingsPatch` 把空串归一为删除）；其它命令的写入也走同一条路径（合并后的 overrides 已含 `openLauncher`，清旧字段安全）。
- i18n（10 个 locale：zh-CN/en-US/es-ES/hi-IN/id-ID/ja-JP/ko-KR/pt-BR/ru-RU/tr-TR）：
  - 新增 `settings.shortcuts.command.openLauncher` = 「唤起 / 按住听写」（其它语言给对应译文）；
  - 删除 `settings.shortcuts.command.voiceDictationHold`；
  - `settings.launcher.shortcut` 等旧文案：被引用的保留，如后续无引用再清（不阻塞本期）。

### 4.6 冲突与抢绑语义

- `openLauncher` 进入命令表后：
  - 其它命令录到 `AltRight`（或 linux 默认键）→ 内核提示被「唤起 / 按住听写」占用，可二次确认抢绑；
  - 抢绑后按内核既有语义把 `openLauncher` 的生效绑定移除（必要时写显式 `[]` = 未设置），主进程收到 `shortcutBindings` 变更后注销对应 OS 热键；
  - `checkGlobalHotkeyConflict` 也自然把 `openLauncher` 的默认键视为占用。

### 4.7 数据与兼容

- schema：`shortcutBindings` 不变；`launcherShortcut` 字段保留（optional string）；无新增持久化字段。
- `resolveEffectiveShortcutBindings` 的新增平台参数保持可选，现有调用不传也工作（缺省探测平台）；`conflicts.ts` 的冲突比对把平台信息透传下去（Linux 默认值参与比对）。

## 5. 测试

- shared（`packages/shared/test/shortcutCommands.test.ts`、`launcher.test.ts`）：
  - `Space` 键解析/序列化/合法性；`AltRight`/`AltLeft` 合法；
  - `openLauncher` 默认值按平台解析（win/darwin `AltRight`、linux `CmdOrCtrl+Shift+Space`）；`voiceDictationHold` 不再存在；
  - `migrateLegacyLauncherAccelerator`（`Control`、`Super`、`Space`、`Plus`、大小写、不可表达键）；`resolveLauncherShortcutBindings` 优先级（覆盖 > 旧字段 > 默认、`""`→`[]`、全非法回退默认）。
- ui（`packages/ui/test/shortcutBindings.test.ts` 及 settings 相关测试）：
  - `recordShortcutBinding` 裸 `AltRight`/`AltLeft` 仅 `allowModifierOnlyKey` 时产出绑定；
  - 设置页只有一个 `openLauncher` 行、「按住听写快捷键」不再出现；旧 `launcherShortcut` 值在行内展示为当前绑定；
  - 冲突检测/抢绑覆盖 `openLauncher`（占用提示、抢绑后为空）。
- desktop（`packages/desktop/test/`）：
  - `refreshHotkey` 读取 `shortcutBindings.openLauncher`（覆盖、`[]` 禁用、空串/旧字段迁移、平台默认）；
  - `toElectronAccelerator` 转换表；
  - 现有 `launcherPressController` 测试保持通过（行为未变）；
  - 如有构造 `SHORTCUT_COMMANDS` 列表的动态测试，同步更新。
- services（`packages/services/test/voiceSettingsPatch.test.ts` 或同目录新增）：`normalizeSettingsPatch({ launcherShortcut: "" })` → `launcherShortcut: undefined`；非空串保持原样；未带该字段时不新增键。
- 回归：`pnpm run lint`、`pnpm run architecture:check -- --changed`、`pnpm run test:unit:affected`（或改动面单测）；已确认现有快捷键 e2e（`shortcut-settings-realkeys`/`shortcut-settings-rebind`）不依赖 launcher 行 testid。

## 6. 验收

1. 设置 › 快捷键只剩一行「唤起 / 按住听写」：Win/mac 默认 `Alt Right`，Linux 默认 `Ctrl+Shift+Space`（显示为对应键帽）；不存在「按住听写快捷键」重复行。
2. 行为不变：主窗聚焦按住热键 → 录音/松手停止；热键唤起启动器 → 长按 ≥400ms 听写、短按收起；修改绑定立即生效（无需重启）。
3. 强制把另一命令绑到该键会提示占用；抢绑后该热键立即注销、行为停止。
4. 旧用户 `launcherShortcut = "Control+Alt+A"` 在设置页显示其迁移值并生效；`launcherShortcut = ""` 显示「未设置」且不注册热键。
5. 清空该命令（垃圾桶）→ 写入 `shortcutBindings.openLauncher: []`、同时清除旧 `launcherShortcut` → 注销热键、状态 `disabled`；之后「恢复默认」回到平台默认值，不会复活旧 `launcherShortcut`。

## 7. 风险

- 两种格式转换（旧串迁移、Electron 加速键映射）边界多：用单测覆盖表驱动用例；`Ctrl` vs `CmdOrCtrl` 在 mac/win 的语义差异以「迁移后事件语义等价」为准。
- Linux 默认串从旧格式 `Control+Shift+Space` 换成内核格式 `CmdOrCtrl+Shift+Space`：需要单测 + 真机验证 `globalShortcut` 对 `CommandOrControl+Shift+Space` 的注册结果。
- 删 `voiceDictationHold` 后旧 override 残留：生效表遍历命令表时自然忽略，不报错；可选在文档/发布说明提及。
- `ShortcutSettingsSection` 移除自定义行后，若 e2e 依赖 `settings-shortcut-row-launcher` 等 testid 需同步（已确认当前无引用）。

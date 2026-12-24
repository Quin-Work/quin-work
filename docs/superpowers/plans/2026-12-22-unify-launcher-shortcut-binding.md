# 统一启动器 / 按住听写快捷键到 shortcutBindings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把「按住听写快捷键」（`voiceDictationHold`，无消费方的死条目）与「唤起快捷键」（`settings.launcherShortcut`，真正承载唤起 + 按住听写的 OS 级热键）合并成 `shortcutBindings` 中的单一命令 `openLauncher`，设置页只留一行，行为逻辑不变。

**Architecture:** `packages/shared/src/shortcutCommands.ts` 是命令表与键位格式的唯一事实源：新增 `openLauncher`（`channel: "global"`，平台默认绑定，允许裸 Alt 录制）并删除 `voiceDictationHold`；`packages/shared/src/launcher.ts` 提供旧 `launcherShortcut` → 内核绑定串的迁移与解析（主进程、渲染层共用）；`packages/ui/src/shortcuts/*` 内核补 `Space` 键、平台默认解析与裸修饰键录制；主进程 `desktopLauncherService.refreshHotkey` 改读 `resolveLauncherShortcutBindings` 并经 `toLauncherHotkeyAccelerator` 注册；设置页复用标准 `ShortcutBindingRow` 行，写 `shortcutBindings` 时用 `launcherShortcut: ""` 哨兵清掉旧字段。

**Tech Stack:** TypeScript（pnpm workspace）、Vitest + node:test 两套测试 harness、Electron 主进程、React 设置页、oxlint。

## Global Constraints

- **禁止任何 git 操作**（用户硬性约束：不建分支、不提交、不 stash、不 reset、不跑 git status）。计划里的「Commit」步骤一律省略；每个任务以测试/类型检查通过作为完成标志，提交由用户手动完成。
- 所有回答/注释使用简体中文；变量名、API 名保留英文。
- 修改文件请使用完整绝对 Windows 路径（如 `D:\projects\Quin\quin-work\packages\shared\src\shortcutCommands.ts`）。
- 不改 `settings.voice.globalHotkey*` 残留代码、`settings.voice.dictation.*` 死文案、`screenshotShortcut`、`recordingShortcut`、`voiceDictationToggle`。
- 快捷键键位知识只允许放在 `packages/shared/src/shortcutCommands.ts` 与 `packages/ui/src/shortcuts/*`（文件头注释约定）。
- 测试命令均在仓库根 `D:\projects\Quin\quin-work` 下执行。
- 不要在生产代码写 `console.log`。

## 文件结构

| 文件 | 责任 | 动作 |
| --- | --- | --- |
| `packages/shared/src/shortcutCommands.ts` | 命令表、`ShortcutPlatform`、`detectShortcutPlatform`、`getDefaultShortcutBindings(id, platform?)`、`toElectronAccelerator`、`Space` 命名键、`openLauncher`/删除 `voiceDictationHold` | 修改 |
| `packages/shared/src/index.ts` | 补新导出的类型/函数 | 修改 |
| `packages/shared/src/launcher.ts` | `migrateLegacyLauncherAccelerator`、`resolveLauncherShortcutBindings`、`resolveShortcutBindingsOverrides` | 修改 |
| `packages/ui/src/shortcuts/bindings.ts` | 平台默认解析、`Space` 键码映射、裸修饰键录制选项 | 修改 |
| `packages/ui/src/shortcuts/conflicts.ts` | `Space` 保留键、冲突/抢绑平台透传 | 修改 |
| `packages/ui/src/shortcuts/useShortcutBindings.ts` | 合并旧 `launcherShortcut` 覆盖并传平台 | 修改 |
| `packages/ui/src/settings/useShortcutRecording.ts` | 录制时按命令开放裸修饰键 | 修改 |
| `packages/ui/src/settings/ShortcutSettingsSection.tsx` | 删自定义 launcher 行，合并 overrides，写 `launcherShortcut: ""` 哨兵 | 修改 |
| `packages/services/src/setting/normalizeSettingsPatch.ts` | `launcherShortcut: ""` → `undefined` 清除规则 | 修改 |
| `packages/desktop/src/main/launcherHotkeyAccelerator.ts` | 内核绑定串 → 注册加速键（新建纯模块） | 新建 |
| `packages/desktop/src/main/desktopLauncherService.ts` | `refreshHotkey` 改读统一解析、多绑定注册列表、`buildRuntimeState.shortcut`、`dispose` | 修改 |
| `packages/desktop/src/main/index.ts` | `shortcutBindings` 变更分支补 `refreshDesktopToolHotkeys()` | 修改 |
| 10 个 `packages/ui/src/i18n/locales/*.ts` | 删除 `settings.shortcuts.command.voiceDictationHold`，新增 `settings.shortcuts.command.openLauncher` | 修改 |
| 测试文件（见各任务） | 单测 | 修改/新建 |

---

### Task 1: 共享命令表扩展（`openLauncher`、平台默认、`Space` 键、`toElectronAccelerator`）

**Files:**
- Modify: `packages/shared/src/shortcutCommands.ts`
- Modify: `packages/shared/src/index.ts`
- Test: `packages/shared/test/shortcutCommands.test.ts`

**Interfaces:**
- Consumes: 无（本任务是最底层）
- Produces:
  - `type ShortcutPlatform = "darwin" | "win32" | "linux"`
  - `const LAUNCHER_SHORTCUT_COMMAND_ID = "openLauncher"`
  - `type ShortcutChannel = "window" | "menu" | "global"`
  - `interface ShortcutCommandEntry` 新增 `defaultBindingsByPlatform?: Partial<Record<ShortcutPlatform, readonly string[]>>`、`allowsModifierOnlyKey?: boolean`
  - `getDefaultShortcutBindings(id: string, platform?: ShortcutPlatform): readonly string[]`
  - `detectShortcutPlatform(platformInfo?: { platform?: string; userAgent?: string }): ShortcutPlatform`
  - `toElectronAccelerator(binding: string): string | null`

- [ ] **Step 1: 追加失败用例到 `packages/shared/test/shortcutCommands.test.ts`**

先把 import 扩展为（文件头 `import { ... } from "../src/shortcutCommands.js";` 处）：

```ts
import {
  SHORTCUT_COMMANDS,
  detectShortcutPlatform,
  getDefaultShortcutBindings,
  isValidShortcutBinding,
  parseShortcutBinding,
  serializeShortcutBinding,
  toElectronAccelerator,
} from "../src/shortcutCommands.js";
```

在文件末尾追加：

```ts
describe("openLauncher 与平台默认绑定", () => {
  it("openLauncher 统一命令存在，voiceDictationHold 已移除", () => {
    const ids = SHORTCUT_COMMANDS.map((entry) => entry.id);
    expect(ids).toContain("openLauncher");
    expect(ids).not.toContain("voiceDictationHold");
  });

  it("平台默认：win32/darwin AltRight，linux CmdOrCtrl+Shift+Space；缺省平台回退 defaultBindings", () => {
    expect(getDefaultShortcutBindings("openLauncher", "win32")).toEqual(["AltRight"]);
    expect(getDefaultShortcutBindings("openLauncher", "darwin")).toEqual(["AltRight"]);
    expect(getDefaultShortcutBindings("openLauncher", "linux")).toEqual([
      "CmdOrCtrl+Shift+Space",
    ]);
    expect(getDefaultShortcutBindings("openLauncher")).toEqual(["AltRight"]);
  });

  it("Space 是合法命名键", () => {
    expect(isValidShortcutBinding("CmdOrCtrl+Shift+Space")).toBe(true);
    expect(parseShortcutBinding("CmdOrCtrl+Shift+Space")?.key).toBe("Space");
  });

  it("detectShortcutPlatform 按 platformInfo 判定三平台", () => {
    expect(detectShortcutPlatform({ platform: "MacIntel", userAgent: "Mozilla/5.0 (Macintosh)" })).toBe(
      "darwin",
    );
    expect(detectShortcutPlatform({ platform: "Win32", userAgent: "Mozilla/5.0 (Windows NT 10.0)" })).toBe(
      "win32",
    );
    expect(detectShortcutPlatform({ platform: "Linux x86_64", userAgent: "Mozilla/5.0 (X11; Linux x86_64)" })).toBe(
      "linux",
    );
  });
});

describe("toElectronAccelerator（内核绑定 → Electron 加速键）", () => {
  it("修饰键与键名转换", () => {
    expect(toElectronAccelerator("CmdOrCtrl+Shift+Space")).toBe("CommandOrControl+Shift+Space");
    expect(toElectronAccelerator("Ctrl+Alt+k")).toBe("Control+Alt+K");
    expect(toElectronAccelerator("F11")).toBe("F11");
    expect(toElectronAccelerator("CmdOrCtrl+ArrowUp")).toBe("CommandOrControl+Up");
  });

  it("裸 AltRight/AltLeft 返回 null（走键盘钩子 helper）；不可映射/非法返回 null", () => {
    expect(toElectronAccelerator("AltRight")).toBeNull();
    expect(toElectronAccelerator("AltLeft")).toBeNull();
    expect(toElectronAccelerator("CmdOrCtrl+Escape")).toBeNull();
    expect(toElectronAccelerator("not-legal!!")).toBeNull();
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm exec vitest run packages/shared/test/shortcutCommands.test.ts`
Expected: FAIL —— `getDefaultShortcutBindings` 参数个数/新导出不存在、`openLauncher` 缺失、`Space` 非法等编译或断言失败。

- [ ] **Step 3: 修改 `packages/shared/src/shortcutCommands.ts`**

3.1 把通道类型与平台类型改为：

```ts
/** 快捷键命令的分发通道：window = renderer 键盘分发（三端一致）；menu = 桌面应用菜单 accelerator；global = OS 级全局热键（主进程注册，仅桌面端消费）。 */
export type ShortcutChannel = "window" | "menu" | "global";

/** 快捷键平台（node 平台名子集）：用于平台专用默认绑定与旧热键串迁移。 */
export type ShortcutPlatform = "darwin" | "win32" | "linux";

/** 启动器「唤起 / 按住听写」命令 ID：shortcutBindings 中的覆盖键。 */
export const LAUNCHER_SHORTCUT_COMMAND_ID = "openLauncher";
```

3.2 `ShortcutCommandId` 末尾两行 `| "voiceDictationHold"` / `| "voiceDictationToggle";` 改为：

```ts
  | "voiceDictationToggle"
  | "openLauncher";
```

3.3 `ShortcutCommandEntry` 在 `defaultBindings` 字段后追加：

```ts
  /** 平台专用默认绑定（按平台键）；缺省用 defaultBindings。 */
  readonly defaultBindingsByPlatform?: Partial<Record<ShortcutPlatform, readonly string[]>>;
  /** 允许录制裸 AltLeft/AltRight 单键（仅 OS 级全局热键命令使用）。 */
  readonly allowsModifierOnlyKey?: boolean;
```

3.4 命令表里删掉 `voiceDictationHold` 并新增 `openLauncher`（替换原来的三行注释与两条目）：

```ts
  // 语音听写（设置 › 语音 › 听写）：与语音页共享同一份覆盖数据（settings.shortcutBindings）。
  // 「开始或结束语音输入」默认 Ctrl+Shift+D（与上游默认一致）；隐藏展示，仅保留分发与冲突检测。
  { id: "voiceDictationToggle", channel: "window", defaultBindings: ["Ctrl+Shift+d"] },
  // 启动器唤起（原 settings.launcherShortcut）：OS 级全局热键（主进程注册），由
  // createLauncherPressController 按主窗聚焦状态分流为「唤起启动器 / 按住听写 / 主窗录音」。
  // channel="global" 只由主进程消费：renderer 的 useAppKeyboard 与菜单构建都跳过它。
  {
    id: "openLauncher",
    channel: "global",
    defaultBindings: ["AltRight"],
    defaultBindingsByPlatform: { linux: ["CmdOrCtrl+Shift+Space"] },
    allowsModifierOnlyKey: true,
  },
```

3.5 `NAMED_KEYS` 的 `"Enter",` 后补一行 `"Space",`：

```ts
  "Enter",
  "Space",
  "AltRight",
  "AltLeft",
```

3.6 替换 `getDefaultShortcutBindings` 实现：

```ts
/** 按命令 ID 取默认绑定（可传平台取平台专用默认）；未知命令返回空数组（生效表 resolve 对未知命令整体忽略）。 */
export function getDefaultShortcutBindings(
  id: string,
  platform?: ShortcutPlatform,
): readonly string[] {
  const entry = SHORTCUT_COMMANDS.find((item) => item.id === id);
  if (!entry) {
    return [];
  }
  if (platform !== undefined) {
    const platformBindings = entry.defaultBindingsByPlatform?.[platform];
    if (platformBindings !== undefined && platformBindings.length > 0) {
      return platformBindings;
    }
  }
  return entry.defaultBindings;
}
```

3.7 在文件末尾（`isValidShortcutBinding` 之后）追加：

```ts
// ============================================================================
// 平台探测与 Electron 加速键转换
// ============================================================================

/** 内核命名键 → Electron 加速键键名（单字符键另行大写化；F1..F12 同名直通）。 */
const ELECTRON_NAMED_KEYS: Readonly<Record<string, string>> = {
  Space: "Space",
  Enter: "Enter",
  Delete: "Delete",
  Insert: "Insert",
  Home: "Home",
  End: "End",
  PageUp: "PageUp",
  PageDown: "PageDown",
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
};

/**
 * 当前平台探测：优先 platformInfo（renderer 传 KeyboardShortcutPlatformInfo），否则读
 * navigator（浏览器 / Node 21+ 有 navigator），最后退回 node process.platform；未知按 linux。
 */
export function detectShortcutPlatform(platformInfo?: {
  platform?: string;
  userAgent?: string;
}): ShortcutPlatform {
  let probe = "";
  if (platformInfo !== undefined) {
    probe = `${platformInfo.platform ?? ""} ${platformInfo.userAgent ?? ""}`.toLowerCase();
  } else {
    const nav = (globalThis as { navigator?: { platform?: string; userAgent?: string } })
      .navigator;
    probe = nav ? `${nav.platform ?? ""} ${nav.userAgent ?? ""}`.toLowerCase() : "";
  }
  if (probe.includes("mac") || probe.includes("iphone") || probe.includes("ipad")) {
    return "darwin";
  }
  if (probe.includes("win")) {
    return "win32";
  }
  if (probe.includes("linux") || probe.includes("x11")) {
    return "linux";
  }
  const nodePlatform = (globalThis as { process?: { platform?: string } }).process?.platform;
  if (nodePlatform === "darwin" || nodePlatform === "win32" || nodePlatform === "linux") {
    return nodePlatform;
  }
  return "linux";
}

/**
 * 内核绑定串 → Electron 加速键（globalShortcut 等注册用）。
 * 裸 AltLeft/AltRight 无法用 Electron 加速键表达（桌面端由键盘钩子 helper 处理），返回 null；
 * 无法映射的键（如内核暂不支持的命名键）同样返回 null，调用方按不可用上报。
 */
export function toElectronAccelerator(binding: string): string | null {
  const parsed = parseShortcutBinding(binding);
  if (parsed === null) {
    return null;
  }
  if (parsed.key === "AltRight" || parsed.key === "AltLeft") {
    return null;
  }
  const parts: string[] = [];
  if (parsed.cmdOrCtrl) parts.push("CommandOrControl");
  if (parsed.ctrl) parts.push("Control");
  if (parsed.alt) parts.push("Alt");
  if (parsed.shift) parts.push("Shift");
  if (parsed.altGr) parts.push("AltGr");
  let key: string | null;
  if (parsed.key.length === 1) {
    key = parsed.key.toUpperCase();
  } else if (/^F([1-9]|1[0-2])$/.test(parsed.key)) {
    key = parsed.key;
  } else {
    key = ELECTRON_NAMED_KEYS[parsed.key] ?? null;
  }
  if (key === null) {
    return null;
  }
  parts.push(key);
  return parts.join("+");
}
```

- [ ] **Step 4: 更新 `packages/shared/src/index.ts` 导出**

把 shortcutCommands 的导出块改为：

```ts
export type {
  ShortcutChannel,
  ShortcutCommandEntry,
  ShortcutCommandId,
  ShortcutPlatform,
  ParsedShortcutBinding,
} from "./shortcutCommands.js";
export {
  LAUNCHER_SHORTCUT_COMMAND_ID,
  SHORTCUT_COMMANDS,
  detectShortcutPlatform,
  getDefaultShortcutBindings,
  isValidShortcutBinding,
  normalizeShortcutKey,
  parseShortcutBinding,
  serializeShortcutBinding,
  toElectronAccelerator,
} from "./shortcutCommands.js";
```

- [ ] **Step 5: 跑测试确认通过**

Run: `pnpm exec vitest run packages/shared/test/shortcutCommands.test.ts`
Expected: PASS（全部用例通过；如已有「默认绑定合法」用例会同时验证 `AltRight` 与命令表）。

- [ ] **Step 6: 不提交（git 操作由用户手动执行）。任务完成标志：以上测试全绿。**

---

### Task 2: 共享旧值迁移与统一解析（`launcher.ts`）

**Files:**
- Modify: `packages/shared/src/launcher.ts`
- Test: `packages/shared/test/launcher.test.ts`

**Interfaces:**
- Consumes: Task 1 的 `getDefaultShortcutBindings`、`LAUNCHER_SHORTCUT_COMMAND_ID`、`parseShortcutBinding`、`serializeShortcutBinding`、`ShortcutPlatform`
- Produces:
  - `interface LauncherShortcutSettingsView { shortcutBindings?: Readonly<Record<string, readonly string[]>>; launcherShortcut?: string }`
  - `migrateLegacyLauncherAccelerator(value: string, platform: ShortcutPlatform): string | null`
  - `resolveLauncherShortcutBindings(settings: LauncherShortcutSettingsView | undefined, platform: ShortcutPlatform): readonly string[]`
  - `resolveShortcutBindingsOverrides(settings: LauncherShortcutSettingsView | undefined, platform: ShortcutPlatform): Record<string, readonly string[]> | undefined`

- [ ] **Step 1: 追加失败用例到 `packages/shared/test/launcher.test.ts`**

import 列表里追加：

```ts
  migrateLegacyLauncherAccelerator,
  resolveLauncherShortcutBindings,
  resolveShortcutBindingsOverrides,
```

文件末尾追加：

```ts
test("旧 launcherShortcut 迁移到内核绑定格式", () => {
  assert.equal(migrateLegacyLauncherAccelerator("AltRight", "win32"), "AltRight");
  assert.equal(
    migrateLegacyLauncherAccelerator("Control+Shift+Space", "linux"),
    "CmdOrCtrl+Shift+Space",
  );
  assert.equal(migrateLegacyLauncherAccelerator("Control+Alt+A", "win32"), "CmdOrCtrl+Alt+a");
  assert.equal(migrateLegacyLauncherAccelerator("Control+Alt+A", "darwin"), "Ctrl+Alt+a");
  assert.equal(migrateLegacyLauncherAccelerator("Super+Space", "darwin"), "CmdOrCtrl+Space");
  assert.equal(migrateLegacyLauncherAccelerator("Super+Space", "win32"), null);
  assert.equal(migrateLegacyLauncherAccelerator("Control+Escape", "win32"), null);
  assert.equal(migrateLegacyLauncherAccelerator("Control+Plus", "win32"), "CmdOrCtrl+=");
  assert.equal(migrateLegacyLauncherAccelerator("", "win32"), null);
});

test("resolveLauncherShortcutBindings 优先级：shortcutBindings 覆盖 > 旧 launcherShortcut > 平台默认", () => {
  assert.deepEqual(resolveLauncherShortcutBindings(undefined, "win32"), ["AltRight"]);
  assert.deepEqual(resolveLauncherShortcutBindings(undefined, "linux"), [
    "CmdOrCtrl+Shift+Space",
  ]);
  assert.deepEqual(resolveLauncherShortcutBindings({ launcherShortcut: "" }, "win32"), []);
  assert.deepEqual(
    resolveLauncherShortcutBindings({ launcherShortcut: "Control+Alt+A" }, "win32"),
    ["CmdOrCtrl+Alt+a"],
  );
  assert.deepEqual(
    resolveLauncherShortcutBindings(
      { shortcutBindings: { openLauncher: ["F9"] }, launcherShortcut: "Control+Alt+A" },
      "win32",
    ),
    ["F9"],
  );
  assert.deepEqual(
    resolveLauncherShortcutBindings({ shortcutBindings: { openLauncher: [] } }, "win32"),
    [],
  );
  assert.deepEqual(
    resolveLauncherShortcutBindings(
      { shortcutBindings: { openLauncher: ["not-legal!!"] } },
      "linux",
    ),
    ["CmdOrCtrl+Shift+Space"],
  );
});

test("resolveShortcutBindingsOverrides 把旧 launcherShortcut 折算为 openLauncher 覆盖", () => {
  assert.equal(resolveShortcutBindingsOverrides(undefined, "win32"), undefined);
  assert.deepEqual(resolveShortcutBindingsOverrides({ launcherShortcut: "" }, "win32"), {
    openLauncher: [],
  });
  assert.deepEqual(resolveShortcutBindingsOverrides({ launcherShortcut: "AltRight" }, "win32"), {
    openLauncher: ["AltRight"],
  });
  assert.deepEqual(
    resolveShortcutBindingsOverrides(
      { shortcutBindings: { openLauncher: ["F9"] }, launcherShortcut: "AltRight" },
      "win32",
    ),
    { openLauncher: ["F9"] },
  );
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `node scripts/run-node-tests.mjs packages/shared/test/launcher.test.ts`
Expected: FAIL —— 新导出不存在 / 断言失败。

- [ ] **Step 3: 修改 `packages/shared/src/launcher.ts`**

在文件顶部 `import { z } from "zod";` 后追加：

```ts
import {
  getDefaultShortcutBindings,
  LAUNCHER_SHORTCUT_COMMAND_ID,
  parseShortcutBinding,
  serializeShortcutBinding,
  type ShortcutPlatform,
} from "./shortcutCommands.js";
```

在 `resolveLauncherShortcut` 函数结束后（`ResolvedLauncherSettings` 接口之前）插入：

```ts
/** 设置里与「唤起 / 按住听写」快捷键相关的字段视图（AppSettings 子集）。 */
export interface LauncherShortcutSettingsView {
  shortcutBindings?: Readonly<Record<string, readonly string[]>>;
  launcherShortcut?: string;
}

/** 旧 launcherShortcut 的修饰键 token → 内核修饰键名（按平台）。非 mac 的 Super 不可表达 → 无映射。 */
const LEGACY_LAUNCHER_MODIFIER_TOKENS: Readonly<
  Record<"darwin" | "other", Readonly<Record<string, string>>>
> = {
  darwin: { Control: "Ctrl", Super: "CmdOrCtrl", Alt: "Alt", Shift: "Shift" },
  other: { Control: "CmdOrCtrl", Alt: "Alt", Shift: "Shift" },
};

/**
 * 旧 `launcherShortcut`（Electron 加速键风格：Control/Alt/Shift/Super/Space/大写字母）→
 * 快捷键内核规范串。无法表达（非 mac 的 Super、内核白名单外的命名键等）返回 null，
 * 调用方回退平台默认。
 */
export function migrateLegacyLauncherAccelerator(
  value: string,
  platform: ShortcutPlatform,
): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const tokens = trimmed.split("+");
  const rawKey = tokens.pop();
  if (rawKey === undefined || rawKey.length === 0) {
    return null;
  }
  const modifierMap =
    platform === "darwin"
      ? LEGACY_LAUNCHER_MODIFIER_TOKENS.darwin
      : LEGACY_LAUNCHER_MODIFIER_TOKENS.other;
  const modifiers: string[] = [];
  for (const token of tokens) {
    const mapped = modifierMap[token];
    if (mapped === undefined) {
      return null;
    }
    if (!modifiers.includes(mapped)) {
      modifiers.push(mapped);
    }
  }
  let key = rawKey;
  if (key === "Plus") {
    key = "=";
  } else if (key.length === 1) {
    key = key.toLowerCase();
  }
  const parsed = parseShortcutBinding([...modifiers, key].join("+"));
  return parsed === null ? null : serializeShortcutBinding(parsed);
}

/**
 * 「唤起 / 按住听写」生效绑定解析（主进程与渲染层共用的唯一优先级）：
 * shortcutBindings.openLauncher 覆盖 > 旧 settings.launcherShortcut 兼容 > 平台默认。
 * 覆盖语义与内核一致：显式空数组 = 未设置/禁用；全部非法回退平台默认；
 * 旧字段空串 = 用户显式禁用（[]）；旧值无法迁移回退平台默认。
 */
export function resolveLauncherShortcutBindings(
  settings: LauncherShortcutSettingsView | undefined,
  platform: ShortcutPlatform,
): readonly string[] {
  const defaultBindings = getDefaultShortcutBindings(LAUNCHER_SHORTCUT_COMMAND_ID, platform);
  const override = settings?.shortcutBindings?.[LAUNCHER_SHORTCUT_COMMAND_ID];
  if (override !== undefined) {
    if (override.length === 0) {
      return [];
    }
    const valid = override.filter((binding) => parseShortcutBinding(binding) !== null);
    return valid.length > 0 ? valid : defaultBindings;
  }
  if (typeof settings?.launcherShortcut === "string") {
    const legacy = settings.launcherShortcut.trim();
    if (legacy.length === 0) {
      return [];
    }
    const migrated = migrateLegacyLauncherAccelerator(legacy, platform);
    return migrated === null ? defaultBindings : [migrated];
  }
  return defaultBindings;
}

/**
 * 供快捷键内核使用的 overrides 视图：旧 `launcherShortcut` 存在且
 * `shortcutBindings.openLauncher` 未定义时，把迁移后的绑定折算成 openLauncher 覆盖，
 * 让设置页 / 冲突检测 / 生效表看到同一份真实绑定（不写盘、不改旧字段）。
 */
export function resolveShortcutBindingsOverrides(
  settings: LauncherShortcutSettingsView | undefined,
  platform: ShortcutPlatform,
): Record<string, readonly string[]> | undefined {
  const base = settings?.shortcutBindings;
  const legacy = settings?.launcherShortcut;
  if (base === undefined && typeof legacy !== "string") {
    return undefined;
  }
  const merged: Record<string, readonly string[]> = { ...(base ?? {}) };
  if (merged[LAUNCHER_SHORTCUT_COMMAND_ID] === undefined && typeof legacy === "string") {
    const trimmed = legacy.trim();
    if (trimmed.length === 0) {
      merged[LAUNCHER_SHORTCUT_COMMAND_ID] = [];
    } else {
      const migrated = migrateLegacyLauncherAccelerator(trimmed, platform);
      if (migrated !== null) {
        merged[LAUNCHER_SHORTCUT_COMMAND_ID] = [migrated];
      }
    }
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `node scripts/run-node-tests.mjs packages/shared/test/launcher.test.ts`
Expected: PASS（新增 3 个用例 + 既有 `resolveLauncherShortcut` 等用例全绿）。

---

### Task 3: UI 快捷键内核（平台默认、Space 键码、裸修饰键录制、冲突/抢绑纳入 openLauncher）

**Files:**
- Modify: `packages/ui/src/shortcuts/bindings.ts`
- Modify: `packages/ui/src/shortcuts/conflicts.ts`
- Test: `packages/ui/test/shortcutBindings.test.ts`

**Interfaces:**
- Consumes: Task 1 的 `getDefaultShortcutBindings(id, platform?)`、`detectShortcutPlatform(platformInfo?)`、`ShortcutPlatform`；Task 2 的 `openLauncher` 命令表条目
- Produces:
  - `interface RecordShortcutBindingOptions { allowModifierOnlyKey?: boolean }`
  - `recordShortcutBinding(event, platformInfo?, options?: RecordShortcutBindingOptions)`
  - `resolveEffectiveShortcutBindings(overrides?, platform?: ShortcutPlatform)`

- [ ] **Step 1: 追加失败用例到 `packages/ui/test/shortcutBindings.test.ts`**

在文件末尾追加（`keyEvent`、`MAC`/`WIN`/`LINUX` 已在文件顶部定义）：

```ts
describe("openLauncher 相关内核能力", () => {
  it("裸 AltRight/AltLeft 仅 allowModifierOnlyKey 时产出绑定", () => {
    const altRight = keyEvent({ key: "Alt", code: "AltRight", altKey: true });
    expect(recordShortcutBinding(altRight, WIN)).toEqual({ kind: "pending" });
    expect(recordShortcutBinding(altRight, WIN, { allowModifierOnlyKey: true })).toEqual({
      kind: "binding",
      binding: "AltRight",
    });
    const ctrlAltRight = keyEvent({ key: "Alt", code: "AltRight", altKey: true, ctrlKey: true });
    expect(recordShortcutBinding(ctrlAltRight, WIN, { allowModifierOnlyKey: true })).toEqual({
      kind: "pending",
    });
  });

  it("Ctrl+Shift+Space 可录制且 Space 为合法绑定键", () => {
    const space = keyEvent({ key: " ", code: "Space", ctrlKey: true, shiftKey: true });
    expect(recordShortcutBinding(space, LINUX)).toEqual({
      kind: "binding",
      binding: "CmdOrCtrl+Shift+Space",
    });
    expect(isValidShortcutBinding("CmdOrCtrl+Shift+Space")).toBe(true);
  });

  it("生效表按平台解析 openLauncher 默认绑定", () => {
    expect(resolveEffectiveShortcutBindings(undefined, "linux").openLauncher).toEqual([
      "CmdOrCtrl+Shift+Space",
    ]);
    expect(resolveEffectiveShortcutBindings(undefined, "win32").openLauncher).toEqual(["AltRight"]);
  });

  it("Space 为 global 作用域保留键，composer 不受限", () => {
    expect(checkShortcutBindingConflict("toggleSidebar", "Space")).toMatchObject({
      kind: "reserved",
    });
    expect(checkShortcutBindingConflict("composerSend", "Space")).toBeNull();
  });

  it("openLauncher 的默认键被其它命令占用时给出占用者，抢绑后 openLauncher 清空", () => {
    expect(
      checkShortcutBindingConflict("toggleSidebar", "AltRight", undefined, {
        platformInfo: WIN,
      }),
    ).toEqual({ kind: "occupied", ownerCommandId: "openLauncher", binding: "AltRight" });
    const next = buildShortcutOverridesAfterSteal(undefined, "toggleSidebar", "AltRight", {
      platformInfo: WIN,
    });
    expect(next.openLauncher).toEqual([]);
    expect(next.toggleSidebar).toEqual(["AltRight"]);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm exec vitest run packages/ui/test/shortcutBindings.test.ts`
Expected: FAIL —— `Space` 不被识别、裸 Alt 仍 pending、平台参数无效果、openLauncher 冲突不命中。

- [ ] **Step 3: 修改 `packages/ui/src/shortcuts/bindings.ts`**

3.1 import 改为：

```ts
import {
  getDefaultShortcutBindings,
  type ParsedShortcutBinding,
  type ShortcutCommandId,
  type ShortcutPlatform,
  parseShortcutBinding,
  serializeShortcutBinding,
  SHORTCUT_COMMANDS,
} from "@quin/shared";
```

3.2 `CODE_TO_KEY` 里 `Enter: "Enter",` 后加一行：

```ts
  // Space：openLauncher 的 Linux 默认绑定（CmdOrCtrl+Shift+Space）与普通录制需要
  Space: "Space",
```

3.3 录制器：把函数头替换为下列代码（在 `recordShortcutBinding` 前定义 options 接口）：

```ts
export interface RecordShortcutBindingOptions {
  /** 允许裸 AltLeft/AltRight 作为绑定（OS 级全局热键命令专用，见 entry.allowsModifierOnlyKey）。 */
  allowModifierOnlyKey?: boolean;
}

export function recordShortcutBinding(
  event: ShortcutBindingEvent,
  platformInfo?: KeyboardShortcutPlatformInfo,
  options?: RecordShortcutBindingOptions,
): ShortcutRecordResult {
  if (event.repeat === true) {
    return { kind: "pending" };
  }
  if (
    options?.allowModifierOnlyKey === true &&
    (event.code === "AltRight" || event.code === "AltLeft") &&
    event.altKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.metaKey
  ) {
    return { kind: "binding", binding: event.code };
  }
  if (isModifierOnlyKey(event.key)) {
    return { kind: "pending" };
  }
```

（其后 `if (isImeEvent(event)) { ... }` 等逻辑保持不变。）

3.4 替换 `resolveEffectiveShortcutBindings` 为：

```ts
export function resolveEffectiveShortcutBindings(
  overrides?: Record<string, readonly string[]>,
  platform?: ShortcutPlatform,
): EffectiveShortcutBindings {
  const effective: Record<ShortcutCommandId, readonly string[]> = {} as Record<
    ShortcutCommandId,
    readonly string[]
  >;
  for (const entry of SHORTCUT_COMMANDS) {
    const defaults = getDefaultShortcutBindings(entry.id, platform);
    const override = overrides?.[entry.id];
    if (override === undefined) {
      effective[entry.id] = defaults;
      continue;
    }
    const valid = override.filter((binding) => parseShortcutBinding(binding) !== null);
    if (override.length > 0 && valid.length === 0) {
      logger.warn("[shortcuts] 覆盖绑定全部非法，回退默认", { commandId: entry.id, override });
      effective[entry.id] = defaults;
      continue;
    }
    if (valid.length !== override.length) {
      logger.warn("[shortcuts] 忽略非法覆盖条目", { commandId: entry.id, override });
    }
    effective[entry.id] = valid;
  }
  return effective;
}
```

- [ ] **Step 4: 修改 `packages/ui/src/shortcuts/conflicts.ts`**

4.1 import 行改为：

```ts
import {
  detectShortcutPlatform,
  parseShortcutBinding,
  SHORTCUT_COMMANDS,
  type ShortcutCommandId,
} from "@quin/shared";
```

4.2 保留键注释与列表更新（文件顶部注释）：把含 `注：Escape/Enter/Tab/Space/Backspace 中 Enter 已入键名白名单` 的段落改为：

```ts
 * 注：Enter 与 Space 已入键名白名单（Enter 供 composer、Space 供 openLauncher 组合键需要），
 * 显式列在黑名单里挡住 global 作用域裸键；Escape/Tab/Backspace 仍不在键名白名单内。
```

在 `"Enter",` 之后追加 `"Space",`：

```ts
  // Enter / Space：键名白名单放开后 global 作用域必须显式挡住
  // （对话框确认键 / 空格全局化会毁掉所有确认与输入交互）；composer 作用域不受此限。
  "Enter",
  "Space",
]);
```

4.3 `checkShortcutBindingConflict` 内：

```ts
  const effective = resolveEffectiveShortcutBindings(
    overrides,
    detectShortcutPlatform(options?.platformInfo),
  );
```

4.4 `checkGlobalHotkeyConflict` 内：

```ts
  const effective = resolveEffectiveShortcutBindings(
    overrides,
    detectShortcutPlatform(options?.platformInfo),
  );
```

4.5 `buildShortcutOverridesAfterSteal` 内同样的：

```ts
  const effective = resolveEffectiveShortcutBindings(
    overrides,
    detectShortcutPlatform(options?.platformInfo),
  );
```

（其余调用 `resolveEffectiveShortcutBindings(overrides)` 的 builder 保持不动——默认平台探测即可。）

- [ ] **Step 5: 跑测试确认通过 + 回归冲突测试**

Run: `pnpm exec vitest run packages/ui/test/shortcutBindings.test.ts`
Expected: PASS（新增 5 个用例 + 既有全部用例）。

- [ ] **Step 6: 顺手跑 `packages/ui/test/composerShortcuts.test.ts` 防止 Space/平台改动回归**

Run: `pnpm exec vitest run packages/ui/test/composerShortcuts.test.ts`
Expected: PASS。

---

### Task 4: UI 设置页与旧字段清除哨兵

**Files:**
- Modify: `packages/ui/src/shortcuts/useShortcutBindings.ts`
- Modify: `packages/ui/src/settings/useShortcutRecording.ts`
- Modify: `packages/ui/src/settings/ShortcutSettingsSection.tsx`
- Modify: `packages/services/src/setting/normalizeSettingsPatch.ts`
- Test: `packages/services/test/voiceSettingsPatch.test.ts`

**Interfaces:**
- Consumes: Task 1 `detectShortcutPlatform`、`resolveShortcutBindingsOverrides`；Task 2 `resolveShortcutBindingsOverrides`（shared 导出）；Task 3 `RecordShortcutBindingOptions`
- Produces: 设置页对 `openLauncher` 的读写统一走 `shortcutBindings.openLauncher`，同时用 `launcherShortcut: ""` 清除旧字段（services 归一为删除）。

- [ ] **Step 1: 追加失败用例到 `packages/services/test/voiceSettingsPatch.test.ts`**

```ts
test("清除旧 launcherShortcut：空串归一成 undefined，非空保留原样", () => {
  assert.equal(normalizeSettingsPatch({ launcherShortcut: "" }).launcherShortcut, undefined);
  assert.equal(normalizeSettingsPatch({ launcherShortcut: "   " }).launcherShortcut, undefined);
  assert.equal(
    normalizeSettingsPatch({ launcherShortcut: "AltRight" }).launcherShortcut,
    "AltRight",
  );
  assert.equal("launcherShortcut" in normalizeSettingsPatch({ offlineMode: true }), false);
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `node scripts/run-node-tests.mjs packages/services/test/voiceSettingsPatch.test.ts`
Expected: FAIL —— 空串仍返回 `""`。

- [ ] **Step 3: 修改 `packages/services/src/setting/normalizeSettingsPatch.ts`**

在 `return normalizedPatch;` 之前插入：

```ts
  if (
    "launcherShortcut" in normalizedPatch &&
    typeof normalizedPatch.launcherShortcut === "string" &&
    normalizedPatch.launcherShortcut.trim().length === 0
  ) {
    // 旧 launcherShortcut 已并入 shortcutBindings.openLauncher；设置页改键时附带空串哨兵
    // 清除旧字段（RPC 会吞 undefined，空串在这里归一成删除）。
    normalizedPatch.launcherShortcut = undefined;
  }
```

- [ ] **Step 4: 修改 `packages/ui/src/shortcuts/useShortcutBindings.ts`**

整体替换文件内容为：

```ts
/**
 * 快捷键内核的 React 桥接：生效表与展示 label 的唯一 hook 出口。
 *
 * 数据来源是 useSettings 的共享快照（setting.json），因此设置页写入 → update → refresh
 * 后所有消费方自动重算；不引入独立的 store/广播通道。
 */
import { useMemo } from "react";
import {
  detectShortcutPlatform,
  resolveShortcutBindingsOverrides,
  type ShortcutCommandId,
} from "@quin/shared";
import { useSettings } from "@/hooks/useSettingService.js";
import { resolveEffectiveShortcutBindings, type EffectiveShortcutBindings } from "./bindings.js";
import { formatShortcutBindingLabel } from "./label.js";

/** 当前生效的快捷键表（默认 + 用户覆盖合并后的只读视图；旧 launcherShortcut 折算为 openLauncher 覆盖）。 */
export function useEffectiveShortcutBindings(): EffectiveShortcutBindings {
  const { settings } = useSettings();
  const shortcutBindings = settings?.shortcutBindings;
  const launcherShortcut = settings?.launcherShortcut;
  return useMemo(() => {
    const platform = detectShortcutPlatform();
    const overrides = resolveShortcutBindingsOverrides(
      { shortcutBindings, launcherShortcut },
      platform,
    );
    return resolveEffectiveShortcutBindings(overrides, platform);
  }, [shortcutBindings, launcherShortcut]);
}

/**
 * 命令展示 label：生效表首个绑定格式化。
 * 未分配（覆盖为显式空数组）返回空串、不回退默认展示——tooltip 提示的键位必须与实际
 * 生效一致，否则清除后的命令仍提示默认键、按键却不响应（空数组语义的展示侧延伸）。
 * 生效表按命令表全集构建，只有非法 commandId 才会缺键，同样按无键处理。
 */
export function useShortcutCommandLabel(commandId: ShortcutCommandId): string {
  const effective = useEffectiveShortcutBindings();
  const first = effective[commandId]?.[0] ?? "";
  return first === "" ? "" : formatShortcutBindingLabel(first);
}
```

- [ ] **Step 5: 修改 `packages/ui/src/settings/useShortcutRecording.ts`**

5.1 import 补 `SHORTCUT_COMMANDS`：

```ts
import { SHORTCUT_COMMANDS, type ShortcutCommandId } from "@quin/shared";
```

5.2 把 `const result = recordShortcutBinding(event);` 替换为：

```ts
        const commandEntry = SHORTCUT_COMMANDS.find((entry) => entry.id === current.commandId);
        const result = recordShortcutBinding(event, undefined, {
          allowModifierOnlyKey: commandEntry?.allowsModifierOnlyKey === true,
        });
```

- [ ] **Step 6: 修改 `packages/ui/src/settings/ShortcutSettingsSection.tsx`**

6.1 顶部 import 调整：

- 删 `import { Keyboard, Pencil, RotateCcw, Trash2 } from "lucide-react";` → `import { RotateCcw } from "lucide-react";`
- 删 `import { Kbd, KbdGroup } from "@/components/ui/kbd.js";`
- shared import 改为：

```ts
import {
  detectShortcutPlatform,
  SHORTCUT_COMMANDS,
  getDefaultShortcutBindings,
  resolveShortcutBindingsOverrides,
  type ShortcutCommandId,
} from "@quin/shared";
```

6.2 删除 `launcherShortcutParts` 函数（第 43-47 行附近）：

```ts
function launcherShortcutParts(value: string): string[] { ... }
```

6.3 删除两个状态：

```ts
  const [launcherRecording, setLauncherRecording] = useState(false);
  const [launcherPreview, setLauncherPreview] = useState<string | null>(null);
```

6.4 overrides / effective 改为：

```ts
  const shortcutBindings = settings?.shortcutBindings;
  const launcherShortcut = settings?.launcherShortcut;
  const overrides = useMemo(
    () =>
      resolveShortcutBindingsOverrides({ shortcutBindings, launcherShortcut }, detectShortcutPlatform()),
    [shortcutBindings, launcherShortcut],
  );
  const effective = useMemo(
    () => resolveEffectiveShortcutBindings(overrides, detectShortcutPlatform()),
    [overrides],
  );
```

（原来 `const overrides = settings?.shortcutBindings;` 与 `const effective = useMemo(() => resolveEffectiveShortcutBindings(overrides), [overrides]);` 替换掉。）

6.5 `persistBindings` 中：

```ts
        await update({ shortcutBindings: next, launcherShortcut: "" });
```

6.6 `clearBinding` 中默认键读取改为：

```ts
      const defaultBinding = getDefaultShortcutBindings(commandId, detectShortcutPlatform())[0];
```

6.7 删除整个 `// 启动器唤起快捷键：与其他命令相同的「点击铅笔/键帽 → 录制」交互（支持右键 Alt 单键）。` 的 `useEffect(...)`（原第 230-283 行，依赖 `[launcherRecording, update]`）以及：

```ts
  const isLinuxPlatform =
    typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("linux");
  const launcherShortcut = resolveLauncherShortcut(
    settings?.launcherShortcut,
    isLinuxPlatform ? "linux" : "darwin",
  );
```

6.8 删除 JSX 中自定义 launcher 行整块（当前文件第 350-453 行）：

```tsx
        <div
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_80px_72px] items-center border-t border-border px-4 py-3 text-ui-base"
          data-testid="settings-shortcut-row-launcher"
        >
          ...
        </div>
```

（从 `data-testid="settings-shortcut-row-launcher"` 的开标签删到该块闭合 `</div>`，含内部 `settings-shortcut-bind-launcher*` / `settings-shortcut-edit-launcher` / `settings-shortcut-clear-launcher` 按钮，以及紧邻其后的 `LauncherHotkeyStatusNotice` 条件块——后者在 6.9 用新条件写回。）

6.9 状态提示条件改为：

```tsx
        {(effective.openLauncher ?? []).length > 0 ? (
          <LauncherHotkeyStatusNotice className="border-t border-border px-4 py-3" />
        ) : null}
```

- [ ] **Step 7: 跑 services 测试确认通过**

Run: `node scripts/run-node-tests.mjs packages/services/test/voiceSettingsPatch.test.ts`
Expected: PASS。

- [ ] **Step 8: 跑 UI 快捷键测试确认无回归，并跑 lint 改过的 ui/services 文件**

Run: `pnpm exec vitest run packages/ui/test/shortcutBindings.test.ts`
Expected: PASS。
Run: `pnpm exec oxlint packages/ui/src/settings/ShortcutSettingsSection.tsx packages/ui/src/settings/useShortcutRecording.ts packages/ui/src/shortcuts/useShortcutBindings.ts packages/services/src/setting/normalizeSettingsPatch.ts`
Expected: 无 error（unused import 等必须为 0）。

---

### Task 5: 主进程消费统一绑定

**Files:**
- Create: `packages/desktop/src/main/launcherHotkeyAccelerator.ts`
- Modify: `packages/desktop/src/main/desktopLauncherService.ts`
- Modify: `packages/desktop/src/main/index.ts`
- Test: `packages/desktop/test/launcherHotkeyAccelerator.test.ts`（新建，Vitest 风格）

**Interfaces:**
- Consumes: Task 1 `toElectronAccelerator`；Task 2 `resolveLauncherShortcutBindings`
- Produces: `toLauncherHotkeyAccelerator(binding: string): string | null`；`desktopLauncherService.refreshHotkey` 从 `shortcutBindings.openLauncher` / 旧 `launcherShortcut` / 平台默认解析并注册所有生效绑定。

- [ ] **Step 1: 新建失败测试 `packages/desktop/test/launcherHotkeyAccelerator.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { toLauncherHotkeyAccelerator } from "../src/main/launcherHotkeyAccelerator.js";

describe("toLauncherHotkeyAccelerator", () => {
  it("单 token 原样保留（键盘钩子 helper 键表）", () => {
    expect(toLauncherHotkeyAccelerator("AltRight")).toBe("AltRight");
    expect(toLauncherHotkeyAccelerator("AltLeft")).toBe("AltLeft");
    expect(toLauncherHotkeyAccelerator("F9")).toBe("F9");
  });

  it("组合键转 Electron 加速键；空串/无法映射返回 null", () => {
    expect(toLauncherHotkeyAccelerator("CmdOrCtrl+Shift+Space")).toBe(
      "CommandOrControl+Shift+Space",
    );
    expect(toLauncherHotkeyAccelerator("")).toBeNull();
    expect(toLauncherHotkeyAccelerator("CmdOrCtrl+Escape")).toBeNull();
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm exec vitest run packages/desktop/test/launcherHotkeyAccelerator.test.ts`
Expected: FAIL —— 模块不存在。

- [ ] **Step 3: 新建 `packages/desktop/src/main/launcherHotkeyAccelerator.ts`**

```ts
import { toElectronAccelerator } from "@quin/shared";

/**
 * 快捷键内核绑定串 → 传给热键仲裁器 / 平台后端的注册加速键。
 * - 单 token（AltRight/AltLeft/F1..F12 等）原样交给键盘钩子 helper（支持 down/up 两相与吞键）；
 * - 组合键走 Electron 加速键转换（globalShortcut 单击触发；helper 只支持单键 token）；
 * - 空串或无法映射返回 null，调用方按不可用上报。
 */
export function toLauncherHotkeyAccelerator(binding: string): string | null {
  const trimmed = binding.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (!trimmed.includes("+")) {
    return trimmed;
  }
  return toElectronAccelerator(trimmed);
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm exec vitest run packages/desktop/test/launcherHotkeyAccelerator.test.ts`
Expected: PASS。

- [ ] **Step 5: 修改 `packages/desktop/src/main/desktopLauncherService.ts`**

5.1 import 区：

- 在 `@quin/shared` 的 import 列表加 `resolveLauncherShortcutBindings,`（保留原有 `resolveLauncherShortcut`，因为它仍在文件底部被 re-export）。
- 在 `createLauncherPressController` import 附近新增：

```ts
import { toLauncherHotkeyAccelerator } from "./launcherHotkeyAccelerator.js";
```

5.2 变量声明（原 `let registeredShortcut: string | null = null;`）改为：

```ts
  let registeredShortcuts: string[] = [];
```

5.3 `buildRuntimeState` 中 `shortcut: launcher.shortcut,` 改为：

```ts
      shortcut: resolveLauncherShortcutBindings(settings, process.platform)[0] ?? "",
```

5.4 用下面整段替换原 `const refreshHotkey = async (refreshOptions?: { force?: boolean }): Promise<void> => { ... };`（从该行到对应 `};` 结束，原第 528-600 行）：

```ts
  const refreshHotkey = async (refreshOptions?: { force?: boolean }): Promise<void> => {
    const settings = await options.getSettings();
    settingsTheme = "system";
    settingsLocale = settings.locale || settingsLocale;
    const launcher = resolveLauncherSettings(settings);
    const shortcutOverride = options.getShortcutOverride
      ? await options.getShortcutOverride()
      : undefined;
    const desiredBindings: readonly string[] =
      shortcutOverride !== undefined
        ? shortcutOverride.trim().length === 0
          ? []
          : [shortcutOverride.trim()]
        : resolveLauncherShortcutBindings(settings, process.platform);
    const arbitrator = getArbitrator();
    const ownerId = "launcher";
    const releaseRegistered = (): void => {
      for (const accelerator of registeredShortcuts) {
        arbitrator.unregister(ownerId, accelerator);
      }
      registeredShortcuts = [];
    };
    if (refreshOptions?.force && registeredShortcuts.length > 0) {
      // 「重新检测 / 授权后重试」：先放开旧的再重注册，不能走下面的幂等短路。
      releaseRegistered();
      pressController.cancelPress();
    }
    if (!launcher.enabled || desiredBindings.length === 0) {
      if (registeredShortcuts.length > 0) {
        releaseRegistered();
        pressController.cancelPress();
      }
      setHotkeyStatus({ state: "disabled" });
      lastRuntimeState = await buildRuntimeState();
      return;
    }
    const accelerators: string[] = [];
    for (const binding of desiredBindings) {
      const accelerator = toLauncherHotkeyAccelerator(binding);
      if (accelerator !== null && !accelerators.includes(accelerator)) {
        accelerators.push(accelerator);
      }
    }
    if (accelerators.length === 0) {
      // 绑定串全部无法映射为可注册加速键：如实上报不可用。
      releaseRegistered();
      setHotkeyStatus({
        state: "unavailable",
        accelerator: desiredBindings[0] ?? "",
        reason: "invalid",
      });
      lastRuntimeState = await buildRuntimeState();
      return;
    }
    const sameSet =
      registeredShortcuts.length === accelerators.length &&
      registeredShortcuts.every((accelerator) => accelerators.includes(accelerator));
    if (!sameSet && registeredShortcuts.length > 0) {
      releaseRegistered();
      pressController.cancelPress();
    }
    if (sameSet) {
      lastRuntimeState = await buildRuntimeState();
      return;
    }
    let firstFailure: { accelerator: string; reason: "invalid" | "conflict" | "unavailable" } | null =
      null;
    for (const accelerator of accelerators) {
      const result = arbitrator.register(ownerId, accelerator, {
        down: () => pressController.press(),
        up: () => pressController.release(),
        trigger: () => {
          pressController.press();
          setTimeout(() => pressController.release(), 0);
        },
        // helper 的失败（如 macOS 辅助功能未授权）发生在 register 返回之后：如实更新状态。
        onStatusChange: (status) => {
          if (!registeredShortcuts.includes(accelerator)) return;
          if (status.state === "registered") {
            setHotkeyStatus({
              state: "registered",
              accelerator: desiredBindings[0] ?? accelerator,
            });
          } else {
            setHotkeyStatus({
              state: "unavailable",
              accelerator: desiredBindings[0] ?? accelerator,
              reason: status.reason,
            });
          }
        },
      });
      if (result.ok) {
        registeredShortcuts.push(accelerator);
      } else if (firstFailure === null) {
        firstFailure = { accelerator: result.accelerator, reason: result.reason };
      }
    }
    if (firstFailure !== null) {
      logger.warn("[launcher] hotkey registration failed", firstFailure);
      setHotkeyStatus({
        state: "unavailable",
        accelerator: desiredBindings[0] ?? firstFailure.accelerator,
        reason: firstFailure.reason,
      });
    } else {
      setHotkeyStatus({
        state: "registered",
        accelerator: desiredBindings[0] ?? accelerators[0] ?? "",
      });
    }
    lastRuntimeState = await buildRuntimeState();
    if (settingsLocale) {
      // 启动器窗口在屏时，语言切换后下次显示即可生效；窗口重建会读取 settingsLocale。
    }
  };
```

5.5 `dispose()` 中原来的：

```ts
      if (registeredShortcut) {
        getArbitrator().unregister("launcher", registeredShortcut);
        registeredShortcut = null;
      }
```

改为：

```ts
      for (const accelerator of registeredShortcuts) {
        getArbitrator().unregister("launcher", accelerator);
      }
      registeredShortcuts = [];
```

- [ ] **Step 6: 修改 `packages/desktop/src/main/index.ts`**

在 `syncImmediateAppSettings` 的 `if (patch.shortcutBindings !== undefined) { ... }` 分支末尾（广播 `SettingsChanged` 循环之后）追加：

```ts
    // 启动器热键（openLauncher）同样存于 shortcutBindings：改绑后按生效绑定重注册 OS 级热键。
    void refreshDesktopToolHotkeys();
```

- [ ] **Step 7: 跑测试确认通过 + 回归热键相关测试**

Run: `pnpm exec vitest run packages/desktop/test/launcherHotkeyAccelerator.test.ts`
Expected: PASS。
Run: `node scripts/run-node-tests.mjs packages/desktop/test/launcherPressController.test.ts`
Expected: PASS（行为未变回归）。
Run: `node scripts/run-node-tests.mjs packages/desktop/test/launcherHotkeyArbitrator.test.ts`
Expected: PASS。

---

### Task 6: i18n 文案（10 个 locale）

**Files（均在 `D:\projects\Quin\quin-work\packages\ui\src\i18n\locales\`）：**
- Modify: `zh-CN.ts`、`en-US.ts`、`es-ES.ts`、`hi-IN.ts`、`id-ID.ts`、`ja-JP.ts`、`ko-KR.ts`、`pt-BR.ts`、`ru-RU.ts`、`tr-TR.ts`

**Interfaces:**
- Consumes: Task 1 的 `openLauncher` 命令 id 与 Task 4 的设置页行（`settings.shortcuts.command.${commandId}`）
- Produces: 每个 locale 有 `settings.shortcuts.command.openLauncher`、没有 `settings.shortcuts.command.voiceDictationHold`。

- [ ] **Step 1: 逐文件替换这两行**

每个 locale 把原 `voiceDictationHold` 那一行替换为 `openLauncher` 的新行（键名与文案如下）：

| 文件 | 旧行 | 新行 |
| --- | --- | --- |
| `zh-CN.ts` | `"settings.shortcuts.command.voiceDictationHold": "按住听写快捷键",` | `"settings.shortcuts.command.openLauncher": "唤起 / 按住听写",` |
| `en-US.ts` | `"settings.shortcuts.command.voiceDictationHold": "Hold to dictate",` | `"settings.shortcuts.command.openLauncher": "Summon / hold to dictate",` |
| `es-ES.ts` | `"settings.shortcuts.command.voiceDictationHold": "Mantener para dictar",` | `"settings.shortcuts.command.openLauncher": "Mostrar / mantener para dictar",` |
| `hi-IN.ts` | `"settings.shortcuts.command.voiceDictationHold": "डिक्टेशन के लिए दबाए रखें",` | `"settings.shortcuts.command.openLauncher": "दिखाएँ / डिक्टेशन के लिए दबाए रखें",` |
| `id-ID.ts` | `"settings.shortcuts.command.voiceDictationHold": "Tahan untuk mendikte",` | `"settings.shortcuts.command.openLauncher": "Panggil / tahan untuk mendikte",` |
| `ja-JP.ts` | `"settings.shortcuts.command.voiceDictationHold": "長押しでディクテーション",` | `"settings.shortcuts.command.openLauncher": "呼び出し / 長押しでディクテーション",` |
| `ko-KR.ts` | `"settings.shortcuts.command.voiceDictationHold": "길게 눌러 받아쓰기",` | `"settings.shortcuts.command.openLauncher": "호출 / 길게 눌러 받아쓰기",` |
| `pt-BR.ts` | `"settings.shortcuts.command.voiceDictationHold": "Segure para ditar",` | `"settings.shortcuts.command.openLauncher": "Invocar / segurar para ditar",` |
| `ru-RU.ts` | `"settings.shortcuts.command.voiceDictationHold": "Удерживать для диктовки",` | `"settings.shortcuts.command.openLauncher": "Показать / удерживать для диктовки",` |
| `tr-TR.ts` | `"settings.shortcuts.command.voiceDictationHold": "Dikte için basılı tut",` | `"settings.shortcuts.command.openLauncher": "Çağır / dikte için basılı tut",` |

- [ ] **Step 2: 确认无残留引用**

Run: `pnpm exec rg -n "voiceDictationHold" packages apps`（若环境无 rg，用 Grep 工具搜索 `voiceDictationHold`）
Expected: 仅剩 `docs/` 历史 spec/plan 可忽略，`packages/*/src` 与 locales 无命中；`settings.shortcuts.command.openLauncher` 在 10 个 locale 均存在。

---

### Task 7: 验证与收尾

**Files:** 无新增修改（验证任务）。

- [ ] **Step 1: 跑全部受影响单测**

Run:
```bash
pnpm exec vitest run packages/shared/test/shortcutCommands.test.ts packages/ui/test/shortcutBindings.test.ts packages/ui/test/composerShortcuts.test.ts packages/desktop/test/launcherHotkeyAccelerator.test.ts
node scripts/run-node-tests.mjs packages/shared/test/launcher.test.ts packages/services/test/voiceSettingsPatch.test.ts packages/desktop/test/launcherPressController.test.ts packages/desktop/test/launcherHotkeyArbitrator.test.ts
```
Expected: 全部 PASS。

- [ ] **Step 2: Lint 改动文件**

Run:
```bash
pnpm exec oxlint packages/shared/src/shortcutCommands.ts packages/shared/src/index.ts packages/shared/src/launcher.ts packages/shared/test/shortcutCommands.test.ts packages/shared/test/launcher.test.ts packages/ui/src/shortcuts/bindings.ts packages/ui/src/shortcuts/conflicts.ts packages/ui/src/shortcuts/useShortcutBindings.ts packages/ui/src/settings/useShortcutRecording.ts packages/ui/src/settings/ShortcutSettingsSection.tsx packages/services/src/setting/normalizeSettingsPatch.ts packages/desktop/src/main/launcherHotkeyAccelerator.ts packages/desktop/src/main/desktopLauncherService.ts packages/desktop/src/main/index.ts packages/desktop/test/launcherHotkeyAccelerator.test.ts
```
Expected: 0 error。

- [ ] **Step 3: 类型检查受影响包（如耗时过长可至少跑 shared 构建）**

Run: `pnpm --filter @quin/shared build`
Expected: 成功（生成 dist 类型）。
Run（可选、耗时较长）: `pnpm run typecheck`
Expected: 通过；若历史遗留错误与本次无关则记录并报告。

- [ ] **Step 4: 手工验收（在已启动的桌面端执行；若开发进程未运行，先按此前记录启动 `QUIN_DEV_RENDERER_PORT=5299 pnpm run dev:desktop`）**

1. 打开 设置 › 快捷键：只剩一行「唤起 / 按住听写」，Win 显示 `Alt` `Right`，不再出现「按住听写快捷键」行。
2. 点击该行铅笔录制新组合（如 Ctrl+Alt+K）→ 保存 → 主窗聚焦时按住应录音、松手停止；主窗最小化/失焦时按应唤起启动器，长按 ≥400ms 听写。
3. 在另一命令（如「切换侧边栏」）录制 `AltRight`（若录制器不产出裸 Alt，可手工改 setting.json 验证冲突）或 Linux 下录 `Ctrl+Shift+Space`：提示被「唤起 / 按住听写」占用；确认抢绑后重启/立即生效时该热键失效。
4. 旧数据兼容：在 `setting.json` 写入 `"launcherShortcut": "Control+Alt+A"` 且删除 `shortcutBindings.openLauncher` → 设置页该行显示 `Ctrl+Alt+A`；写入 `"launcherShortcut": ""` → 显示「未设置」且不注册热键。
5. 对行点垃圾桶清空 → setting.json 里 `shortcutBindings.openLauncher` 为 `[]` 且 `launcherShortcut` 键消失 → 热键注销；随后录制默认（Restore default，Backspace）→ 回到平台默认；旧 `launcherShortcut` 不复活。

- [ ] **Step 5: 不执行 git 提交；向用户汇报改动文件清单、测试结果与手工验收结果。**

---

## 自查记录（写计划时对照 spec）

- **Spec 覆盖**：4.1（Task 1）、4.2（Task 3 + Task 4 useShortcutRecording）、4.3（Task 2 + Task 4 normalizeSettingsPatch）、4.4（Task 1 的 `toElectronAccelerator` + Task 5）、4.5（Task 4 + Task 6）、4.6（Task 3 conflicts 测试）、4.7（Task 1/2 无 schema 改动）。
- **占位符**：无 TBD/TODO；每个代码步骤均为完整可粘贴代码。
- **命名一致性**：`resolveLauncherShortcutBindings` / `resolveShortcutBindingsOverrides` / `migrateLegacyLauncherAccelerator` / `detectShortcutPlatform` / `toElectronAccelerator` / `toLauncherHotkeyAccelerator` / `LAUNCHER_SHORTCUT_COMMAND_ID` 在所有任务中一致；`openLauncher` 的 `channel: "global"` 与 `allowsModifierOnlyKey` 在 Task 1/3/4/5 一致。
- **已知取舍**：`buildRuntimeState().shortcut` 取生效绑定首条原始内核串（Linux 默认会显示为 `CmdOrCtrl+Shift+Space`，启动器提示里的既有 `AltRight` 替换逻辑仍生效）；多绑定注册为「逐条注册、任一失败即 unavailable」；`ShortcutSettingsSection` 写 `launcherShortcut: ""` 对任意命令写入都附带（合并 overrides 已含 openLauncher，语义安全）。

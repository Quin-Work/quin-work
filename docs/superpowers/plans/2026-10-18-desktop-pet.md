# Quin Work 桌面宠物 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 Quin Work 三平台桌面端实现透明置顶、点击穿透、可拖拽的桌面宠物「小囊」，含完整动画状态机、任务气泡与气泡内授权/提问交互。

**Architecture:** 主进程 `desktopPet/` 模块管理三个 BrowserWindow（宠物、菜单、气泡）、几何/穿透/持久化；三个独立轻量 Vite 渲染页负责表现与状态机；主窗口渲染层通过 `useDesktopPetTaskBridge` 聚合任务快照并复用 `acquireWorkspaceConnection` 的 transport 执行 `resolveInteraction`。

**Tech Stack:** Electron 41、React 19、TypeScript 6、Vite 8、tsup、zod、node:test、Pillow（仅生成热区产物时使用）。

## Global Constraints

- **所有对话、注释、文档使用简体中文**；技术术语保留英文。
- **git 操作只能由用户手动执行**：本计划不包含任何 `git add` / `git commit` / `git stash` / `git reset`。每个任务末尾是检查点，提示用户自行提交。
- 平台范围：**Windows / macOS / Linux 全部启用**；规格中「仅 win32」作废。
- 素材基准：现有 webp 为 **240×240**，不重采样；不新增 384×580 / 512 画布逻辑。
- 所有新 UI 必须沿用 `@quin/ui` 的 shadcn/radix 体系与主题变量；气泡与右键菜单按 OfficeAce 设计稿使用固定浅色样式，属规格明确例外。
- 所有 IPC 回调必须校验 `event.sender` 与 generation；任务字段硬限制：`threadId ≤128`、`title ≤200`、`status ∈ running|completed|error|attention`。
- 宠物窗口参数：`frame:false, transparent:true, resizable:false, skipTaskbar:true, alwaysOnTop:true, hasShadow:false, backgroundColor:'#00000000', show:false`，`did-finish-load` 后 `showInactive()`。
- 动画统一 24fps；热区下标 = `floor(playedMs × 24 / 1000)`，循环取模、非循环封顶。
- 不整合任何上游遥测。
- 基线提示：`packages/desktop` 的 `tsconfig.main.json` 有 6 个既有错误（autoUpdater×2 / browserPlaywrightExecutor / desktopCronScheduler / genUiProtocol.test / webRemoteControlManager），不属于本计划回归。

---

## File Map

**Create**

| 路径 | 职责 |
| --- | --- |
| `packages/shared/src/desktop-pet.ts` | 宠物 IPC 类型、任务/交互 schema、通道常量 |
| `packages/shared/test/desktop-pet.test.ts` | schema 与截断测试 |
| `packages/desktop/src/main/desktopPet/desktopPetGeometry.ts` | 缩放/包络/默认位置/钳制 |
| `packages/desktop/src/main/desktopPet/desktopPetHitTest.ts` | 帧索引、光标换算、50ms 轮询 |
| `packages/desktop/src/main/desktopPet/desktopPetStore.ts` | `desktop-pet.json` 读写 |
| `packages/desktop/src/main/desktopPet/desktopPetWindow.ts` | 宠物窗口 |
| `packages/desktop/src/main/desktopPet/desktopPetMenuWindow.ts` | 右键菜单窗口 |
| `packages/desktop/src/main/desktopPet/desktopPetTaskPopupWindow.ts` | 任务气泡窗口 |
| `packages/desktop/src/main/desktopPet/desktopPetTaskBridge.ts` | 任务合并/校验/礼花/气泡策略 |
| `packages/desktop/src/main/desktopPet/index.ts` | 注册、设置/电源/显示器/崩溃生命周期 |
| `packages/desktop/src/preload/desktopPet.ts` | 三窗口共用 preload |
| `packages/desktop/src/renderer/desktop-pet.html` | 宠物页入口 |
| `packages/desktop/src/renderer/pet-menu.html` | 菜单页入口 |
| `packages/desktop/src/renderer/task-popup.html` | 气泡页入口 |
| `packages/desktop/src/renderer/src/desktop-pet/main.tsx` | 宠物页挂载 |
| `packages/desktop/src/renderer/src/desktop-pet/PetStage.tsx` | 动画叠放与礼花 |
| `packages/desktop/src/renderer/src/desktop-pet/usePetStateMachine.ts` | 状态机 |
| `packages/desktop/src/renderer/src/desktop-pet/usePetDrag.ts` | 拖拽 |
| `packages/desktop/src/renderer/src/desktop-pet/petAnimations.ts` | 动画资源表 |
| `packages/desktop/src/renderer/src/pet-menu/main.tsx` | 菜单页挂载 |
| `packages/desktop/src/renderer/src/pet-menu/PetMenu.tsx` | 菜单 UI |
| `packages/desktop/src/renderer/src/task-popup/main.tsx` | 气泡页挂载 |
| `packages/desktop/src/renderer/src/task-popup/TaskPopup.tsx` | 气泡三形态 |
| `packages/desktop/src/renderer/src/task-popup/InteractionCard.tsx` | 授权/提问卡 |
| `packages/ui/src/desktopPet/useDesktopPetTaskBridge.ts` | 主窗口任务桥 |
| `packages/ui/src/settings/DesktopPetSettingsSection.tsx` | 设置页开关 |
| `scripts/generate-desktop-pet-hitmaps.py` | 热区与资源生成 |
| `packages/desktop/test/desktopPetGeometry.test.ts` | 几何测试 |
| `packages/desktop/test/desktopPetHitTest.test.ts` | 命中测试 |
| `packages/desktop/test/desktopPetStore.test.ts` | 持久化测试 |
| `packages/desktop/test/desktopPetTaskBridge.test.ts` | 任务合并测试 |
| `packages/ui/test/desktopPetTaskBridge.test.ts` | 任务投影测试 |

**Modify**

| 路径 | 改动 |
| --- | --- |
| `packages/shared/src/index.ts` | 导出 `desktop-pet.js` |
| `packages/shared/src/channels.ts` | re-export 宠物通道 |
| `packages/shared/src/protocol.ts` | `AppSettings.desktopPetEnabled` |
| `packages/shared/src/validationAppSettings.ts` | 完整/patch schema 增加字段 |
| `packages/desktop/tsup.config.ts` | preload 入口 `desktopPet` |
| `packages/desktop/vite.config.ts` | 三个 HTML 入口 |
| `packages/desktop/src/preload/index.ts` | 主窗口 `getDesktopPetState` / `sendTaskSnapshot` / `sendTaskActionResult` |
| `packages/desktop/src/main/index.ts` | app ready 注册宠物模块；`syncImmediateAppSettings` 转发开关 |
| `packages/desktop/src/main/desktopMainIpcPlatform.ts` | 主窗口宠物 IPC 处理 |
| `packages/ui/src/lib/settingsNavigation.ts` | 新增 `desktopPet` |
| `packages/ui/src/settings/settingsPageConfig.ts` | 新增分区定义 |
| `packages/ui/src/SettingsPage.tsx` | 挂载设置组件 |
| `packages/ui/src/App.tsx` | 挂载任务桥 |
| `packages/ui/src/i18n/locales/zh-CN.ts` / `en-US.ts` | 文案 |

---

### Task 1: Shared 契约、设置字段与通道

**Files:**
- Create: `packages/shared/src/desktop-pet.ts`
- Create: `packages/shared/test/desktop-pet.test.ts`
- Modify: `packages/shared/src/index.ts`
- Modify: `packages/shared/src/channels.ts`
- Modify: `packages/shared/src/protocol.ts`（`AppSettings` 末尾）
- Modify: `packages/shared/src/validationAppSettings.ts:626-753`

**Interfaces:**
- Produces:
  - `DesktopPetChannels: Record<string, string>`
  - `PetTask`, `PetInteraction`, `DesktopPetState`, `DesktopPetTaskPopupState`, `DesktopPetActionResult`
  - `desktopPetTaskSchema`, `sanitizePetTask(input): PetTask | null`
  - `PET_TASK_ID_MAX_CHARS = 128`, `PET_TASK_TITLE_MAX_CHARS = 200`
  - `AppSettings.desktopPetEnabled?: boolean`

- [ ] **Step 1: 写失败测试**

```ts
// packages/shared/test/desktop-pet.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  PET_TASK_ID_MAX_CHARS,
  PET_TASK_TITLE_MAX_CHARS,
  sanitizePetTask,
} from "../src/desktop-pet.js";

test("合法任务保留字段", () => {
  const task = sanitizePetTask({
    threadId: "session-1",
    title: "修复登录",
    status: "running",
    attentionCount: 2,
  });
  assert.deepEqual(task, {
    threadId: "session-1",
    title: "修复登录",
    status: "running",
    attentionCount: 2,
  });
});

test("超长 threadId/title 被截断而不是整条拒绝", () => {
  const task = sanitizePetTask({
    threadId: "x".repeat(PET_TASK_ID_MAX_CHARS + 10),
    title: "y".repeat(PET_TASK_TITLE_MAX_CHARS + 10),
    status: "completed",
  });
  assert.equal(task?.threadId.length, PET_TASK_ID_MAX_CHARS);
  assert.equal(task?.title.length, PET_TASK_TITLE_MAX_CHARS);
});

test("非法 status 返回 null", () => {
  assert.equal(sanitizePetTask({ threadId: "a", title: "b", status: "paused" }), null);
});

test("interaction 只接受 permission/userInput", () => {
  const task = sanitizePetTask({
    threadId: "a",
    title: "b",
    status: "attention",
    interaction: { kind: "permission", interactionId: "i1", summary: "确认", freeText: false, options: [] },
  });
  assert.equal(task?.interaction?.kind, "permission");
  assert.equal(
    sanitizePetTask({
      threadId: "a",
      title: "b",
      status: "attention",
      interaction: { kind: "unknown" },
    }),
    null,
  );
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `cd packages/shared && node ../../scripts/run-node-tests.mjs test/desktop-pet.test.ts`
Expected: FAIL，`Cannot find module '../src/desktop-pet.js'` 或导出不存在。

- [ ] **Step 3: 实现 shared 契约**

```ts
// packages/shared/src/desktop-pet.ts
import { z } from "zod";

/** 任务标识上限：主进程与渲染层双重校验。 */
export const PET_TASK_ID_MAX_CHARS = 128;
/** 任务标题上限：超出截断，避免气泡被恶意/异常长标题撑爆。 */
export const PET_TASK_TITLE_MAX_CHARS = 200;
export const PET_POPUP_MIN_WIDTH = 64;
export const PET_POPUP_MAX_WIDTH = 388;
export const PET_POPUP_MIN_HEIGHT = 48;
export const PET_POPUP_MAX_HEIGHT = 736;
export const PET_MENU_WIDTH = 324;
export const PET_MENU_HEIGHT = 169;

export const DesktopPetChannels = {
  // 主体宠物窗口
  State: "quin:desktop-pet-state",
  FrameHitTest: "quin:desktop-pet-frame-hit-test",
  IntroStarted: "quin:desktop-pet-intro-started",
  CompleteIntro: "quin:desktop-pet-complete-intro",
  WalkStarted: "quin:desktop-pet-walk-started",
  WalkEnded: "quin:desktop-pet-walk-ended",
  Drag: "quin:desktop-pet-drag",
  OpenMenu: "quin:desktop-pet-open-menu",
  MenuAction: "quin:desktop-pet-menu-action",
  SleepPhase: "quin:desktop-pet-sleep-phase",
  SleepEnded: "quin:desktop-pet-sleep-ended",
  AssetError: "quin:desktop-pet-asset-error",
  // 任务气泡
  TaskPopupState: "quin:desktop-pet-task-popup-state",
  TaskPopupResize: "quin:desktop-pet-task-popup-resize",
  TaskPopupDismiss: "quin:desktop-pet-task-popup-dismiss",
  TaskPopupOpenMain: "quin:desktop-pet-task-popup-open-main",
  TaskPopupAction: "quin:desktop-pet-task-popup-action",
  TaskPopupActionResult: "quin:desktop-pet-task-popup-action-result",
  // 主窗口桥
  SyncTaskSnapshot: "quin:desktop-pet-sync-task-snapshot",
  TaskAction: "quin:desktop-pet-task-action",
  TaskActionResult: "quin:desktop-pet-task-action-result",
  GetState: "quin:desktop-pet-get-state",
  GetBootState: "quin:desktop-pet-get-boot-state",
  StateChanged: "quin:desktop-pet-state-changed",
} as const;

export const petTaskStatusSchema = z.enum(["running", "completed", "error", "attention"]);
export type PetTaskStatus = z.infer<typeof petTaskStatusSchema>;

const permissionOptionSchema = z.object({
  optionId: z.string().min(1).max(128),
  label: z.string().min(1).max(120),
  variant: z.enum(["allow", "deny", "neutral"]),
});

const interactionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("permission"),
    interactionId: z.string().min(1).max(128),
    summary: z.string().max(2_000),
    freeText: z.boolean(),
    options: z.array(permissionOptionSchema).max(8),
  }),
  z.object({
    kind: z.literal("userInput"),
    interactionId: z.string().min(1).max(128),
    prompt: z.string().max(2_000),
    freeText: z.boolean(),
    questions: z
      .array(
        z.object({
          question: z.string().max(2_000),
          header: z.string().max(200),
          multiSelect: z.boolean(),
          options: z
            .array(
              z.object({
                value: z.string().max(512),
                label: z.string().max(200),
                description: z.string().max(512).optional(),
              }),
            )
            .max(20),
        }),
      )
      .max(20),
  }),
]);

export type PetPermissionInteraction = Extract<
  z.infer<typeof interactionSchema>,
  { kind: "permission" }
>;
export type PetUserInputInteraction = Extract<
  z.infer<typeof interactionSchema>,
  { kind: "userInput" }
>;
export type PetInteraction = PetPermissionInteraction | PetUserInputInteraction;

export const desktopPetTaskSchema = z.object({
  threadId: z.string().min(1),
  title: z.string(),
  status: petTaskStatusSchema,
  attentionCount: z.number().int().min(0).max(999).optional(),
  interaction: interactionSchema.nullable().optional(),
});

export interface PetTask {
  threadId: string;
  title: string;
  status: PetTaskStatus;
  attentionCount?: number;
  interaction?: PetInteraction | null;
}

/** 主进程/气泡共用的宽松清洗：超长截断，非法 status 或交互直接拒绝整条任务。 */
export function sanitizePetTask(input: unknown): PetTask | null {
  const parsed = desktopPetTaskSchema.safeParse(input);
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    threadId: parsed.data.threadId.slice(0, PET_TASK_ID_MAX_CHARS),
    title: parsed.data.title.slice(0, PET_TASK_TITLE_MAX_CHARS),
  };
}

export interface DesktopPetBounds {
  displayId: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DesktopPetState {
  generation: number;
  baseMode: "loading" | "intro" | "idle";
  taskRunningCount: number;
  taskCompletionToken: number;
  introCompleted: boolean;
}

/** 气泡的展开态由气泡页本地管理，主进程只负责任务事实。 */
export interface DesktopPetTaskPopupState {
  tasks: PetTask[];
}

export type DesktopPetActionResult = {
  requestId: string;
  status: "success" | "handled" | "failed";
  message?: string;
};

export interface DesktopPetAvailability {
  supported: boolean;
  enabled: boolean;
  sessionDisabled: boolean;
}

export interface DesktopPetBootState {
  introCompleted: boolean;
}
```

```ts
// packages/shared/src/index.ts（追加到文件末尾）
export * from "./desktop-pet.js";
```

```ts
// packages/shared/src/channels.ts（在 PlatformChannels 定义之后）
export { DesktopPetChannels } from "./desktop-pet.js";
```

```ts
// packages/shared/src/protocol.ts（AppSettings 末尾，voice 字段之后）
  /** 桌面宠物总开关；缺省 true（首次启动播放开箱登场）。 */
  desktopPetEnabled?: boolean;
```

```ts
// packages/shared/src/validationAppSettings.ts
// ① appSettingsObjectSchema 内，closeToTrayOnWindows 附近：
  desktopPetEnabled: z.boolean().default(true),
// ② appSettingsPatchSchema 内，closeToTrayOnWindows 附近：
  desktopPetEnabled: z.boolean().optional(),
```

- [ ] **Step 4: 运行测试确认通过**

Run: `cd packages/shared && node ../../scripts/run-node-tests.mjs test/desktop-pet.test.ts`
Expected: `# pass 4`

- [ ] **Step 5: 类型检查**

Run: `cd packages/shared && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0（若 shared 无独立 tsconfig，则在仓库根运行 `pnpm typecheck`，只允许基线错误）。

- [ ] **Step 6: 检查点**

请用户手动提交 `packages/shared` 改动。不要自行执行 git 命令。

---

### Task 2: 热区生成脚本与素材落位

**Files:**
- Create: `scripts/generate-desktop-pet-hitmaps.py`
- Create: `packages/desktop/src/renderer/public/desktop-pet/assets/*.webp`（从素材目录复制）
- Create: `packages/desktop/src/renderer/public/desktop-pet/hitmaps/*.json`

**Interfaces:**
- Produces: 11 份热区 JSON，形状 `{ "animation": string, "frames": number[][] }`。
- 产物坐标均为 240×240 源像素。

- [ ] **Step 1: 写生成脚本**

```python
# scripts/generate-desktop-pet-hitmaps.py
"""从 240x240 WebP 动画逐帧生成点击热区。

普通动画取整帧 alpha bbox；celebrate 取最大连通域（身体），
排除左上角独立散开的礼花粒子。产物提交仓库，运行时不再依赖 Pillow。
"""
from __future__ import annotations

import json
import shutil
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "quin-logo" / "小囊动画资源"
OUT_PUBLIC = ROOT / "quin-work" / "packages" / "desktop" / "src" / "renderer" / "public" / "desktop-pet"
ASSETS = OUT_PUBLIC / "assets"
HITMAPS = OUT_PUBLIC / "hitmaps"

ANIMATIONS = [
    "gift-intro", "idle-intro", "idle-standing", "idle-walking",
    "sleep-start", "sleep-loop", "sleep-end",
    "task-start", "task-loop", "task-end",
]
BODY_ONLY = ["celebrate"]
ALPHA_THRESHOLD = 8
INSET_PX = 2


def alpha_bbox(image: Image.Image) -> tuple[int, int, int, int] | None:
    return image.convert("RGBA").getchannel("A").point(
        lambda value: 255 if value > ALPHA_THRESHOLD else 0
    ).getbbox()


def largest_component_bbox(image: Image.Image) -> tuple[int, int, int, int]:
    alpha = image.convert("RGBA").getchannel("A")
    width, height = alpha.size
    mask = [[alpha.getpixel((x, y)) > ALPHA_THRESHOLD for x in range(width)] for y in range(height)]
    seen = [[False] * width for _ in range(height)]
    best_size = 0
    best_box = (0, 0, width, height)
    for y in range(height):
        for x in range(width):
            if not mask[y][x] or seen[y][x]:
                continue
            queue = deque([(y, x)])
            seen[y][x] = True
            count = 0
            min_x = max_x = x
            min_y = max_y = y
            while queue:
                cy, cx = queue.popleft()
                count += 1
                min_x, max_x = min(min_x, cx), max(max_x, cx)
                min_y, max_y = min(min_y, cy), max(max_y, cy)
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < height and 0 <= nx < width and mask[ny][nx] and not seen[ny][nx]:
                        seen[ny][nx] = True
                        queue.append((ny, nx))
            if count > best_size:
                best_size = count
                best_box = (min_x, min_y, max_x + 1, max_y + 1)
    return best_box


def inset(box: tuple[int, int, int, int], size: tuple[int, int]) -> tuple[int, int, int, int]:
    width, height = size
    x1, y1, x2, y2 = box
    return (
        max(0, min(x1 + INSET_PX, x2 - 1)),
        max(0, min(y1 + INSET_PX, y2 - 1)),
        min(width, max(x2 - INSET_PX, x1 + 1)),
        min(height, max(y2 - INSET_PX, y1 + 1)),
    )


def generate(name: str, body_only: bool) -> dict:
    path = SOURCE / f"{name}.webp"
    image = Image.open(path)
    frames: list[list[int]] = []
    for index in range(image.n_frames):
        image.seek(index)
        frame = image.convert("RGBA")
        box = largest_component_bbox(frame) if body_only else alpha_bbox(frame)
        frames.append(list(inset(box, frame.size)) if box else [0, 0, frame.width, frame.height])
    return {"animation": name, "frames": frames}


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    HITMAPS.mkdir(parents=True, exist_ok=True)
    for source_file in SOURCE.glob("*.webp"):
        shutil.copy2(source_file, ASSETS / source_file.name)
    for name in ANIMATIONS + BODY_ONLY:
        payload = generate(name, name in BODY_ONLY)
        (HITMAPS / f"{name}.json").write_text(
            json.dumps(payload, separators=(",", ":")), encoding="utf-8"
        )
        first = payload["frames"][0]
        print(f"{name}: {len(payload['frames'])} frames, first={first}")


if __name__ == "__main__":
    main()
```

- [ ] **Step 2: 运行脚本**

Run: `python scripts/generate-desktop-pet-hitmaps.py`
Expected: 11 行输出，帧数分别为 262 / 9 / 48 / 48 / 138 / 40 / 86 / 120 / 78 / 43 / 96。

- [ ] **Step 3: 校验产物**

Run:
```bash
python - <<'PY'
import json
from pathlib import Path
root = Path("quin-work/packages/desktop/src/renderer/public/desktop-pet/hitmaps")
expected = {"gift-intro":262,"idle-intro":9,"idle-standing":48,"idle-walking":48,
            "sleep-start":138,"sleep-loop":40,"sleep-end":86,
            "task-start":120,"task-loop":78,"task-end":43,"celebrate":96}
for name, count in expected.items():
    data = json.loads((root / f"{name}.json").read_text())
    assert len(data["frames"]) == count, (name, len(data["frames"]))
    for box in data["frames"]:
        assert 0 <= box[0] < box[2] <= 240 and 0 <= box[1] < box[3] <= 240, (name, box)
print("hitmaps ok")
PY
```
Expected: `hitmaps ok`

- [ ] **Step 4: 检查点**

确认 `assets/` 下 13 个文件（12 动画 + sprite）、`hitmaps/` 下 11 个 JSON。请用户手动提交。

---

### Task 3: 几何与命中纯函数

**Files:**
- Create: `packages/desktop/src/main/desktopPet/desktopPetGeometry.ts`
- Create: `packages/desktop/src/main/desktopPet/desktopPetHitTest.ts`（本任务只写纯函数）
- Create: `packages/desktop/test/desktopPetGeometry.test.ts`
- Create: `packages/desktop/test/desktopPetHitTest.test.ts`

**Interfaces:**
- Produces:
  - `PET_SOURCE_SIZE = 240`
  - `PET_VISIBLE_ENVELOPE = { left: 24, top: 20, right: 224, bottom: 236 }`
  - `resolveDisplayScale(workAreaHeight): number`
  - `resolveWindowSize(workAreaHeight): { width; height }`
  - `resolveDefaultWindowPosition(workArea, scale, envelope): { x; y }`
  - `clampWindowPosition(win, workArea, scale, envelope): { x; y }`
  - `resolveFrameIndex(playedMs, frameCount, loop): number`
  - `cursorToSourcePoint(cursor, winOrigin, scale): { x; y }`
  - `resolveHitRect(frames, frameIndex, fallback): Rect`

- [ ] **Step 1: 写测试**

```ts
// packages/desktop/test/desktopPetGeometry.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  PET_SOURCE_SIZE,
  clampWindowPosition,
  resolveDefaultWindowPosition,
  resolveDisplayScale,
  resolveWindowSize,
} from "../src/main/desktopPet/desktopPetGeometry.js";

const envelope = { left: 24, top: 20, right: 224, bottom: 236 };
const workArea = { x: 0, y: 0, width: 1920, height: 1040 };

test("缩放按工作区高度计算并钳制在 0.7-1.8", () => {
  assert.equal(resolveDisplayScale(1040), 1.2);
  assert.equal(resolveDisplayScale(400), 0.7);
  assert.equal(resolveDisplayScale(4000), 1.8);
});

test("窗口尺寸为源尺寸乘缩放后取整", () => {
  assert.deepEqual(resolveWindowSize(1040), { width: Math.round(PET_SOURCE_SIZE * 1.2), height: Math.round(PET_SOURCE_SIZE * 1.2) });
});

test("默认位置按可见包络右下角内缩 8px", () => {
  const position = resolveDefaultWindowPosition(workArea, 1.2, envelope);
  assert.equal(position.x, 1920 - Math.round(224 * 1.2) - 8);
  assert.equal(position.y, 1040 - Math.round(236 * 1.2) - 8);
});

test("钳制保证可见包络完全落在工作区内", () => {
  const scale = 1.2;
  const size = resolveWindowSize(1040);
  const clamped = clampWindowPosition(
    { x: -500, y: 5000, ...size },
    workArea,
    scale,
    envelope,
  );
  const envX = clamped.x + Math.round(envelope.left * scale);
  const envY = clamped.y + Math.round(envelope.top * scale);
  const envRight = clamped.x + Math.round(envelope.right * scale);
  const envBottom = clamped.y + Math.round(envelope.bottom * scale);
  assert.ok(envX >= workArea.x);
  assert.ok(envY >= workArea.y);
  assert.ok(envRight <= workArea.x + workArea.width);
  assert.ok(envBottom <= workArea.y + workArea.height);
});
```

```ts
// packages/desktop/test/desktopPetHitTest.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  cursorToSourcePoint,
  resolveFrameIndex,
  resolveHitRect,
} from "../src/main/desktopPet/desktopPetHitTest.js";

test("循环动画取模，非循环封顶", () => {
  assert.equal(resolveFrameIndex(1000, 48, true), 24);
  assert.equal(resolveFrameIndex(1000, 48, false), 24);
  assert.equal(resolveFrameIndex(5000, 48, true), 120 % 48);
  assert.equal(resolveFrameIndex(5000, 48, false), 47);
  assert.equal(resolveFrameIndex(-10, 48, false), 0);
});

test("屏幕坐标换算为源像素", () => {
  assert.deepEqual(cursorToSourcePoint({ x: 1100, y: 800 }, { x: 1000, y: 700 }, 1.2), {
    x: 83.33333333333333,
    y: 83.33333333333333,
  });
});

test("命中矩形在越界时回退", () => {
  assert.deepEqual(resolveHitRect([[10, 20, 100, 200]], 3, [24, 20, 224, 236]), [10, 20, 100, 200]);
  assert.deepEqual(resolveHitRect([], 0, [24, 20, 224, 236]), [24, 20, 224, 236]);
  assert.deepEqual(resolveHitRect([[10, 20, 100, 200]], 5, [24, 20, 224, 236]), [10, 20, 100, 200]);
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetGeometry.test.ts test/desktopPetHitTest.test.ts`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现几何**

```ts
// packages/desktop/src/main/desktopPet/desktopPetGeometry.ts
export const PET_SOURCE_SIZE = 240;
export const PET_VISIBLE_ENVELOPE = { left: 24, top: 20, right: 224, bottom: 236 } as const;
export const PET_DEFAULT_PADDING = 8;

export interface WorkArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Envelope {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function resolveDisplayScale(workAreaHeight: number): number {
  return clamp(0.7, (1.2 * workAreaHeight) / 1040, 1.8);
}

export function resolveWindowSize(workAreaHeight: number): { width: number; height: number } {
  const size = Math.round(PET_SOURCE_SIZE * resolveDisplayScale(workAreaHeight));
  return { width: size, height: size };
}

export function resolveDefaultWindowPosition(
  workArea: WorkArea,
  scale: number,
  envelope: Envelope = PET_VISIBLE_ENVELOPE,
): { x: number; y: number } {
  return {
    x: workArea.x + workArea.width - Math.round(envelope.right * scale) - PET_DEFAULT_PADDING,
    y: workArea.y + workArea.height - Math.round(envelope.bottom * scale) - PET_DEFAULT_PADDING,
  };
}

export function clampWindowPosition(
  win: WindowRect,
  workArea: WorkArea,
  scale: number,
  envelope: Envelope = PET_VISIBLE_ENVELOPE,
): { x: number; y: number } {
  return {
    x: Math.round(
      clamp(
        win.x,
        workArea.x - Math.round(envelope.left * scale),
        workArea.x + workArea.width - Math.round(envelope.right * scale),
      ),
    ),
    y: Math.round(
      clamp(
        win.y,
        workArea.y - Math.round(envelope.top * scale),
        workArea.y + workArea.height - Math.round(envelope.bottom * scale),
      ),
    ),
  };
}
```

```ts
// packages/desktop/src/main/desktopPet/desktopPetHitTest.ts
export type HitRect = [number, number, number, number];
export const PET_FALLBACK_HIT_RECT: HitRect = [24, 20, 224, 236];

export function resolveFrameIndex(playedMs: number, frameCount: number, loop: boolean): number {
  if (frameCount <= 0) return 0;
  const raw = Math.floor((Math.max(0, playedMs) * 24) / 1000);
  return loop ? raw % frameCount : Math.min(frameCount - 1, raw);
}

export function cursorToSourcePoint(
  cursor: { x: number; y: number },
  winOrigin: { x: number; y: number },
  scale: number,
): { x: number; y: number } {
  return {
    x: (cursor.x - winOrigin.x) / scale,
    y: (cursor.y - winOrigin.y) / scale,
  };
}

export function resolveHitRect(
  frames: readonly HitRect[],
  frameIndex: number,
  fallback: HitRect = PET_FALLBACK_HIT_RECT,
): HitRect {
  if (frames.length === 0) return fallback;
  return frames[Math.min(frames.length - 1, Math.max(0, frameIndex))] ?? fallback;
}

export function isPointInRect(
  point: { x: number; y: number },
  rect: HitRect,
): boolean {
  return point.x >= rect[0] && point.y >= rect[1] && point.x < rect[2] && point.y < rect[3];
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetGeometry.test.ts test/desktopPetHitTest.test.ts`
Expected: `# pass 7`

- [ ] **Step 5: 检查点**

请用户手动提交。

---

### Task 4: 持久化与设置启停

**Files:**
- Create: `packages/desktop/src/main/desktopPet/desktopPetStore.ts`
- Create: `packages/desktop/test/desktopPetStore.test.ts`

> 任务顺序说明：`syncImmediateAppSettings` 的启停接线移到 Task 11（此任务只交付可独立测试的持久化层）。

**Interfaces:**
- Produces:
  - `createDesktopPetStore(filePath): DesktopPetStore`
  - `DesktopPetStore.get(): DesktopPetStoreData`
  - `DesktopPetStore.patch(patch: Partial<DesktopPetStoreData>): void`
  - `DesktopPetStoreData = { introCompleted: boolean; bounds?: DesktopPetBounds }`

- [ ] **Step 1: 写测试**

```ts
// packages/desktop/test/desktopPetStore.test.ts
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createDesktopPetStore } from "../src/main/desktopPet/desktopPetStore.js";

test("缺失文件时返回默认值", () => {
  const dir = mkdtempSync(join(tmpdir(), "quin-pet-"));
  const store = createDesktopPetStore(join(dir, "desktop-pet.json"));
  assert.deepEqual(store.get(), { introCompleted: false });
});

test("patch 原子写入并可重新读取", () => {
  const dir = mkdtempSync(join(tmpdir(), "quin-pet-"));
  const file = join(dir, "desktop-pet.json");
  const store = createDesktopPetStore(file);
  store.patch({ introCompleted: true });
  const raw = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(raw.introCompleted, true);
  assert.equal(createDesktopPetStore(file).get().introCompleted, true);
});

test("损坏 JSON 回退默认值", () => {
  const dir = mkdtempSync(join(tmpdir(), "quin-pet-"));
  const file = join(dir, "desktop-pet.json");
  writeFileSync(file, "{oops");
  assert.deepEqual(createDesktopPetStore(file).get(), { introCompleted: false });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetStore.test.ts`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现 store**

```ts
// packages/desktop/src/main/desktopPet/desktopPetStore.ts
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { DesktopPetBounds } from "@quin/shared";

export interface DesktopPetStoreData {
  introCompleted: boolean;
  bounds?: DesktopPetBounds;
}

export interface DesktopPetStore {
  get(): DesktopPetStoreData;
  patch(patch: Partial<DesktopPetStoreData>): void;
}

const DEFAULT_DATA: DesktopPetStoreData = { introCompleted: false };

function isBounds(value: unknown): value is DesktopPetBounds {
  if (typeof value !== "object" || value === null) return false;
  const bounds = value as Record<string, unknown>;
  return (
    typeof bounds.displayId === "number" &&
    typeof bounds.x === "number" &&
    typeof bounds.y === "number" &&
    typeof bounds.width === "number" &&
    typeof bounds.height === "number"
  );
}

function parse(raw: string): DesktopPetStoreData {
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    return {
      introCompleted: value.introCompleted === true,
      ...(isBounds(value.bounds) ? { bounds: value.bounds } : {}),
    };
  } catch {
    return { ...DEFAULT_DATA };
  }
}

export function createDesktopPetStore(filePath: string): DesktopPetStore {
  let data = existsSync(filePath) ? parse(readFileSync(filePath, "utf8")) : { ...DEFAULT_DATA };
  return {
    get: () => data,
    patch(patch) {
      data = { ...data, ...patch };
      mkdirSync(dirname(filePath), { recursive: true });
      const temp = `${filePath}.tmp`;
      writeFileSync(temp, JSON.stringify(data, null, 2), "utf8");
      // Windows 的 rename 在目标存在时行为不稳定，先删目标再换名。
      rmSync(filePath, { force: true });
      renameSync(temp, filePath);
    },
  };
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetStore.test.ts`
Expected: `# pass 3`

- [ ] **Step 5: 检查点**

请用户手动提交 `desktopPetStore.ts` 与测试。

---

### Task 5: 宠物窗口、preload 与最小渲染页

**Files:**
- Create: `packages/desktop/src/preload/desktopPet.ts`
- Create: `packages/desktop/src/main/desktopPet/desktopPetWindow.ts`
- Create: `packages/desktop/src/renderer/desktop-pet.html`
- Create: `packages/desktop/src/renderer/src/desktop-pet/main.tsx`
- Create: `packages/desktop/src/renderer/src/desktop-pet/petAnimations.ts`
- Create: `packages/desktop/src/renderer/src/desktop-pet/env.d.ts`
- Create: `packages/desktop/src/main/desktopPet/index.ts`（最小注册版本，Task 11 扩展为完整运行时）
- Modify: `packages/desktop/src/main/index.ts`（app ready 中注册）
- Modify: `packages/desktop/tsup.config.ts:240-250`
- Modify: `packages/desktop/vite.config.ts:254-259`

**Interfaces:**
- Consumes: `DesktopPetChannels`, `DesktopPetState`
- Produces:
  - `createDesktopPetWindow(options): BrowserWindow`
  - preload 的 `window.desktopPet`（完整方法集）
  - `PET_ANIMATIONS` 资源表

- [ ] **Step 1: 增加构建入口**

```ts
// packages/desktop/tsup.config.ts，preload 入口对象内追加：
      "preload/desktopPet": "src/preload/desktopPet.ts",
```

```ts
// packages/desktop/vite.config.ts，rollupOptions.input 内追加：
          "desktop-pet": resolve(__dirname, "src/renderer/desktop-pet.html"),
          "pet-menu": resolve(__dirname, "src/renderer/pet-menu.html"),
          "task-popup": resolve(__dirname, "src/renderer/task-popup.html"),
```

- [ ] **Step 2: 写 preload**

```ts
// packages/desktop/src/preload/desktopPet.ts
import { contextBridge, ipcRenderer } from "electron";
import {
  DesktopPetChannels,
  type DesktopPetActionResult,
  type DesktopPetState,
  type DesktopPetTaskPopupState,
} from "@quin/shared";

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const api = {
  onState: (callback: (state: DesktopPetState) => void) => subscribe(DesktopPetChannels.State, callback),
  onTaskPopupState: (callback: (state: DesktopPetTaskPopupState) => void) =>
    subscribe(DesktopPetChannels.TaskPopupState, callback),
  onTaskPopupActionResult: (callback: (result: DesktopPetActionResult) => void) =>
    subscribe(DesktopPetChannels.TaskPopupActionResult, callback),
  onTaskAction: (callback: (action: unknown) => void) =>
    subscribe(DesktopPetChannels.TaskAction, callback),

  completeIntro: (generation: number, skipped: boolean) =>
    ipcRenderer.send(DesktopPetChannels.CompleteIntro, { generation, skipped }),
  introStarted: (generation: number) =>
    ipcRenderer.send(DesktopPetChannels.IntroStarted, { generation }),
  walkStarted: (generation: number) =>
    ipcRenderer.send(DesktopPetChannels.WalkStarted, { generation }),
  walkEnded: (generation: number) =>
    ipcRenderer.send(DesktopPetChannels.WalkEnded, { generation }),
  hitTestFrame: (animation: string, frameIndex: number) =>
    ipcRenderer.send(DesktopPetChannels.FrameHitTest, { animation, frameIndex }),
  drag: (phase: "start" | "move" | "end", point?: { x: number; y: number }) =>
    ipcRenderer.send(DesktopPetChannels.Drag, { phase, point }),
  openMenu: () => ipcRenderer.send(DesktopPetChannels.OpenMenu),
  menuAction: (action: "open" | "hide" | "disable" | "dismiss") =>
    ipcRenderer.send(DesktopPetChannels.MenuAction, action),
  taskPopupResize: (width: number, height: number) =>
    ipcRenderer.send(DesktopPetChannels.TaskPopupResize, { width, height }),
  taskPopupDismiss: (threadId?: string) =>
    ipcRenderer.send(DesktopPetChannels.TaskPopupDismiss, threadId),
  taskPopupOpenMain: () => ipcRenderer.send(DesktopPetChannels.TaskPopupOpenMain),
  taskPopupAction: (action: unknown) =>
    ipcRenderer.send(DesktopPetChannels.TaskPopupAction, action),
  assetError: () => ipcRenderer.send(DesktopPetChannels.AssetError),
  syncTaskSnapshot: (tasks: unknown) =>
    ipcRenderer.send(DesktopPetChannels.SyncTaskSnapshot, tasks),
  taskActionResult: (result: DesktopPetActionResult) =>
    ipcRenderer.send(DesktopPetChannels.TaskActionResult, result),

  getBootState: (): Promise<{ introCompleted: boolean }> =>
    ipcRenderer.invoke(DesktopPetChannels.GetBootState),
  sleepPhase: (generation: number, phase: "start" | "loop" | "end"): Promise<boolean> =>
    ipcRenderer.invoke(DesktopPetChannels.SleepPhase, { generation, phase }),
  sleepEnded: (generation: number): Promise<boolean> =>
    ipcRenderer.invoke(DesktopPetChannels.SleepEnded, { generation }),
};

contextBridge.exposeInMainWorld("desktopPet", api);
export type DesktopPetBridge = typeof api;
```

- [ ] **Step 3: 写动画资源表**

```ts
// packages/desktop/src/renderer/src/desktop-pet/petAnimations.ts
export type PetAnimationKey =
  | "gift-intro" | "idle-intro" | "idle-standing" | "idle-walking"
  | "sleep-start" | "sleep-loop" | "sleep-end"
  | "task-start" | "task-loop" | "task-end" | "celebrate";

export interface PetAnimationMeta {
  key: PetAnimationKey;
  src: string;
  frames: number;
  loop: boolean;
  durationMs: number;
  hitmap: string | null;
}

const BASE = "./desktop-pet";

export const PET_ANIMATIONS: Record<PetAnimationKey, PetAnimationMeta> = {
  "gift-intro": { key: "gift-intro", src: `${BASE}/assets/gift-intro.webp`, frames: 262, loop: false, durationMs: 10_875, hitmap: `${BASE}/hitmaps/gift-intro.json` },
  "idle-intro": { key: "idle-intro", src: `${BASE}/assets/idle-intro.webp`, frames: 9, loop: false, durationMs: 375, hitmap: `${BASE}/hitmaps/idle-intro.json` },
  "idle-standing": { key: "idle-standing", src: `${BASE}/assets/idle-standing.webp`, frames: 48, loop: true, durationMs: 2_000, hitmap: `${BASE}/hitmaps/idle-standing.json` },
  "idle-walking": { key: "idle-walking", src: `${BASE}/assets/idle-walking.webp`, frames: 48, loop: true, durationMs: 2_000, hitmap: `${BASE}/hitmaps/idle-walking.json` },
  "sleep-start": { key: "sleep-start", src: `${BASE}/assets/sleep-start.webp`, frames: 138, loop: false, durationMs: 5_750, hitmap: `${BASE}/hitmaps/sleep-start.json` },
  "sleep-loop": { key: "sleep-loop", src: `${BASE}/assets/sleep-loop.webp`, frames: 40, loop: true, durationMs: 1_667, hitmap: `${BASE}/hitmaps/sleep-loop.json` },
  "sleep-end": { key: "sleep-end", src: `${BASE}/assets/sleep-end.webp`, frames: 86, loop: false, durationMs: 3_583, hitmap: `${BASE}/hitmaps/sleep-end.json` },
  "task-start": { key: "task-start", src: `${BASE}/assets/task-start.webp`, frames: 120, loop: false, durationMs: 5_000, hitmap: `${BASE}/hitmaps/task-start.json` },
  "task-loop": { key: "task-loop", src: `${BASE}/assets/task-loop.webp`, frames: 78, loop: true, durationMs: 3_250, hitmap: `${BASE}/hitmaps/task-loop.json` },
  "task-end": { key: "task-end", src: `${BASE}/assets/task-end.webp`, frames: 43, loop: false, durationMs: 1_792, hitmap: `${BASE}/hitmaps/task-end.json` },
  celebrate: { key: "celebrate", src: `${BASE}/assets/celebrate.webp`, frames: 96, loop: false, durationMs: 4_000, hitmap: `${BASE}/hitmaps/celebrate.json` },
};

export function imageReady(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      void image.decode().then(() => resolve(image), reject);
    };
    image.onerror = () => reject(new Error(`pet asset failed: ${src}`));
    image.src = src;
  });
}
```

- [ ] **Step 4: 写 HTML 与最小渲染页**

```html
<!-- packages/desktop/src/renderer/desktop-pet.html -->
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'"
    />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Quin Pet</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/desktop-pet/main.tsx"></script>
  </body>
</html>
```

```tsx
// packages/desktop/src/renderer/src/desktop-pet/main.tsx
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { PET_ANIMATIONS, imageReady } from "./petAnimations.js";

function PetStage() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void imageReady(PET_ANIMATIONS["idle-standing"].src).then(
      () => setReady(true),
      () => window.desktopPet.assetError(),
    );
  }, []);
  if (!ready) return null;
  return (
    <img
      src={PET_ANIMATIONS["idle-standing"].src}
      alt=""
      style={{ width: "100%", height: "100%", objectFit: "contain", pointerEvents: "none" }}
    />
  );
}

createRoot(document.getElementById("root")!).render(<PetStage />);
```

需要全局类型声明：

```ts
// packages/desktop/src/renderer/src/desktop-pet/env.d.ts
import type { DesktopPetBridge } from "../../../../preload/desktopPet.js";
declare global {
  interface Window {
    desktopPet: DesktopPetBridge;
  }
}
export {};
```

- [ ] **Step 5: 写窗口创建**

```ts
// packages/desktop/src/main/desktopPet/desktopPetWindow.ts
import { BrowserWindow, screen } from "electron";
import { join } from "node:path";
import {
  resolveDefaultWindowPosition,
  resolveDisplayScale,
  resolveWindowSize,
  type Envelope,
} from "./desktopPetGeometry.js";

export interface DesktopPetWindowOptions {
  preloadPath: string;
  iconPath: string;
  envelope: Envelope;
  initialBounds?: { x: number; y: number; width: number; height: number };
  logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
  onClosed: () => void;
}

function loadPetPage(win: BrowserWindow): Promise<void> {
  const devUrl = process.env["ELECTRON_RENDERER_URL"];
  if (devUrl) return win.loadURL(`${devUrl}/desktop-pet.html`);
  return win.loadFile(join(import.meta.dirname, `../../renderer/desktop-pet.html`));
}

export function createDesktopPetWindow(options: DesktopPetWindowOptions): BrowserWindow {
  const display = screen.getPrimaryDisplay();
  const size = resolveWindowSize(display.workArea.height);
  const scale = resolveDisplayScale(display.workArea.height);
  const fallback = resolveDefaultWindowPosition(display.workArea, scale, options.envelope);
  const bounds = options.initialBounds ?? { ...fallback, ...size };

  const win = new BrowserWindow({
    ...bounds,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    closable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    show: false,
    focusable: true,
    icon: options.iconPath,
    webPreferences: {
      preload: options.preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      devTools: false,
    },
  });

  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.on("resize", () => win.webContents.invalidate());
  win.webContents.on("did-finish-load", () => {
    win.showInactive();
  });
  win.webContents.on("render-process-gone", (_event, details) => {
    options.logger.warn("[desktop-pet] renderer gone", details);
    options.onClosed();
  });
  win.webContents.on("did-fail-load", (_event, code, description) => {
    options.logger.warn("[desktop-pet] load failed", { code, description });
    options.onClosed();
  });
  win.on("close", (event) => event.preventDefault());
  win.on("closed", () => options.onClosed());

  if (process.platform === "darwin") {
    win.setAlwaysOnTop(true, "floating");
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  } else {
    win.setAlwaysOnTop(true);
  }

  void loadPetPage(win);
  return win;
}
```

- [ ] **Step 6: 增加最小主进程注册，让窗口可见**

```ts
// packages/desktop/src/main/desktopPet/index.ts
import { app, screen, type BrowserWindow } from "electron";
import { join } from "node:path";
import { PET_VISIBLE_ENVELOPE } from "./desktopPetGeometry.js";
import { createDesktopPetStore } from "./desktopPetStore.js";
import { createDesktopPetWindow } from "./desktopPetWindow.js";

export interface DesktopPetRuntime {
  setEnabled(enabled: boolean): void;
  dispose(): void;
}

let runtime: DesktopPetRuntime | null = null;
export function getDesktopPetRuntime(): DesktopPetRuntime | null {
  return runtime;
}

export function registerDesktopPet(deps: {
  preloadPath: string;
  iconPath: string;
  initialEnabled: boolean;
  logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
}): DesktopPetRuntime {
  if (runtime) return runtime;
  const store = createDesktopPetStore(join(app.getPath("home"), ".quin", "v2", "desktop-pet.json"));
  let petWindow: BrowserWindow | null = null;
  let enabled = deps.initialEnabled;

  const destroy = () => {
    if (petWindow && !petWindow.isDestroyed()) petWindow.destroy();
    petWindow = null;
  };

  const create = () => {
    if (!enabled || petWindow) return;
    const bounds = store.get().bounds;
    petWindow = createDesktopPetWindow({
      preloadPath: deps.preloadPath,
      iconPath: deps.iconPath,
      envelope: PET_VISIBLE_ENVELOPE,
      ...(bounds ? { initialBounds: bounds } : {}),
      logger: deps.logger,
      onClosed: () => {
        petWindow = null;
      },
    });
    petWindow.on("moved", () => {
      if (!petWindow || petWindow.isDestroyed()) return;
      const current = petWindow.getBounds();
      const display = screen.getDisplayMatching(current);
      store.patch({ bounds: { displayId: display.id, ...current } });
    });
  };

  const instance: DesktopPetRuntime = {
    setEnabled(next) {
      enabled = next;
      if (next) create();
      else destroy();
    },
    dispose() {
      destroy();
      runtime = null;
    },
  };
  runtime = instance;
  create();
  return instance;
}
```

```ts
// packages/desktop/src/main/index.ts
// 顶部 import：
import { registerDesktopPet } from "./desktopPet/index.js";

// app.whenReady() 内、primaryWindowCoordinator.ensurePrimaryWindow("app-ready") 之前：
  registerDesktopPet({
    preloadPath: join(import.meta.dirname, "../preload/desktopPet.cjs"),
    iconPath,
    initialEnabled: (await mainSettingService.get()).desktopPetEnabled ?? true,
    logger,
  });
```

- [ ] **Step 7: 手动验证窗口**

Run: `pnpm --filter @quin/desktop dev`
Expected: 右下角出现透明宠物窗口，站立动画可见，桌面透明区域不遮挡。

- [ ] **Step 8: 检查点**

请用户手动提交。

---

### Task 6: 渲染状态机、动画切换与 reduced-motion

**Files:**
- Create: `packages/desktop/src/renderer/src/desktop-pet/usePetStateMachine.ts`
- Create: `packages/desktop/src/renderer/src/desktop-pet/PetStage.tsx`
- Modify: `packages/desktop/src/renderer/src/desktop-pet/main.tsx`
- Create: `packages/desktop/test/desktopPetStateMachine.test.ts`

**Interfaces:**
- Consumes: `PET_ANIMATIONS`, `imageReady`, `window.desktopPet`
- Produces:
  - `createPetStateMachine(handlers): PetStateMachine`
  - `PetStateMachine.start() / notifyTaskState() / interact() / dispose()`
  - `PetStage` React 组件

- [ ] **Step 1: 写状态机纯逻辑测试**

为了可测，状态机拆成纯 reducer：

```ts
// packages/desktop/test/desktopPetStateMachine.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  initialPetMachineState,
  petMachineReducer,
} from "../src/renderer/src/desktop-pet/usePetStateMachine.js";

test("intro 优先于 task", () => {
  const state = petMachineReducer(initialPetMachineState, {
    type: "task-changed",
    runningCount: 1,
    completionToken: 0,
  });
  const next = petMachineReducer(state, { type: "intro-complete" });
  assert.equal(next.baseMode, "idle");
  assert.equal(next.taskPhase, "start");
});

test("任务结束先标记收尾请求，由循环计时补满后再进入 end", () => {
  let state = { ...initialPetMachineState, baseMode: "idle" as const, taskPhase: "loop" as const, taskRunningCount: 1 };
  state = petMachineReducer(state, { type: "task-changed", runningCount: 0, completionToken: 1 });
  assert.equal(state.taskPhase, "loop");
  assert.equal(state.taskEndRequested, true);
  assert.equal(state.celebratePending, true);
});

test("睡眠唤醒请求在 loop 中挂起", () => {
  let state = { ...initialPetMachineState, sleepPhase: "loop" as const };
  state = petMachineReducer(state, { type: "wake-requested" });
  assert.equal(state.wakePending, true);
  assert.equal(state.sleepPhase, "loop");
  state = petMachineReducer(state, { type: "loop-completed" });
  assert.equal(state.sleepPhase, "end");
});

test("reduced-motion 时 intro 立即完成", () => {
  let state = { ...initialPetMachineState, reducedMotion: true };
  state = petMachineReducer(state, { type: "boot" });
  assert.equal(state.baseMode, "idle");
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetStateMachine.test.ts`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现状态机**

```ts
// packages/desktop/src/renderer/src/desktop-pet/usePetStateMachine.ts
export type BaseMode = "loading" | "intro" | "idle";
export type IdlePhase = "standing" | "loading-walk" | "walking" | "transition" | "paused";
export type TaskPhase = "idle" | "start" | "loop" | "end";
export type SleepPhase = "awake" | "start" | "loop" | "end";

export interface PetMachineState {
  baseMode: BaseMode;
  idlePhase: IdlePhase;
  taskPhase: TaskPhase;
  sleepPhase: SleepPhase;
  taskRunningCount: number;
  taskCompletionToken: number;
  loopCompleted: boolean;
  wakePending: boolean;
  taskEndRequested: boolean;
  celebratePending: boolean;
  reducedMotion: boolean;
  introCompleted: boolean;
}

export const initialPetMachineState: PetMachineState = {
  baseMode: "loading",
  idlePhase: "standing",
  taskPhase: "idle",
  sleepPhase: "awake",
  taskRunningCount: 0,
  taskCompletionToken: 0,
  loopCompleted: false,
  wakePending: false,
  taskEndRequested: false,
  celebratePending: false,
  reducedMotion: false,
  introCompleted: false,
};

export type PetMachineEvent =
  | { type: "boot" }
  | { type: "intro-complete" }
  | { type: "task-changed"; runningCount: number; completionToken: number }
  | { type: "task-start-done" }
  | { type: "loop-completed" }
  | { type: "task-end-done" }
  | { type: "walk-started" }
  | { type: "walk-ended" }
  | { type: "sleep-requested" }
  | { type: "wake-requested" }
  | { type: "sleep-start-done" }
  | { type: "sleep-end-done" }
  | { type: "reduced-motion"; value: boolean };

export function petMachineReducer(
  state: PetMachineState,
  event: PetMachineEvent,
): PetMachineState {
  switch (event.type) {
    case "boot":
      if (state.introCompleted || state.reducedMotion) {
        return { ...state, baseMode: "idle" };
      }
      return { ...state, baseMode: "intro" };
    case "intro-complete":
      return { ...state, introCompleted: true, baseMode: "idle" };
    case "task-changed": {
      const justCompleted = state.taskRunningCount > 0 && event.runningCount === 0;
      if (event.runningCount > 0) {
        if (state.taskPhase === "idle" || state.taskPhase === "end") {
          return {
            ...state,
            taskRunningCount: event.runningCount,
            taskCompletionToken: event.completionToken,
            taskPhase: "start",
            loopCompleted: false,
          };
        }
        return { ...state, taskRunningCount: event.runningCount, taskCompletionToken: event.completionToken };
      }
      if (state.taskPhase === "loop") {
        return {
          ...state,
          taskRunningCount: 0,
          taskCompletionToken: event.completionToken,
          taskEndRequested: true,
          celebratePending: state.celebratePending || justCompleted,
        };
      }
      return {
        ...state,
        taskRunningCount: 0,
        taskCompletionToken: event.completionToken,
        celebratePending: state.celebratePending || justCompleted,
      };
    }
    case "task-start-done":
      return { ...state, taskPhase: "loop", loopCompleted: false };
    case "loop-completed":
      if (state.sleepPhase === "loop" && state.wakePending) {
        return { ...state, sleepPhase: "end", wakePending: false };
      }
      return state;
    case "task-end-done":
      return { ...state, taskPhase: state.taskRunningCount > 0 ? "start" : "idle" };
    case "walk-started":
      return state.baseMode === "idle" && state.taskPhase === "idle" && state.sleepPhase === "awake"
        ? { ...state, idlePhase: "walking" }
        : state;
    case "walk-ended":
      return { ...state, idlePhase: "standing" };
    case "sleep-requested":
      return state.taskPhase === "idle" && state.idlePhase !== "walking"
        ? { ...state, sleepPhase: "start" }
        : state;
    case "wake-requested":
      if (state.sleepPhase === "loop") return { ...state, wakePending: true };
      if (state.sleepPhase === "start") return { ...state, sleepPhase: "end" };
      return state;
    case "sleep-start-done":
      return state.wakePending
        ? { ...state, sleepPhase: "end" }
        : { ...state, sleepPhase: "loop" };
    case "sleep-end-done":
      return { ...state, sleepPhase: "awake", wakePending: false, idlePhase: "standing" };
    case "reduced-motion":
      return { ...state, reducedMotion: event.value };
    default:
      return state;
  }
}

export interface PetStateMachineHandlers {
  onPlay: (animation: import("./petAnimations.js").PetAnimationKey) => Promise<void>;
  onIntroComplete: (generation: number, skipped: boolean) => void;
  onSleepPhase: (generation: number, phase: "start" | "loop" | "end") => Promise<boolean>;
  onSleepEnded: (generation: number) => Promise<boolean>;
}

export interface PetStateMachine {
  getState(): PetMachineState;
  subscribe(listener: () => void): () => void;
  boot(): void;
  setReducedMotion(value: boolean): void;
  notifyTaskState(runningCount: number, completionToken: number): void;
  requestWalk(): void;
  requestSleep(): void;
  interact(): void;
  dispose(): void;
}

export function createPetStateMachine(
  handlers: PetStateMachineHandlers,
  options: { introCompleted: boolean; reducedMotion: boolean },
): PetStateMachine {
  let state: PetMachineState = {
    ...initialPetMachineState,
    introCompleted: options.introCompleted,
    reducedMotion: options.reducedMotion,
  };
  let generation = 0;
  let taskFlowActive = false;
  let abortController = new AbortController();
  const listeners = new Set<() => void>();
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const emit = () => {
    for (const listener of listeners) listener();
  };
  const clearTimers = () => {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  };
  const setState = (next: PetMachineState) => {
    state = next;
    emit();
  };
  const bump = () => {
    generation += 1;
    abortController.abort();
    abortController = new AbortController();
    clearTimers();
    return generation;
  };
  const wait = (ms: number, gen: number): Promise<boolean> =>
    new Promise((resolve) => {
      if (generation !== gen) {
        resolve(false);
        return;
      }
      const timer = setTimeout(() => {
        timers.delete(timer);
        resolve(generation === gen);
      }, ms);
      timers.add(timer);
      abortController.signal.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          timers.delete(timer);
          resolve(false);
        },
        { once: true },
      );
    });
  const playAndWait = async (
    key: import("./petAnimations.js").PetAnimationKey,
    ms: number,
    gen: number,
  ): Promise<boolean> => {
    await handlers.onPlay(key);
    return wait(ms, gen);
  };

  const runIntro = async () => {
    const gen = bump();
    window.desktopPet.introStarted(gen);
    void handlers.onPlay("gift-intro").catch(() => window.desktopPet.assetError());
    if (!(await wait(10_875, gen))) return;
    setState(petMachineReducer(state, { type: "intro-complete" }));
    handlers.onIntroComplete(gen, false);
    await handlers.onPlay("idle-intro");
    if (generation !== gen) return;
    await handlers.onPlay("idle-standing");
  };

  const runTaskSequence = async (): Promise<void> => {
    while (true) {
      const gen = bump();
      setState({ ...state, taskPhase: "start" });
      if (!(await playAndWait("task-start", 5_000, gen))) return;
      setState({ ...state, taskPhase: "loop", loopCompleted: false });
      await handlers.onPlay("task-loop");
      if (generation !== gen) return;
      while (generation === gen && state.taskRunningCount > 0) {
        if (!(await wait(3_250, gen))) return;
      }
      if (generation !== gen) return;
      // 任务已结束：再等满一个 loop 周期，保证不会在循环中途切走。
      if (!(await wait(3_250, gen))) return;
      setState({ ...state, taskPhase: "end", taskEndRequested: false });
      if (!(await playAndWait("task-end", 1_792, gen))) return;
      if (state.taskRunningCount > 0) continue;
      if (state.celebratePending) {
        setState({ ...state, celebratePending: false });
        if (!(await playAndWait("celebrate", 4_000, gen))) return;
      }
      setState({ ...state, taskPhase: "idle" });
      await handlers.onPlay("idle-standing");
      return;
    }
  };

  const runSleepSequence = async () => {
    const gen = bump();
    setState({ ...state, sleepPhase: "start" });
    if (!(await handlers.onSleepPhase(gen, "start"))) return;
    if (!(await playAndWait("sleep-start", 5_750, gen))) return;
    if (state.wakePending) {
      setState({ ...state, sleepPhase: "end" });
    } else {
      setState({ ...state, sleepPhase: "loop" });
      await handlers.onPlay("sleep-loop");
      if (generation !== gen) return;
      while (generation === gen && !state.wakePending) {
        if (!(await wait(1_667, gen))) return;
      }
      if (generation !== gen) return;
      setState({ ...state, sleepPhase: "end", wakePending: false });
    }
    if (!(await handlers.onSleepPhase(gen, "end"))) return;
    if (!(await playAndWait("sleep-end", 3_583, gen))) return;
    await handlers.onSleepEnded(gen);
    setState({ ...state, sleepPhase: "awake" });
    await handlers.onPlay("idle-standing");
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    boot() {
      setState(petMachineReducer(state, { type: "boot" }));
      if (state.baseMode === "intro") void runIntro();
      else void handlers.onPlay("idle-standing");
    },
    setReducedMotion(value) {
      setState(petMachineReducer(state, { type: "reduced-motion", value }));
      if (value) {
        if (state.baseMode === "intro") {
          setState(petMachineReducer(state, { type: "intro-complete" }));
          handlers.onIntroComplete(generation, true);
        }
        clearTimers();
      }
    },
    notifyTaskState(runningCount, completionToken) {
      setState(petMachineReducer(state, { type: "task-changed", runningCount, completionToken }));
      if (!taskFlowActive && state.taskRunningCount > 0) {
        taskFlowActive = true;
        void runTaskSequence().finally(() => {
          taskFlowActive = false;
          if (state.taskRunningCount > 0) {
            taskFlowActive = true;
            void runTaskSequence().finally(() => {
              taskFlowActive = false;
            });
          }
        });
      }
    },
    requestWalk() {
      if (state.baseMode !== "idle" || state.taskPhase !== "idle" || state.sleepPhase !== "awake") return;
      if (state.idlePhase === "walking") return;
      const gen = bump();
      setState({ ...state, idlePhase: "walking" });
      window.desktopPet.walkStarted(gen);
      void handlers.onPlay("idle-walking");
      void wait(10_000, gen).then((ok) => {
        if (!ok) return;
        setState({ ...state, idlePhase: "standing" });
        window.desktopPet.walkEnded(gen);
        void handlers.onPlay("idle-standing");
      });
    },
    requestSleep() {
      if (state.baseMode !== "idle" || state.taskPhase !== "idle" || state.sleepPhase !== "awake") return;
      if (state.idlePhase === "walking") return;
      void runSleepSequence();
    },
    interact() {
      if (state.sleepPhase === "start" || state.sleepPhase === "loop") {
        setState({ ...state, wakePending: true });
        return;
      }
      if (state.idlePhase === "walking") {
        bump();
        setState({ ...state, idlePhase: "standing" });
        void handlers.onPlay("idle-standing");
      }
    },
    dispose() {
      generation += 1;
      clearTimers();
      listeners.clear();
    },
  };
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetStateMachine.test.ts`
Expected: `# pass 4`

- [ ] **Step 5: 写 PetStage 与 10/60 分钟计时**

```tsx
// packages/desktop/src/renderer/src/desktop-pet/PetStage.tsx
import { useEffect, useRef, useState } from "react";
import {
  PET_ANIMATIONS,
  imageReady,
  type PetAnimationKey,
} from "./petAnimations.js";
import { createPetStateMachine } from "./usePetStateMachine.js";

const WALK_IDLE_MS = 10 * 60_000;
const SLEEP_IDLE_MS = 60 * 60_000;

export function PetStage() {
  const [animation, setAnimation] = useState<PetAnimationKey>("idle-standing");
  const [playToken, setPlayToken] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const machineRef = useRef<ReturnType<typeof createPetStateMachine> | null>(null);
  const walkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      setReducedMotion(media.matches);
      machineRef.current?.setReducedMotion(media.matches);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    let active = true;
    let machine: ReturnType<typeof createPetStateMachine> | null = null;
    let offState: (() => void) | null = null;
    const play = async (key: PetAnimationKey) => {
      await imageReady(PET_ANIMATIONS[key].src);
      if (!active) return;
      setAnimation(key);
      setPlayToken((token) => token + 1);
      window.desktopPet.hitTestFrame(key, 0);
    };
    const start = async () => {
      const boot = await window.desktopPet.getBootState();
      if (!active) return;
      machine = createPetStateMachine(
        {
          onPlay: play,
          onIntroComplete: (generation, skipped) =>
            window.desktopPet.completeIntro(generation, skipped),
          onSleepPhase: (generation, phase) => window.desktopPet.sleepPhase(generation, phase),
          onSleepEnded: (generation) => window.desktopPet.sleepEnded(generation),
        },
        {
          introCompleted: boot.introCompleted,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        },
      );
      machineRef.current = machine;
      offState = window.desktopPet.onState((state) => {
        machine?.notifyTaskState(state.taskRunningCount, state.taskCompletionToken);
      });
      machine.boot();
    };
    void start();
    return () => {
      active = false;
      offState?.();
      machine?.dispose();
      machineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const resetIdle = () => {
      if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
      walkTimerRef.current = setTimeout(
        () => machineRef.current?.requestWalk(),
        WALK_IDLE_MS,
      );
      sleepTimerRef.current = setTimeout(
        () => machineRef.current?.requestSleep(),
        SLEEP_IDLE_MS,
      );
    };
    resetIdle();
    window.addEventListener("pointerdown", resetIdle);
    return () => {
      window.removeEventListener("pointerdown", resetIdle);
      if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    };
  }, []);

  const meta = PET_ANIMATIONS[animation];

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {reducedMotion ? (
        <StaticFrame src={meta.src} />
      ) : (
        <img
          key={`${animation}-${playToken}`}
          src={meta.src}
          alt=""
          onError={() => window.desktopPet.assetError()}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            transform: animation === "celebrate" ? "translateY(4.7%)" : undefined,
            pointerEvents: "none",
          }}
        />
      )}
      <style>{`html,body,#root{width:100%;height:100%;margin:0;overflow:hidden;background:transparent}`}</style>
    </div>
  );
}

function StaticFrame({ src }: { src: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const image = new Image();
    image.onload = () => {
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0);
    };
    image.src = src;
  }, [src]);
  return (
    <canvas
      ref={ref}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "contain",
        pointerEvents: "none",
      }}
    />
  );
}
```

修改 `main.tsx` 使用 `PetStage`：

```tsx
import { createRoot } from "react-dom/client";
import { PetStage } from "./PetStage.js";

createRoot(document.getElementById("root")!).render(<PetStage />);
```

- [ ] **Step 6: 手动验证**

Run: `pnpm --filter @quin/desktop dev`
Expected: 首次启动播放 gift-intro（≥10.875s）→ idle-intro → 站立循环；`prefers-reduced-motion` 开启时直接站立。

- [ ] **Step 7: 检查点**

请用户手动提交。

---

### Task 7: 热区轮询、拖拽、单击与右键菜单

**Files:**
- Create: `packages/desktop/src/main/desktopPet/desktopPetHitTest.ts`（追加运行时轮询）
- Create: `packages/desktop/src/main/desktopPet/desktopPetMenuWindow.ts`
- Create: `packages/desktop/src/renderer/pet-menu.html`
- Create: `packages/desktop/src/renderer/src/pet-menu/main.tsx`
- Create: `packages/desktop/src/renderer/src/pet-menu/PetMenu.tsx`
- Create: `packages/desktop/src/renderer/src/desktop-pet/usePetDrag.ts`
- Modify: `packages/desktop/src/renderer/src/desktop-pet/PetStage.tsx`

**Interfaces:**
- Consumes: `resolveFrameIndex`, `cursorToSourcePoint`, `resolveHitRect`, `isPointInRect`
- Produces:
  - `createHitTestController(options): { updateFrame(animation, index): void; setDragging(v): void; dispose(): void }`
  - `createDesktopPetMenuWindow(options): BrowserWindow`
  - `usePetDrag(options): React.PointerEventHandler`

- [ ] **Step 1: 实现热区轮询**

```ts
// packages/desktop/src/main/desktopPet/desktopPetHitTest.ts（追加；与上面的纯函数在同一文件，不再重复导入自身）
import { screen, type BrowserWindow } from "electron";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const HIT_TEST_INTERVAL_MS = 50;
const FRAME_STALE_MS = 500;

export interface HitTestControllerOptions {
  getWindow: () => BrowserWindow | null;
  getLayout: () => import("./desktopPetGeometry.js").PetLayout;
  assetsDir: string;
  logger: { warn: (...args: unknown[]) => void };
}

export interface HitTestController {
  updateFrame(animation: string, frameIndex: number): void;
  setDragging(value: boolean): void;
  dispose(): void;
}

export function createHitTestController(options: HitTestControllerOptions): HitTestController {
  const hitmaps = new Map<string, HitRect[]>();
  let currentAnimation = "idle-standing";
  let currentFrame = 0;
  let frameUpdatedAt = 0;
  let dragging = false;
  let mouseIgnored: boolean | null = null;

  const loadHitmap = (animation: string): HitRect[] => {
    const cached = hitmaps.get(animation);
    if (cached) return cached;
    try {
      const raw = JSON.parse(
        readFileSync(join(options.assetsDir, "hitmaps", `${animation}.json`), "utf8"),
      ) as { frames: HitRect[] };
      hitmaps.set(animation, raw.frames);
      return raw.frames;
    } catch (error) {
      options.logger.warn("[desktop-pet] hitmap load failed", { animation, error });
      hitmaps.set(animation, []);
      return [];
    }
  };

  const setIgnored = (win: BrowserWindow, ignored: boolean) => {
    if (mouseIgnored === ignored) return;
    mouseIgnored = ignored;
    if (ignored) win.setIgnoreMouseEvents(true, { forward: true });
    else win.setIgnoreMouseEvents(false);
  };

  const timer = setInterval(() => {
    const win = options.getWindow();
    if (!win || win.isDestroyed()) return;
    if (dragging) {
      setIgnored(win, false);
      return;
    }
    const bounds = win.getBounds();
    const cursor = screen.getCursorScreenPoint();
    if (
      cursor.x < bounds.x ||
      cursor.y < bounds.y ||
      cursor.x >= bounds.x + bounds.width ||
      cursor.y >= bounds.y + bounds.height
    ) {
      setIgnored(win, true);
      return;
    }
    const layout = options.getLayout();
    const point = cursorToSourcePoint(cursor, bounds, layout);
    const stale = Date.now() - frameUpdatedAt > FRAME_STALE_MS;
    const frames = stale ? [] : loadHitmap(currentAnimation);
    const rect = resolveHitRect(frames, currentFrame, PET_FALLBACK_HIT_RECT);
    setIgnored(win, !isPointInRect(point, rect));
  }, HIT_TEST_INTERVAL_MS);

  return {
    updateFrame(animation, frameIndex) {
      currentAnimation = animation;
      currentFrame = frameIndex;
      frameUpdatedAt = Date.now();
    },
    setDragging(value) {
      dragging = value;
    },
    dispose() {
      clearInterval(timer);
    },
  };
}
```

- [ ] **Step 2: 实现拖拽 hook**

```ts
// packages/desktop/src/renderer/src/desktop-pet/usePetDrag.ts
import { useRef, useState } from "react";

const DRAG_THRESHOLD_PX = 6;

export interface PetDragOptions {
  onInteract: () => void;
  onOpenMenu: () => void;
}

export function usePetDrag(options: PetDragOptions) {
  const [dragging, setDragging] = useState(false);
  const state = useRef({
    pointerId: -1,
    startX: 0,
    startY: 0,
    dragging: false,
    raf: 0,
    latest: { x: 0, y: 0 },
  });

  const flush = () => {
    const current = state.current;
    current.raf = 0;
    if (current.dragging) {
      window.desktopPet.drag("move", current.latest);
    }
  };

  return {
    dragging,
    onPointerDown(event: React.PointerEvent) {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const current = state.current;
      current.pointerId = event.pointerId;
      current.startX = event.screenX;
      current.startY = event.screenY;
      current.latest = { x: event.screenX, y: event.screenY };
      current.dragging = false;
      options.onInteract();
    },
    onPointerMove(event: React.PointerEvent) {
      const current = state.current;
      if (current.pointerId !== event.pointerId) return;
      const dx = event.screenX - current.startX;
      const dy = event.screenY - current.startY;
      if (!current.dragging && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        current.dragging = true;
        setDragging(true);
        window.desktopPet.drag("start", { x: event.screenX, y: event.screenY });
      }
      if (!current.dragging) return;
      current.latest = { x: event.screenX, y: event.screenY };
      if (!current.raf) current.raf = requestAnimationFrame(flush);
    },
    onPointerUp(event: React.PointerEvent) {
      const current = state.current;
      if (current.pointerId !== event.pointerId) return;
      if (current.raf) cancelAnimationFrame(current.raf);
      current.raf = 0;
      if (current.dragging) {
        window.desktopPet.drag("end", { x: event.screenX, y: event.screenY });
      }
      current.pointerId = -1;
      current.dragging = false;
      setDragging(false);
    },
    onContextMenu(event: React.MouseEvent) {
      event.preventDefault();
      options.onOpenMenu();
    },
  };
}
```

在 `PetStage.tsx` 根 div 上挂载（`window` 上的 pointerdown 监听已负责重置 10/60 分钟计时）：

```tsx
import { usePetDrag } from "./usePetDrag.js";

// 组件体内：
const drag = usePetDrag({
  onInteract: () => machineRef.current?.interact(),
  onOpenMenu: () => window.desktopPet.openMenu(),
});

// 根 div 增加四个事件与拖拽缩放反馈：
return (
  <div
    style={{
      position: "relative",
      width: "100%",
      height: "100%",
      transform: drag.dragging ? "scale(0.7)" : undefined,
      transformOrigin: "center 55%",
      transition: "transform 120ms ease-out",
    }}
    onPointerDown={drag.onPointerDown}
    onPointerMove={drag.onPointerMove}
    onPointerUp={drag.onPointerUp}
    onContextMenu={drag.onContextMenu}
  >
    {/* 既有内容 */}
  </div>
);
```

- [ ] **Step 3: 写菜单窗口与页面**

```ts
// packages/desktop/src/main/desktopPet/desktopPetMenuWindow.ts
import { BrowserWindow } from "electron";
import { join } from "node:path";
import { PET_MENU_HEIGHT, PET_MENU_WIDTH } from "@quin/shared";

export interface DesktopPetMenuWindowOptions {
  preloadPath: string;
  parent: BrowserWindow;
  position: { x: number; y: number };
  onClosed: () => void;
}

export function createDesktopPetMenuWindow(
  options: DesktopPetMenuWindowOptions,
): BrowserWindow {
  const win = new BrowserWindow({
    width: PET_MENU_WIDTH,
    height: PET_MENU_HEIGHT,
    x: options.position.x,
    y: options.position.y,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    show: false,
    webPreferences: {
      preload: options.preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
    },
  });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  // 点击菜单项会先触发 blur；延迟关闭，给 click 留出处理时间。
  win.on("blur", () => {
    setTimeout(() => {
      if (!win.isDestroyed()) win.close();
    }, 150);
  });
  win.on("closed", options.onClosed);
  const devUrl = process.env["ELECTRON_RENDERER_URL"];
  const load = devUrl
    ? win.loadURL(`${devUrl}/pet-menu.html`)
    : win.loadFile(join(import.meta.dirname, `../../renderer/pet-menu.html`));
  void load.then(() => win.show());
  return win;
}
```

```html
<!-- packages/desktop/src/renderer/pet-menu.html -->
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'" />
    <title>Quin Pet Menu</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/pet-menu/main.tsx"></script>
  </body>
</html>
```

```tsx
// packages/desktop/src/renderer/src/pet-menu/PetMenu.tsx
const items = [
  { id: "open", label: "打开 Quin Work 窗口" },
  { id: "hide", label: "隐藏宠物直到下次重启 Quin Work" },
  { id: "disable", label: "停用宠物" },
] as const;

export function PetMenu() {
  return (
    <div
      style={{
        width: 300,
        margin: 12,
        borderRadius: 16,
        background: "#fff",
        boxShadow: "0 2px 12px rgba(0,0,0,.16)",
        padding: 6,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      {items.map((item, index) => (
        <div key={item.id}>
          {index === 1 ? <div style={{ height: 1, background: "#f0f0f0", margin: "4px 8px" }} /> : null}
          <button
            type="button"
            onClick={() => {
              window.desktopPet.menuAction(item.id);
              window.desktopPet.menuAction("dismiss");
            }}
            style={{ display: "block", width: "100%", height: 36, border: 0, borderRadius: 8, background: "transparent", textAlign: "left", padding: "0 10px", fontSize: 14, color: "#202124", cursor: "pointer" }}
            onMouseEnter={(event) => { event.currentTarget.style.background = "#f5f5f5"; }}
            onMouseLeave={(event) => { event.currentTarget.style.background = "transparent"; }}
          >
            {item.label}
          </button>
        </div>
      ))}
      <style>{`html,body,#root{margin:0;background:transparent;overflow:hidden} button:hover{background:#f5f5f5}`}</style>
    </div>
  );
}
```

```tsx
// packages/desktop/src/renderer/src/pet-menu/main.tsx
import { createRoot } from "react-dom/client";
import { PetMenu } from "./PetMenu.js";

createRoot(document.getElementById("root")!).render(<PetMenu />);
```

- [ ] **Step 4: 手动验证**

Run: `pnpm --filter @quin/desktop dev`
Expected:
- 宠物外的透明区域点击可穿透到桌面
- 宠物身体可拖动，拖动时缩小为 0.7
- 右键弹出菜单，点空白处/Esc 关闭
- 菜单四项行为正确

- [ ] **Step 5: 检查点**

请用户手动提交。

---

### Task 8: 任务桥（主窗口 → 主进程）

**Files:**
- Create: `packages/desktop/src/main/desktopPet/desktopPetTaskBridge.ts`
- Create: `packages/desktop/test/desktopPetTaskBridge.test.ts`
- Create: `packages/ui/src/desktopPet/useDesktopPetTaskBridge.ts`
- Create: `packages/ui/test/desktopPetTaskBridge.test.ts`
- Modify: `packages/ui/src/App.tsx`（在 `useWorkspaceTerminalTaskNotifications` 之后挂载）
- Modify: `packages/desktop/src/preload/index.ts`
- Modify: `packages/desktop/src/renderer/src/desktopPlatform.ts`
- Modify: `packages/shared/src/platform.ts`
- Modify: `packages/desktop/src/main/desktopMainIpcPlatform.ts`

**Interfaces:**
- Consumes: `PetTask`, `sanitizePetTask`, sessions index、`acquireWorkspaceConnection`
- Produces:
  - `DesktopPetTaskAggregator`（主进程合并、排序、dismiss）
  - `projectPetTasks(indexState, snapshotBySession): PetTask[]`
  - preload：`quinBridge.desktopPet`（`getState` / `sendTaskSnapshot` / `sendTaskActionResult` / `onTaskAction`），经 `desktopPlatform.ts` 映射为 `IPlatformService.desktopPet`

- [ ] **Step 1: 写任务投影测试**

```ts
// packages/ui/test/desktopPetTaskBridge.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { projectPetTasks } from "../src/desktopPet/useDesktopPetTaskBridge.js";

test("按状态排序并截断字段", () => {
  const tasks = projectPetTasks(
    [
      { sessionId: "a", title: "完成", phase: "completedSuccess" },
      { sessionId: "b", title: "运行中", phase: "streaming" },
      { sessionId: "c", title: "阻塞", phase: "running", pendingInteractionSummary: { permissionCount: 2, userInputCount: 0 } },
    ],
    new Map(),
  );
  assert.deepEqual(tasks.map((task) => task.threadId), ["c", "b", "a"]);
  assert.equal(tasks[0]?.status, "attention");
  assert.equal(tasks[0]?.attentionCount, 2);
});

test("快照中的 permission 投影为交互卡", () => {
  const tasks = projectPetTasks(
    [{ sessionId: "a", title: "任务", phase: "running", pendingInteractionSummary: { permissionCount: 1, userInputCount: 0 } }],
    new Map([
      ["a", {
        pendingInteractions: [{
          interactionId: "i1",
          kind: "permission",
          payload: { kind: "permission", summary: "允许执行命令？", freeText: false, options: [{ optionId: "allow", label: "允许", kind: "allowOnce" }] },
        }],
      }],
    ]),
  );
  assert.equal(tasks[0]?.interaction?.kind, "permission");
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `cd packages/ui && node ../../scripts/run-node-tests.mjs test/desktopPetTaskBridge.test.ts`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现渲染层投影与任务桥**

```ts
// packages/ui/src/desktopPet/useDesktopPetTaskBridge.ts
import { useEffect } from "react";
import type {
  ConversationSnapshot,
  SessionSummary,
} from "@quin/shared/quin-protocol-v4";
import type { PetInteraction, PetTask } from "@quin/shared";
import { acquireWorkspaceConnection } from "@/v4/workspaceConnectionRegistry.js";
import { createCommandEnvelope } from "@/v4/commandFactory.js";
import { acquireSessionsIndex } from "@/v4/sessionsIndexRegistry.js";
import { useServices } from "@/hooks/useServices.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { logger } from "@/logger.js";

const MAX_ATTENTION_SUBSCRIPTIONS = 8;

type InteractionSummary = { permissionCount: number; userInputCount: number };

type SessionLike = Pick<SessionSummary, "sessionId" | "title" | "phase"> & {
  pendingInteractionSummary?: InteractionSummary;
};

type SnapshotLike = Pick<ConversationSnapshot, "pendingInteractions">;

function attentionCountOf(session: SessionLike): number {
  const summary = session.pendingInteractionSummary;
  return summary ? summary.permissionCount + summary.userInputCount : 0;
}

function statusOf(session: SessionLike): PetTask["status"] {
  if (attentionCountOf(session) > 0) return "attention";
  if (session.phase === "error" || session.phase === "completedInterrupted") return "error";
  if (session.phase === "completedSuccess") return "completed";
  return "running";
}

function projectInteraction(snapshot: SnapshotLike | undefined): PetInteraction | null {
  const pending = snapshot?.pendingInteractions.find(
    (item) => item.payload.kind === "permission" || item.payload.kind === "userInput",
  );
  if (!pending) return null;
  if (pending.payload.kind === "permission") {
    return {
      kind: "permission",
      interactionId: pending.interactionId,
      summary: pending.payload.summary,
      freeText: pending.payload.freeText ?? false,
      options: pending.payload.options.map((option) => ({
        optionId: option.optionId,
        label: option.label,
        variant:
          option.kind === "deny" ? "deny" : option.kind === "allowOnce" || option.kind === "allowAlways" ? "allow" : "neutral",
      })),
    };
  }
  return {
    kind: "userInput",
    interactionId: pending.interactionId,
    prompt: pending.payload.prompt,
    freeText: pending.payload.freeText,
    questions: (pending.payload.questions ?? []).map((question) => ({
      question: question.question,
      header: question.header,
      multiSelect: question.multiSelect ?? false,
      options: question.options,
    })),
  };
}

export function projectPetTasks(
  sessions: readonly SessionLike[],
  snapshots: ReadonlyMap<string, SnapshotLike>,
): PetTask[] {
  const rank: Record<PetTask["status"], number> = {
    attention: 0,
    error: 1,
    running: 2,
    completed: 3,
  };
  return sessions
    .map((session) => {
      const status = statusOf(session);
      return {
        threadId: session.sessionId,
        title: session.title || "未命名任务",
        status,
        ...(status === "attention" ? { attentionCount: attentionCountOf(session) } : {}),
        ...(status === "attention" ? { interaction: projectInteraction(snapshots.get(session.sessionId)) } : {}),
      } satisfies PetTask;
    })
    .sort((left, right) => rank[left.status] - rank[right.status]);
}

export function useDesktopPetTaskBridge(options: {
  workspacePath: string;
  workspaceIdentity?: string;
  remoteSessionId?: string | null;
  rpcReady: boolean;
  enabled: boolean;
}): void {
  const { quinAgentService } = useServices();
  const platform = usePlatform();

  useEffect(() => {
    if (!options.enabled || !options.rpcReady) return;
    const workspaceKey = options.workspaceIdentity ?? options.workspacePath;
    const scope = {
      workspaceKey,
      workspacePath: options.workspacePath,
      ...(options.workspaceIdentity ? { workspaceIdentity: options.workspaceIdentity } : {}),
      ...(options.remoteSessionId ? { endpointKey: options.remoteSessionId } : {}),
    };
    const index = acquireSessionsIndex(scope, quinAgentService);
    const lease = acquireWorkspaceConnection(
      {
        workspacePath: options.workspacePath,
        ...(options.workspaceIdentity ? { workspaceIdentity: options.workspaceIdentity } : {}),
        ...(options.remoteSessionId ? { remoteSessionId: options.remoteSessionId } : {}),
      },
      quinAgentService,
    );
    const acquired = new Map<string, ReturnType<typeof lease.layer.acquire>>();
    const snapshots = new Map<string, SnapshotLike>();

    const sync = () => {
      for (const [sessionId, sessionLease] of acquired) {
        const shouldKeep = index
          .getSessions()
          .some((session) => session.sessionId === sessionId && attentionCountOf(session) > 0);
        if (!shouldKeep) {
          sessionLease.release();
          acquired.delete(sessionId);
          snapshots.delete(sessionId);
        }
      }
      const attentionSessions = index
        .getSessions()
        .filter((session) => attentionCountOf(session) > 0)
        .slice(0, MAX_ATTENTION_SUBSCRIPTIONS);
      for (const session of attentionSessions) {
        if (acquired.has(session.sessionId)) continue;
        const sessionLease = lease.layer.acquire(session.sessionId);
        acquired.set(session.sessionId, sessionLease);
        const update = () => {
          const snapshot = sessionLease.store.getState().snapshot;
          if (snapshot) snapshots.set(session.sessionId, snapshot);
          else snapshots.delete(session.sessionId);
          publish();
        };
        sessionLease.store.subscribe(update);
        update();
      }
      publish();
    };

    const publish = () => {
      const tasks = projectPetTasks(index.getSessions(), snapshots);
      platform.desktopPet?.sendTaskSnapshot(tasks);
    };

    const offIndex = index.subscribe(sync);
    sync();

    const offAction = platform.desktopPet?.onTaskAction?.((action) => {
      const requestId = typeof action === "object" && action !== null ? (action as { requestId?: unknown }).requestId : undefined;
      if (typeof requestId !== "string") return;
      void (async () => {
        try {
          const parsed = action as {
            threadId: string;
            interactionId: string;
            kind: "permission" | "userInput";
            answer: Record<string, unknown>;
          };
          const envelope = createCommandEnvelope({
            type: "resolveInteraction",
            sessionId: parsed.threadId,
            payload: { interactionId: parsed.interactionId, answer: parsed.answer },
          });
          const ack = await lease.transport.sendCommand(envelope);
          const success = ack.status === "accepted" || ack.status === "duplicate" || ack.status === "noop";
          platform.desktopPet?.sendTaskActionResult({
            requestId,
            status: success ? "success" : "failed",
            ...(success ? {} : { message: "操作未被接受" }),
          });
        } catch (error) {
          logger.warn("[desktop-pet] resolve interaction failed", { error });
          platform.desktopPet?.sendTaskActionResult({
            requestId,
            status: "failed",
            message: "处理失败，请打开主窗口重试",
          });
        }
      })();
    });

    return () => {
      offIndex();
      offAction?.();
      for (const sessionLease of acquired.values()) sessionLease.release();
      lease.release();
    };
  }, [
    options.enabled,
    options.remoteSessionId,
    options.rpcReady,
    options.workspaceIdentity,
    options.workspacePath,
    platform,
    quinAgentService,
  ]);
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `cd packages/ui && node ../../scripts/run-node-tests.mjs test/desktopPetTaskBridge.test.ts`
Expected: `# pass 2`

- [ ] **Step 5: 主进程任务聚合**

```ts
// packages/desktop/src/main/desktopPet/desktopPetTaskBridge.ts
import { sanitizePetTask, type PetTask } from "@quin/shared";

const DISMISS_TTL_MS = 30 * 60_000;

export interface TaskBridgeState {
  tasks: PetTask[];
  dismissedAt: Map<string, number>;
  senderByThread: Map<string, number>;
  completionToken: number;
}

export function createTaskBridgeState(): TaskBridgeState {
  return {
    tasks: [],
    dismissedAt: new Map(),
    senderByThread: new Map(),
    completionToken: 0,
  };
}

export function mergeTaskSnapshot(
  state: TaskBridgeState,
  senderWebContentsId: number,
  incoming: readonly unknown[],
): { tasks: PetTask[]; completionToken: number } {
  const now = Date.now();
  const nextByThread = new Map<string, PetTask>();
  for (const raw of incoming) {
    const task = sanitizePetTask(raw);
    if (!task) continue;
    const dismissed = state.dismissedAt.get(task.threadId);
    if (dismissed !== undefined && now - dismissed < DISMISS_TTL_MS) continue;
    // 同一 threadId 以最近上报为准；不同窗口的其它任务继续保留。
    nextByThread.set(task.threadId, task);
    state.senderByThread.set(task.threadId, senderWebContentsId);
  }
  for (const [threadId, senderId] of state.senderByThread) {
    if (senderId === senderWebContentsId && !nextByThread.has(threadId)) {
      state.senderByThread.delete(threadId);
    }
  }
  const previousStatuses = new Map(state.tasks.map((task) => [task.threadId, task.status]));
  const next = Array.from(nextByThread.values()).sort(
    (left, right) => TASK_STATUS_RANK[left.status] - TASK_STATUS_RANK[right.status],
  );
  const completed = next.some(
    (task) => task.status === "completed" && previousStatuses.get(task.threadId) === "running",
  );
  state.tasks = next;
  if (completed) state.completionToken += 1;
  return { tasks: next, completionToken: state.completionToken };
}

const TASK_STATUS_RANK: Record<PetTask["status"], number> = {
  attention: 0,
  error: 1,
  running: 2,
  completed: 3,
};

export function dismissTask(state: TaskBridgeState, threadId: string): void {
  state.dismissedAt.set(threadId, Date.now());
  state.tasks = state.tasks.filter((task) => task.threadId !== threadId);
  state.senderByThread.delete(threadId);
}

export function runningCount(tasks: readonly PetTask[]): number {
  return tasks.filter((task) => task.status === "running" || task.status === "attention").length;
}
```

- [ ] **Step 6: 补主窗口 preload 与 IPC**

```ts
// packages/desktop/src/preload/index.ts
// 顶部 shared import 增加 DesktopPetChannels；quinBridge 对象内追加：
  desktopPet: {
    getState: () => ipcRenderer.invoke(DesktopPetChannels.GetState),
    sendTaskSnapshot: (tasks: unknown) =>
      ipcRenderer.send(DesktopPetChannels.SyncTaskSnapshot, tasks),
    sendTaskActionResult: (result: unknown) =>
      ipcRenderer.send(DesktopPetChannels.TaskActionResult, result),
    onTaskAction: (callback: (action: unknown) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, action: unknown) => callback(action);
      ipcRenderer.on(DesktopPetChannels.TaskAction, listener);
      return () => ipcRenderer.removeListener(DesktopPetChannels.TaskAction, listener);
    },
  },
```

```ts
// packages/shared/src/platform.ts
// 顶部 type import：
import type {
  DesktopPetActionResult,
  DesktopPetAvailability,
  PetTask,
} from "./desktop-pet.js";

// IPlatformService 内追加：
  /** 桌面宠物（仅桌面端实现；Web/手机端缺省）。 */
  desktopPet?: {
    getState(): Promise<DesktopPetAvailability>;
    sendTaskSnapshot(tasks: PetTask[]): void;
    sendTaskActionResult(result: DesktopPetActionResult): void;
    onTaskAction(callback: (action: unknown) => void): () => void;
  };
```

```ts
// packages/desktop/src/renderer/src/desktopPlatform.ts，platform 对象内追加：
    desktopPet: {
      getState: () =>
        window.quin.desktopPet?.getState() ??
        Promise.resolve({ supported: true, enabled: false, sessionDisabled: true }),
      sendTaskSnapshot: (tasks) => window.quin.desktopPet?.sendTaskSnapshot(tasks),
      sendTaskActionResult: (result) => window.quin.desktopPet?.sendTaskActionResult(result),
      onTaskAction: (callback) => window.quin.desktopPet?.onTaskAction(callback) ?? (() => {}),
    },
```

```ts
// packages/desktop/src/main/desktopMainIpcPlatform.ts，注册函数内追加：
  ipcMain.handle(DesktopPetChannels.GetState, () => {
    const runtime = getDesktopPetRuntime();
    return runtime?.getAvailability() ?? { supported: true, enabled: false, sessionDisabled: true };
  });

  ipcMain.on(DesktopPetChannels.SyncTaskSnapshot, (event, tasks: unknown) => {
    if (!Array.isArray(tasks)) return;
    getDesktopPetRuntime()?.handleTaskSnapshot(event.sender.id, tasks);
  });

  ipcMain.on(DesktopPetChannels.TaskActionResult, (_event, result: unknown) => {
    getDesktopPetRuntime()?.handleTaskActionResult(result);
  });
```

- [ ] **Step 7: 在 App.tsx 挂载桥**

```tsx
// packages/ui/src/App.tsx，useWorkspaceTerminalTaskNotifications 之后：
  useDesktopPetTaskBridge({
    workspacePath: workspaceAbsPath,
    ...(workspaceIdentity ? { workspaceIdentity } : {}),
    ...(workspaceRemoteSessionId ? { remoteSessionId: workspaceRemoteSessionId } : {}),
    rpcReady: workspaceRpcReady,
    enabled: Boolean(notificationEnabled && isDesktop),
  });
```

- [ ] **Step 8: 手动验证任务动画**

Run: `pnpm --filter @quin/desktop dev`
Expected: 启动任务后宠物进入 task-start → task-loop；任务结束 task-end → idle；完成时出现礼花。

- [ ] **Step 9: 检查点**

请用户手动提交。

---

### Task 9: 任务气泡三形态与完整交互卡

**Files:**
- Create: `packages/desktop/src/main/desktopPet/desktopPetTaskPopupWindow.ts`
- Create: `packages/desktop/src/renderer/task-popup.html`
- Create: `packages/desktop/src/renderer/src/task-popup/main.tsx`
- Create: `packages/desktop/src/renderer/src/task-popup/TaskPopup.tsx`
- Create: `packages/desktop/src/renderer/src/task-popup/InteractionCard.tsx`

**Interfaces:**
- Consumes: `DesktopPetTaskPopupState`, `PetTask`, `PetInteraction`
- Produces: `createDesktopPetTaskPopupWindow(options): BrowserWindow`；气泡 UI

- [ ] **Step 1: 写气泡窗口**

```ts
// packages/desktop/src/main/desktopPet/desktopPetTaskPopupWindow.ts
import { BrowserWindow } from "electron";
import { join } from "node:path";
import { PET_POPUP_MAX_HEIGHT, PET_POPUP_MAX_WIDTH } from "@quin/shared";

export interface DesktopPetTaskPopupWindowOptions {
  preloadPath: string;
  position: { x: number; y: number; width: number; height: number };
  onClosed: () => void;
}

export function createDesktopPetTaskPopupWindow(
  options: DesktopPetTaskPopupWindowOptions,
): BrowserWindow {
  const win = new BrowserWindow({
    ...options.position,
    minWidth: 64,
    minHeight: 48,
    maxWidth: PET_POPUP_MAX_WIDTH,
    maxHeight: PET_POPUP_MAX_HEIGHT,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    show: false,
    focusable: false,
    webPreferences: {
      preload: options.preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
    },
  });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.on("closed", options.onClosed);
  const devUrl = process.env["ELECTRON_RENDERER_URL"];
  const load = devUrl
    ? win.loadURL(`${devUrl}/task-popup.html`)
    : win.loadFile(join(import.meta.dirname, `../../renderer/task-popup.html`));
  void load;
  return win;
}
```

- [ ] **Step 2: 写气泡页面**

```html
<!-- packages/desktop/src/renderer/task-popup.html -->
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'" />
    <title>Quin Task Popup</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/task-popup/main.tsx"></script>
  </body>
</html>
```

```tsx
// packages/desktop/src/renderer/src/task-popup/InteractionCard.tsx
import { useState } from "react";
import type { PetInteraction } from "@quin/shared";

interface QuestionDraft {
  selected: string[];
  custom: string;
}

export function InteractionCard(props: {
  interaction: PetInteraction;
  busy: boolean;
  result: { status: "success" | "handled" | "failed"; message?: string } | null;
  onSubmit: (answer: Record<string, unknown>) => void;
}) {
  const { interaction, busy, result, onSubmit } = props;
  const [drafts, setDrafts] = useState<Record<number, QuestionDraft>>({});
  const [permissionFeedback, setPermissionFeedback] = useState("");

  const resultLine = result ? (
    <div
      style={{
        marginTop: 6,
        fontSize: 11,
        color: result.status === "failed" ? "#c5221f" : "#188038",
      }}
    >
      {result.message ??
        (result.status === "success" ? "已提交" : result.status === "handled" ? "已处理" : "失败")}
    </div>
  ) : null;

  if (interaction.kind === "permission") {
    return (
      <div style={{ borderTop: "1px solid #f0f0f0", marginTop: 8, paddingTop: 8 }}>
        <div style={{ fontSize: 12, color: "#5f6368", marginBottom: 6 }}>{interaction.summary}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {interaction.options.map((option) => (
            <button
              key={option.optionId}
              type="button"
              disabled={busy}
              onClick={() =>
                onSubmit({
                  optionId: option.optionId,
                  ...(permissionFeedback.trim() ? { freeText: permissionFeedback.trim() } : {}),
                })
              }
              style={{
                height: 28,
                padding: "0 10px",
                borderRadius: 8,
                border: "1px solid #e0e0e0",
                background: option.variant === "allow" ? "#eef6ff" : "#fff",
                color: "#202124",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
        {interaction.freeText ? (
          <input
            value={permissionFeedback}
            onChange={(event) => setPermissionFeedback(event.target.value)}
            placeholder="补充说明（可选）"
            style={{ width: "100%", boxSizing: "border-box", height: 26, marginTop: 6, border: "1px solid #e0e0e0", borderRadius: 6, padding: "0 8px", fontSize: 12 }}
          />
        ) : null}
        {resultLine}
      </div>
    );
  }

  const valuesFor = (index: number): string[] => {
    const question = interaction.questions[index];
    const draft = drafts[index] ?? { selected: [], custom: "" };
    const custom = draft.custom.trim();
    return custom && !draft.selected.includes(custom)
      ? [...draft.selected, custom]
      : draft.selected;
  };

  const toggle = (index: number, value: string, multiSelect: boolean) => {
    setDrafts((current) => {
      const draft = current[index] ?? { selected: [], custom: "" };
      return {
        ...current,
        [index]: {
          ...draft,
          selected: multiSelect
            ? draft.selected.includes(value)
              ? draft.selected.filter((item) => item !== value)
              : [...draft.selected, value]
            : [value],
        },
      };
    });
  };

  const submit = () => {
    const answers: Record<string, string> = {};
    const content: Record<string, unknown> = {};
    interaction.questions.forEach((question, index) => {
      const values = valuesFor(index);
      if (values.length === 0) return;
      answers[question.question] = values.join(", ");
      content[`answer_${index}`] = question.multiSelect ? values : values[0];
    });
    content.answers = answers;
    if (interaction.questions.length === 1) {
      const values = valuesFor(0);
      if (values.length > 0) {
        content.answer = interaction.questions[0]?.multiSelect ? values : values[0];
      }
    }
    onSubmit({ action: "accept", content });
  };

  return (
    <div style={{ borderTop: "1px solid #f0f0f0", marginTop: 8, paddingTop: 8 }}>
      <div style={{ fontSize: 12, color: "#5f6368", marginBottom: 6 }}>{interaction.prompt}</div>
      {interaction.questions.map((question, index) => {
        const draft = drafts[index] ?? { selected: [], custom: "" };
        return (
          <div key={`${question.header}-${index}`} style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: "#202124", marginBottom: 4 }}>{question.question}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {question.options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  disabled={busy}
                  onClick={() => toggle(index, option.value, question.multiSelect)}
                  style={{
                    height: 26,
                    padding: "0 8px",
                    borderRadius: 8,
                    border: "1px solid #e0e0e0",
                    background: draft.selected.includes(option.value) ? "#eef6ff" : "#fff",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {interaction.freeText ? (
              <input
                value={draft.custom}
                onChange={(event) =>
                  setDrafts((current) => ({
                    ...current,
                    [index]: { selected: draft.selected, custom: event.target.value },
                  }))
                }
                placeholder="其他答案"
                style={{ width: "100%", boxSizing: "border-box", height: 26, marginTop: 6, border: "1px solid #e0e0e0", borderRadius: 6, padding: "0 8px", fontSize: 12 }}
              />
            ) : null}
          </div>
        );
      })}
      <button
        type="button"
        disabled={busy}
        onClick={submit}
        style={{ height: 28, padding: "0 12px", borderRadius: 8, border: 0, background: "#202124", color: "#fff", fontSize: 12, cursor: "pointer" }}
      >
        提交
      </button>
      {resultLine}
    </div>
  );
}
```

```tsx
// packages/desktop/src/renderer/src/task-popup/TaskPopup.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import type { DesktopPetActionResult, DesktopPetTaskPopupState, PetTask } from "@quin/shared";
import { InteractionCard } from "./InteractionCard.js";

const EMPTY: DesktopPetTaskPopupState = { tasks: [] };

function StatusIcon({ status, attentionCount }: Pick<PetTask, "status" | "attentionCount">) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (status === "attention") {
    return (
      <span style={{ display: "inline-flex", minWidth: 16, height: 16, padding: "0 4px", borderRadius: 8, background: "#d93025", color: "#fff", fontSize: 10, alignItems: "center", justifyContent: "center" }}>
        {(attentionCount ?? 1) > 99 ? "99+" : attentionCount ?? 1}
      </span>
    );
  }
  if (status === "completed") return <span style={{ color: "#188038", fontSize: 14 }}>✓</span>;
  if (status === "error") return <span style={{ color: "#d93025", fontSize: 14 }}>!</span>;
  return (
    <div
      aria-hidden="true"
      style={{
        width: 16,
        height: 16,
        backgroundImage: "url(./desktop-pet/assets/task-loading-sprite.webp)",
        backgroundSize: "16px 240px",
        backgroundRepeat: "no-repeat",
        animation: `pet-spin ${reducedMotion ? 2 : 1}s steps(15) infinite`,
      }}
    />
  );
}

export function TaskPopup() {
  const [state, setState] = useState<DesktopPetTaskPopupState>(EMPTY);
  const [expanded, setExpanded] = useState(false);
  const [rotatingIndex, setRotatingIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DesktopPetActionResult | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef("");

  useEffect(() => {
    const offState = window.desktopPet.onTaskPopupState((next) => {
      setState(next);
      setRotatingIndex(0);
    });
    const offResult = window.desktopPet.onTaskPopupActionResult((next) => {
      setBusy(false);
      setResult(next);
    });
    return () => {
      offState();
      offResult();
    };
  }, []);

  useEffect(() => {
    if (state.tasks.length <= 1 || expanded) return;
    const timer = setInterval(() => setRotatingIndex((index) => (index + 1) % state.tasks.length), 5_000);
    return () => clearInterval(timer);
  }, [expanded, state.tasks.length]);

  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      window.desktopPet.taskPopupResize(element.clientWidth + 16, element.clientHeight + 16);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const current = state.tasks[expanded ? 0 : rotatingIndex % Math.max(1, state.tasks.length)];
  const title = useMemo(() => {
    if (!current) return "";
    return current.title.length > 30 ? `${current.title.slice(0, 30)}…` : current.title;
  }, [current]);

  const submit = (answer: Record<string, unknown>) => {
    if (!current?.interaction) return;
    const requestId = `${current.threadId}:${current.interaction.interactionId}:${Date.now()}`;
    requestIdRef.current = requestId;
    setBusy(true);
    window.desktopPet.taskPopupAction({
      requestId,
      threadId: current.threadId,
      interactionId: current.interaction.interactionId,
      kind: current.interaction.kind,
      answer,
    });
  };

  if (state.tasks.length === 0) return null;
  if (!current) return null;

  return (
    <div ref={rootRef} style={{ width: 340, margin: 8, borderRadius: 16, background: "#fff", boxShadow: "0 2px 12px #00000029", padding: 10, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      {expanded ? (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#202124" }}>任务执行</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button type="button" onClick={() => setExpanded(false)} style={{ border: 0, background: "transparent", cursor: "pointer" }}>⌃</button>
              <button type="button" onClick={() => window.desktopPet.taskPopupOpenMain()} style={{ border: 0, background: "transparent", cursor: "pointer" }}>▣</button>
              <button type="button" onClick={() => window.desktopPet.taskPopupDismiss()} style={{ border: 0, background: "transparent", cursor: "pointer" }}>✕</button>
            </div>
          </div>
          <div style={{ maxHeight: 118, overflowY: "auto", scrollbarWidth: "thin" }}>
            {state.tasks.map((task) => (
              <div key={task.threadId} style={{ display: "flex", alignItems: "center", gap: 8, height: 24, borderRadius: 6, marginBottom: 2, padding: "0 6px", background: "#fafafa" }}>
                <StatusIcon status={task.status} attentionCount={task.attentionCount} />
                <span style={{ flex: 1, fontSize: 12, color: "#202124", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.title}</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <StatusIcon status={current.status} attentionCount={current.attentionCount} />
            <span style={{ flex: 1, fontSize: 13, color: "#202124", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
            {state.tasks.length > 1 ? (
              <button type="button" onClick={() => setExpanded(true)} style={{ border: 0, background: "transparent", cursor: "pointer" }}>⌄</button>
            ) : null}
            <button type="button" onClick={() => window.desktopPet.taskPopupDismiss(current.threadId)} style={{ border: 0, background: "transparent", cursor: "pointer" }}>✕</button>
          </div>
          {current.interaction ? (
            <InteractionCard
              interaction={current.interaction}
              busy={busy}
              result={busy ? null : result}
              onSubmit={submit}
            />
          ) : current.status === "attention" ? (
            <div style={{ borderTop: "1px solid #f0f0f0", marginTop: 8, paddingTop: 8 }}>
              <div style={{ fontSize: 12, color: "#5f6368", marginBottom: 6 }}>
                有新操作需要你确认
              </div>
              <button
                type="button"
                onClick={() => window.desktopPet.taskPopupOpenMain()}
                style={{ height: 28, padding: "0 12px", borderRadius: 8, border: 0, background: "#202124", color: "#fff", fontSize: 12, cursor: "pointer" }}
              >
                打开主窗口处理
              </button>
            </div>
          ) : null}
        </>
      )}
      <style>{`@keyframes pet-spin{from{background-position-y:0}to{background-position-y:-240px}} html,body,#root{margin:0;background:transparent;overflow:hidden}`}</style>
    </div>
  );
}
```

```tsx
// packages/desktop/src/renderer/src/task-popup/main.tsx
import { createRoot } from "react-dom/client";
import { TaskPopup } from "./TaskPopup.js";

createRoot(document.getElementById("root")!).render(<TaskPopup />);
```

- [ ] **Step 3: 手动验证**

Run: `pnpm --filter @quin/desktop dev`
Expected:
- 触发权限请求后气泡显示交互卡
- 点击选项能完成授权并显示成功文案
- 多任务时每 5 秒轮播，折叠按钮可展开列表
- 主窗口可见时气泡隐藏

- [ ] **Step 4: 检查点**

请用户手动提交。

---

### Task 10: 设置页分区与显示开关

**Files:**
- Create: `packages/ui/src/settings/DesktopPetSettingsSection.tsx`
- Modify: `packages/ui/src/lib/settingsNavigation.ts`
- Modify: `packages/ui/src/settings/settingsPageConfig.ts`
- Modify: `packages/ui/src/SettingsPage.tsx:1400-1420`
- Modify: `packages/ui/src/i18n/locales/zh-CN.ts` / `en-US.ts`

**Interfaces:**
- Consumes: `platform.desktopPet.getState()`、`useSettings().update`
- Produces: 设置分区「桌面宠物」与开关

- [ ] **Step 1: 新增分区 id**

```ts
// packages/ui/src/lib/settingsNavigation.ts
// SettingsSectionId 联合类型追加：
  | "desktopPet"

// isSettingsSectionId 函数追加：
    value === "desktopPet" ||
```

```ts
// packages/ui/src/settings/settingsPageConfig.ts
// import 增加：PawPrint
// BASE_SETTINGS_SECTIONS 的 basics 组、archived 之前追加：
  {
    id: "desktopPet",
    icon: PawPrint,
    titleId: "settings.desktopPet.title",
    groupId: "basics",
  },
```

- [ ] **Step 2: 写设置组件**

```tsx
// packages/ui/src/settings/DesktopPetSettingsSection.tsx
import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { logger } from "@/logger.js";

export function DesktopPetSettingsSection() {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const platform = usePlatform();
  const [availability, setAvailability] = useState<{
    supported: boolean;
    enabled: boolean;
    sessionDisabled: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void platform.desktopPet
      ?.getState()
      .then((next) => {
        if (active) setAvailability(next);
      })
      .catch((error) => {
        logger.warn("[desktop-pet] get state failed", error);
      });
    return () => {
      active = false;
    };
  }, []);

  const enabled = settings?.desktopPetEnabled ?? true;
  const disabled = availability?.sessionDisabled === true 
    ? true
    : availability?.supported === false;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-base font-medium text-foreground">
          {intl.formatMessage({ id: "settings.desktopPet.title" })}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {intl.formatMessage({ id: "settings.desktopPet.description" })}
        </p>
      </div>
      <div className="flex items-center justify-between gap-4 rounded-lg border border-input-border p-4">
        <div className="min-w-0">
          <div className="text-sm font-medium text-foreground">
            {intl.formatMessage({ id: "settings.desktopPet.show" })}
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {disabled
              ? intl.formatMessage({ id: "settings.desktopPet.unavailable" })
              : intl.formatMessage({ id: "settings.desktopPet.showDescription" })}
          </div>
        </div>
        <Switch
          checked={enabled}
          disabled={disabled}
          onCheckedChange={(checked) => {
            void update({ desktopPetEnabled: checked });
          }}
          aria-label={intl.formatMessage({ id: "settings.desktopPet.show" })}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 挂载到 SettingsPage**

```tsx
// packages/ui/src/SettingsPage.tsx
// import 增加：
import { DesktopPetSettingsSection } from "@/settings/DesktopPetSettingsSection.js";

// activeSection 条件链中，在 "archived" 之前追加：
                        ) : activeSection === "desktopPet" ? (
                          <DesktopPetSettingsSection />
```

- [ ] **Step 4: 增加文案**

```ts
// packages/ui/src/i18n/locales/zh-CN.ts，settings.systemTitle 附近：
  "settings.desktopPet.title": "桌面宠物",
  "settings.desktopPet.description": "让「小囊」常驻桌面，显示任务进度并提醒需要你确认的操作。",
  "settings.desktopPet.show": "显示桌面宠物",
  "settings.desktopPet.showDescription": "关闭后宠物窗口和任务气泡都会隐藏，随时可以在这里重新开启。",
  "settings.desktopPet.unavailable": "本次会话宠物不可用，重启应用后可重试。",
```

```ts
// packages/ui/src/i18n/locales/en-US.ts，对应位置：
  "settings.desktopPet.title": "Desktop Pet",
  "settings.desktopPet.description": "Keep the mascot on your desktop to show task progress and pending confirmations.",
  "settings.desktopPet.show": "Show desktop pet",
  "settings.desktopPet.showDescription": "Turn off to hide the pet window and task popup. You can re-enable it here anytime.",
  "settings.desktopPet.unavailable": "The desktop pet is unavailable in this session. Restart the app to try again.",
```

类型链路：preload 的 `quinBridge.desktopPet` 自动进入 `QuinDesktopBridge` 类型；`desktopPlatform.ts` 把它映射到 `IPlatformService.desktopPet`；UI 只通过 `usePlatform()` 访问，不直接碰 `window.quin`。

- [ ] **Step 5: 手动验证**

Run: `pnpm --filter @quin/desktop dev`
Expected: 设置左栏出现「桌面宠物」，右侧开关可立即显示/隐藏宠物。

- [ ] **Step 6: 检查点**

请用户手动提交。

---

### Task 11: 生命周期、跨平台与健壮性

**Files:**
- Modify: `packages/desktop/src/main/desktopPet/index.ts`（把 Task 5 的最小注册版本替换为完整运行时）
- Modify: `packages/desktop/src/main/index.ts:1980-2430`（注册完整依赖；`syncImmediateAppSettings` 接入启停）

**Interfaces:**
- Produces:
  - `registerDesktopPet(deps): Promise<void>`
  - `getDesktopPetRuntime(): DesktopPetRuntime | null`
  - `DesktopPetRuntime.setEnabled(enabled)`
  - `DesktopPetRuntime.getAvailability()`
  - `DesktopPetRuntime.handleTaskSnapshot(senderId, tasks)`
  - `DesktopPetRuntime.handleTaskActionResult(result)`

- [ ] **Step 1: 实现运行时**

```ts
// packages/desktop/src/main/desktopPet/index.ts
import {
  app,
  ipcMain,
  powerMonitor,
  screen,
  webContents,
  type BrowserWindow,
  type IpcMainEvent,
} from "electron";
import { join } from "node:path";
import {
  DesktopPetChannels,
  PET_MENU_HEIGHT,
  PET_MENU_WIDTH,
  PET_POPUP_MAX_HEIGHT,
  PET_POPUP_MAX_WIDTH,
  PET_POPUP_MIN_HEIGHT,
  PET_POPUP_MIN_WIDTH,
  type DesktopPetActionResult,
  type DesktopPetAvailability,
  type DesktopPetState,
} from "@quin/shared";
import {
  clampWindowPosition,
  resolvePetLayout,
  resolveVisibleRect,
  resolveWindowSize,
  PET_VISIBLE_ENVELOPE,
} from "./desktopPetGeometry.js";
import { createDesktopPetStore, type DesktopPetStore } from "./desktopPetStore.js";
import { createHitTestController, type HitTestController } from "./desktopPetHitTest.js";
import { createDesktopPetWindow } from "./desktopPetWindow.js";
import { createDesktopPetMenuWindow } from "./desktopPetMenuWindow.js";
import { createDesktopPetTaskPopupWindow } from "./desktopPetTaskPopupWindow.js";
import {
  createTaskBridgeState,
  dismissTask,
  mergeTaskSnapshot,
  runningCount,
} from "./desktopPetTaskBridge.js";

export interface DesktopPetDeps {
  preloadPath: string;
  iconPath: string;
  initialEnabled: boolean;
  getMainWindows: () => BrowserWindow[];
  openMainWindow: () => void;
  setEnabledPreference: (enabled: boolean) => void;
  logger: {
    info: (...args: unknown[]) => void;
    warn: (...args: unknown[]) => void;
  };
  onStateChanged?: () => void;
}

export interface DesktopPetRuntime {
  setEnabled(enabled: boolean): void;
  getAvailability(): DesktopPetAvailability;
  handleTaskSnapshot(senderId: number, tasks: unknown[]): void;
  handleTaskActionResult(result: unknown): void;
  dispose(): void;
}

let runtime: DesktopPetRuntime | null = null;
export function getDesktopPetRuntime(): DesktopPetRuntime | null {
  return runtime;
}

export function registerDesktopPet(deps: DesktopPetDeps): DesktopPetRuntime {
  if (runtime) return runtime;

  const store: DesktopPetStore = createDesktopPetStore(join(app.getPath("home"), ".quin", "v2", "desktop-pet.json"));
  let enabled = deps.initialEnabled;
  let sessionDisabled = false;
  let petWindow: BrowserWindow | null = null;
  let menuWindow: BrowserWindow | null = null;
  let popupWindow: BrowserWindow | null = null;
  let hitTest: HitTestController | null = null;
  const taskState = createTaskBridgeState();
  let currentLayout = resolvePetLayout(screen.getPrimaryDisplay().workArea.height);
  let currentGeneration = 1;
  let sessionHidden = false;
  let dragOffset: { x: number; y: number } | null = null;

  // 开发态读源码 public；生产态 Vite 会把 public 复制到 out/renderer/desktop-pet。
  const assetsDir = app.isPackaged
    ? join(import.meta.dirname, "../renderer/desktop-pet")
    : join(import.meta.dirname, "../../src/renderer/public/desktop-pet");

  const availability = (): DesktopPetAvailability => ({
    supported: true,
    enabled,
    sessionDisabled,
  });

  const emitState = () => {
    if (!petWindow || petWindow.isDestroyed()) return;
    const state: DesktopPetState = {
      generation: currentGeneration,
      baseMode: "idle",
      taskRunningCount: runningCount(taskState.tasks),
      taskCompletionToken: taskState.completionToken,
      introCompleted: store.get().introCompleted,
    };
    petWindow.webContents.send(DesktopPetChannels.State, state);
  };

  const emitPopup = () => {
    if (!popupWindow || popupWindow.isDestroyed()) return;
    popupWindow.webContents.send(DesktopPetChannels.TaskPopupState, {
      tasks: taskState.tasks,
    });
  };

  const shouldHidePopup = () =>
    Boolean(menuWindow) ||
    deps.getMainWindows().some((win) => !win.isDestroyed() && win.isVisible() && !win.isMinimized());

  const clampAndPersist = () => {
    if (!petWindow || petWindow.isDestroyed()) return;
    const current = petWindow.getBounds();
    const display = screen.getDisplayMatching(current);
    const clamped = clampWindowPosition(current, display.workArea, currentLayout, PET_VISIBLE_ENVELOPE);
    if (clamped.x !== current.x || clamped.y !== current.y) {
      petWindow.setPosition(clamped.x, clamped.y);
    }
    store.patch({ bounds: { displayId: display.id, ...petWindow.getBounds() } });
  };

  const positionPopup = () => {
    if (!popupWindow || popupWindow.isDestroyed() || !petWindow || petWindow.isDestroyed()) return;
    const pet = resolveVisibleRect(petWindow.getBounds(), currentLayout, PET_VISIBLE_ENVELOPE);
    const popup = popupWindow.getBounds();
    const display = screen.getDisplayMatching(pet);
    const gap = 8;
    let x = pet.x + pet.width + gap;
    if (x + popup.width > display.workArea.x + display.workArea.width) {
      x = pet.x - popup.width - gap;
    }
    if (x < display.workArea.x) {
      x = display.workArea.x + display.workArea.width - popup.width;
    }
    const y = Math.min(
      Math.max(
        display.workArea.y,
        pet.y + Math.round(pet.height / 2) - Math.round(popup.height / 2),
      ),
      display.workArea.y + display.workArea.height - popup.height,
    );
    popupWindow.setPosition(Math.round(x), Math.round(y));
  };

  const createPopup = () => {
    if (popupWindow && !popupWindow.isDestroyed()) return popupWindow;
    const pet = petWindow?.getBounds();
    const display = pet ? screen.getDisplayMatching(pet) : screen.getPrimaryDisplay();
    popupWindow = createDesktopPetTaskPopupWindow({
      preloadPath: deps.preloadPath,
      position: {
        x: display.workArea.x + display.workArea.width - PET_POPUP_MAX_WIDTH - 8,
        y: display.workArea.y + 8,
        width: PET_POPUP_MAX_WIDTH,
        height: 120,
      },
      onClosed: () => {
        popupWindow = null;
      },
    });
    popupWindow.webContents.once("did-finish-load", () => {
      emitPopup();
      refreshPopupVisibility();
    });
    return popupWindow;
  };

  const refreshPopupVisibility = () => {
    if (sessionHidden || taskState.tasks.length === 0 || shouldHidePopup()) {
      if (popupWindow && !popupWindow.isDestroyed()) popupWindow.hide();
      return;
    }
    if (!popupWindow || popupWindow.isDestroyed()) createPopup();
    if (!popupWindow || popupWindow.isDestroyed()) return;
    if (popupWindow.webContents.isLoading()) return;
    positionPopup();
    if (!popupWindow.isVisible()) popupWindow.showInactive();
  };

  let intentionalDestroy = false;
  const destroyWindows = () => {
    intentionalDestroy = true;
    hitTest?.dispose();
    hitTest = null;
    for (const win of [menuWindow, popupWindow, petWindow]) {
      if (win && !win.isDestroyed()) win.destroy();
    }
    menuWindow = null;
    popupWindow = null;
    petWindow = null;
    setTimeout(() => {
      intentionalDestroy = false;
    }, 0);
  };

  const failSession = (reason: string) => {
    if (sessionDisabled) return;
    deps.logger.warn("[desktop-pet] disable for this session:", reason);
    sessionDisabled = true;
    destroyWindows();
    deps.onStateChanged?.();
  };

  const createWindows = () => {
    if (!enabled || sessionDisabled || sessionHidden || petWindow) return;
    const display = screen.getPrimaryDisplay();
    const size = resolveWindowSize(display.workArea.height);
    currentLayout = resolvePetLayout(display.workArea.height);
    const bounds = store.get().bounds;
    petWindow = createDesktopPetWindow({
      preloadPath: deps.preloadPath,
      iconPath: deps.iconPath,
      layout: currentLayout,
      envelope: PET_VISIBLE_ENVELOPE,
      ...(bounds ? { initialBounds: bounds } : {}),
      logger: deps.logger,
      onClosed: () => {
        if (!intentionalDestroy && !sessionDisabled) failSession("pet window closed");
      },
    });
    // 拖拽中的 setPosition 会高频触发 moved；只在非拖拽时钳制/落盘，拖拽结束由 Drag end 收口。
    petWindow.on("moved", () => {
      if (!dragOffset) clampAndPersist();
    });

    hitTest = createHitTestController({
      getWindow: () => petWindow,
      getLayout: () => currentLayout,
      assetsDir,
      logger: deps.logger,
    });
    emitState();
  };

  const openMenu = () => {
    if (!petWindow || petWindow.isDestroyed() || menuWindow) return;
    const bounds = resolveVisibleRect(petWindow.getBounds(), currentLayout, PET_VISIBLE_ENVELOPE);
    const display = screen.getDisplayMatching(bounds);
    const gap = 8;
    let x = bounds.x + bounds.width + gap;
    if (x + PET_MENU_WIDTH > display.workArea.x + display.workArea.width) {
      x = bounds.x - PET_MENU_WIDTH - gap;
    }
    if (x < display.workArea.x) {
      x = display.workArea.x + display.workArea.width - PET_MENU_WIDTH;
    }
    const y = Math.min(
      Math.max(
        display.workArea.y,
        bounds.y + Math.round(bounds.height / 2) - Math.round(PET_MENU_HEIGHT / 2),
      ),
      display.workArea.y + display.workArea.height - PET_MENU_HEIGHT,
    );
    menuWindow = createDesktopPetMenuWindow({
      preloadPath: deps.preloadPath,
      parent: petWindow,
      position: { x: Math.max(display.workArea.x, x), y },
      onClosed: () => {
        menuWindow = null;
        refreshPopupVisibility();
      },
    });
    refreshPopupVisibility();
  };

  const closeMenu = () => {
    if (menuWindow && !menuWindow.isDestroyed()) menuWindow.close();
    menuWindow = null;
    refreshPopupVisibility();
  };

  const isFrom = (event: IpcMainEvent, win: BrowserWindow | null) =>
    Boolean(win && !win.isDestroyed() && event.sender === win.webContents);

  const registerIpc = () => {
    ipcMain.on(DesktopPetChannels.FrameHitTest, (event, payload: unknown) => {
      if (!isFrom(event, petWindow)) return;
      const parsed = payload as { animation?: unknown; frameIndex?: unknown };
      if (typeof parsed?.animation !== "string" || typeof parsed?.frameIndex !== "number") return;
      hitTest?.updateFrame(parsed.animation, parsed.frameIndex);
    });

    ipcMain.on(DesktopPetChannels.Drag, (event, payload: unknown) => {
      if (!isFrom(event, petWindow) || !petWindow) return;
      const parsed = payload as { phase?: unknown; point?: { x?: unknown; y?: unknown } };
      const phase = parsed?.phase;
      if (phase === "start" || phase === "move") {
        if (typeof parsed.point?.x !== "number" || typeof parsed.point?.y !== "number") return;
        if (phase === "start") {
          const bounds = petWindow.getBounds();
          dragOffset = { x: bounds.x - parsed.point.x, y: bounds.y - parsed.point.y };
          hitTest?.setDragging(true);
        }
        if (dragOffset) {
          petWindow.setPosition(
            Math.round(parsed.point.x + dragOffset.x),
            Math.round(parsed.point.y + dragOffset.y),
          );
        }
        return;
      }
      if (phase === "end") {
        dragOffset = null;
        hitTest?.setDragging(false);
        clampAndPersist();
      }
    });

    ipcMain.on(DesktopPetChannels.OpenMenu, (event) => {
      if (isFrom(event, petWindow)) openMenu();
    });

    ipcMain.on(DesktopPetChannels.MenuAction, (event, action: unknown) => {
      if (!isFrom(event, menuWindow)) return;
      if (action === "open") deps.openMainWindow();
      if (action === "hide") {
        sessionHidden = true;
        destroyWindows();
        deps.onStateChanged?.();
      }
      if (action === "disable") {
        deps.setEnabledPreference(false);
        setEnabled(false);
      }
      if (action === "dismiss") closeMenu();
    });

    let lastRendererGeneration = 0;
    // 渲染层 generation 单调递增；接受 >= 当前值并推进水位，拒绝过期回调。
    const acceptGeneration = (payload: unknown): boolean => {
      const generation = (payload as { generation?: unknown })?.generation;
      if (typeof generation !== "number" || generation < lastRendererGeneration) return false;
      lastRendererGeneration = generation;
      return true;
    };

    ipcMain.on(DesktopPetChannels.CompleteIntro, (event, payload: unknown) => {
      if (!isFrom(event, petWindow) || !acceptGeneration(payload)) return;
      const skipped = (payload as { skipped?: unknown })?.skipped === true;
      store.patch({ introCompleted: true });
      deps.logger.info("[desktop-pet] intro complete", { skipped });
    });

    ipcMain.on(DesktopPetChannels.IntroStarted, (event, payload: unknown) => {
      if (!isFrom(event, petWindow) || !acceptGeneration(payload)) return;
      deps.logger.info("[desktop-pet] intro started");
    });

    ipcMain.on(DesktopPetChannels.WalkStarted, (event, payload: unknown) => {
      if (!isFrom(event, petWindow) || !acceptGeneration(payload)) return;
      deps.logger.info("[desktop-pet] walk started");
    });

    ipcMain.on(DesktopPetChannels.WalkEnded, (event, payload: unknown) => {
      if (!isFrom(event, petWindow) || !acceptGeneration(payload)) return;
      deps.logger.info("[desktop-pet] walk ended");
    });

    ipcMain.handle(DesktopPetChannels.GetBootState, () => ({
      introCompleted: store.get().introCompleted,
    }));

    ipcMain.handle(DesktopPetChannels.SleepPhase, (event, payload: unknown) => {
      if (!isFrom(event, petWindow) || !acceptGeneration(payload)) return false;
      const phase = (payload as { phase?: unknown })?.phase;
      return phase === "start" || phase === "loop" || phase === "end";
    });

    ipcMain.handle(DesktopPetChannels.SleepEnded, (event, payload: unknown) =>
      isFrom(event, petWindow) && acceptGeneration(payload),
    );

    ipcMain.on(DesktopPetChannels.AssetError, (event) => {
      if (isFrom(event, petWindow)) failSession("asset error");
    });

    ipcMain.on(DesktopPetChannels.TaskPopupResize, (event, payload: unknown) => {
      if (!isFrom(event, popupWindow) || !popupWindow) return;
      const parsed = payload as { width?: unknown; height?: unknown };
      if (typeof parsed?.width !== "number" || typeof parsed?.height !== "number") return;
      const width = Math.min(
        PET_POPUP_MAX_WIDTH,
        Math.max(PET_POPUP_MIN_WIDTH, Math.round(parsed.width)),
      );
      const height = Math.min(
        PET_POPUP_MAX_HEIGHT,
        Math.max(PET_POPUP_MIN_HEIGHT, Math.round(parsed.height)),
      );
      popupWindow.setContentSize(width, height);
      positionPopup();
    });

    ipcMain.on(DesktopPetChannels.TaskPopupDismiss, (event, threadId: unknown) => {
      if (!isFrom(event, popupWindow)) return;
      if (typeof threadId === "string") {
        dismissTask(taskState, threadId);
      } else {
        for (const id of taskState.tasks.map((task) => task.threadId)) {
          dismissTask(taskState, id);
        }
      }
      emitPopup();
      refreshPopupVisibility();
      emitState();
    });

    ipcMain.on(DesktopPetChannels.TaskPopupOpenMain, (event) => {
      if (isFrom(event, popupWindow)) deps.openMainWindow();
    });

    const replyActionFailure = (requestId: string) => {
      popupWindow?.webContents.send(DesktopPetChannels.TaskPopupActionResult, {
        requestId,
        status: "failed",
        message: "任务已结束，请打开主窗口处理",
      });
    };

    ipcMain.on(DesktopPetChannels.TaskPopupAction, (event, action: unknown) => {
      if (!isFrom(event, popupWindow)) return;
      const parsed = action as { threadId?: unknown; requestId?: unknown };
      if (typeof parsed?.threadId !== "string") return;
      const requestId = typeof parsed.requestId === "string" ? parsed.requestId : "";
      const senderId = taskState.senderByThread.get(parsed.threadId);
      const target = senderId === undefined ? null : webContents.fromId(senderId);
      if (!target || target.isDestroyed()) {
        replyActionFailure(requestId);
        return;
      }
      target.send(DesktopPetChannels.TaskAction, action);
    });

    ipcMain.on(DesktopPetChannels.TaskActionResult, (event, result: unknown) => {
      const fromMainWindow = deps
        .getMainWindows()
        .some((win) => !win.isDestroyed() && win.webContents === event.sender);
      if (!fromMainWindow) return;
      if (popupWindow && !popupWindow.isDestroyed()) {
        popupWindow.webContents.send(DesktopPetChannels.TaskPopupActionResult, result);
      }
    });
  };

  const setEnabled = (next: boolean) => {
    enabled = next;
    if (next) {
      sessionDisabled = false;
      sessionHidden = false;
      createWindows();
    } else {
      destroyWindows();
    }
    deps.onStateChanged?.();
  };

  screen.on("display-removed", () => {
    if (!petWindow || petWindow.isDestroyed()) return;
    const current = petWindow.getBounds();
    const area = screen.getPrimaryDisplay().workArea;
    currentLayout = resolvePetLayout(area.height);
    petWindow.setBounds({
      ...current,
      ...resolveWindowSize(area.height),
      ...clampWindowPosition(current, area, currentLayout, PET_VISIBLE_ENVELOPE),
    });
  });
  screen.on("display-metrics-changed", () => {
    if (!petWindow || petWindow.isDestroyed()) return;
    const current = petWindow.getBounds();
    const display = screen.getDisplayMatching(current);
    const size = resolveWindowSize(display.workArea.height);
    currentLayout = resolvePetLayout(display.workArea.height);
    petWindow.setBounds({
      ...size,
      ...clampWindowPosition({ ...current, ...size }, display.workArea, currentLayout, PET_VISIBLE_ENVELOPE),
    });
  });

  powerMonitor.on("suspend", () => {
    // 页面重载会中断 intro/walk 的计时与动画；resume 后从 introCompleted 状态重新开始。
    deps.logger.info("[desktop-pet] system suspended");
    if (petWindow && !petWindow.isDestroyed()) {
      currentGeneration += 1;
      petWindow.reload();
    }
  });
  powerMonitor.on("resume", () => {
    // 重新加载宠物页等价于「重开宠物窗口并重置为 idle」：
    // 页面会重新读取 introCompleted，已看过开箱时不会再播放 intro。
    if (petWindow && !petWindow.isDestroyed()) {
      currentGeneration += 1;
      petWindow.reload();
    }
  });

  app.on("before-quit", () => destroyWindows());

  // 主窗口 show/hide 不经过宠物 IPC；用轻量轮询保证气泡的「主窗口可见即隐藏」始终成立。
  const popupVisibilityTimer = setInterval(() => refreshPopupVisibility(), 500);

  const instance: DesktopPetRuntime = {
    setEnabled,
    getAvailability: availability,
    handleTaskSnapshot(senderId, tasks) {
      const merged = mergeTaskSnapshot(taskState, senderId, tasks);
      emitState();
      emitPopup();
      refreshPopupVisibility();
      deps.logger.info("[desktop-pet] task snapshot", {
        count: merged.tasks.length,
        token: merged.completionToken,
      });
    },
    handleTaskActionResult(raw) {
      if (!popupWindow || popupWindow.isDestroyed()) return;
      const result = raw as DesktopPetActionResult;
      popupWindow.webContents.send("quin:desktop-pet-task-popup-action-result", result);
    },
    dispose() {
      clearInterval(popupVisibilityTimer);
      destroyWindows();
      runtime = null;
    },
  };
  runtime = instance;

  registerIpc();
  createWindows();
  return instance;
}
```

- [ ] **Step 2: 在主进程注册**

```ts
// packages/desktop/src/main/index.ts
// 顶部 import：
import { registerDesktopPet } from "./desktopPet/index.js";

// app.whenReady() 内、primaryWindowCoordinator.ensurePrimaryWindow("app-ready") 之前：
  registerDesktopPet({
    preloadPath: join(import.meta.dirname, "../preload/desktopPet.cjs"),
    iconPath,
    initialEnabled: (await mainSettingService.get()).desktopPetEnabled ?? true,
    getMainWindows: () => getMainApplicationWindows(),
    openMainWindow: () => {
      void primaryWindowCoordinator.ensurePrimaryWindow("desktop-pet-open");
    },
    setEnabledPreference: (enabled) => {
      void mainSettingService.update({ desktopPetEnabled: enabled });
      syncImmediateAppSettings({ desktopPetEnabled: enabled });
    },
    logger,
    onStateChanged: () => {
      for (const win of getApplicationWindowsExcludingCuaIndicator()) {
        if (!win.isDestroyed()) {
          win.webContents.send(DesktopPetChannels.StateChanged);
        }
      }
    },
  });
```

```ts
// packages/desktop/src/main/index.ts，syncImmediateAppSettings 函数内追加：
  if (typeof patch.desktopPetEnabled === "boolean") {
    getDesktopPetRuntime()?.setEnabled(patch.desktopPetEnabled);
  }
```

同时确认顶部已导入 `getDesktopPetRuntime`：

```ts
import { getDesktopPetRuntime, registerDesktopPet } from "./desktopPet/index.js";
```

- [ ] **Step 3: 手动验收清单**

逐项验证：

- [ ] 透明区域点击穿透
- [ ] 宠物身体拖拽/右键/单击
- [ ] 空闲 10 分钟走动、60 分钟入睡
- [ ] 任务动画、礼花
- [ ] 气泡三形态、交互卡
- [ ] 主窗口打开时气泡隐藏
- [ ] 重启恢复位置
- [ ] 拔插显示器后仍可见
- [ ] 设置开关启停
- [ ] 关闭宠物窗口导致本次会话停用（不写偏好）

- [ ] **Step 4: 类型检查与测试**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetGeometry.test.ts test/desktopPetHitTest.test.ts test/desktopPetStore.test.ts test/desktopPetStateMachine.test.ts
cd ../ui && node ../../scripts/run-node-tests.mjs test/desktopPetTaskBridge.test.ts
```
Expected: 全部 `# fail 0`。

Run: `pnpm typecheck`
Expected: 仅允许既有基线错误，不新增。

- [ ] **Step 5: 检查点**

请用户手动提交。

---

## Self-Review

**Spec coverage**

| 规格条目 | 对应任务 |
| --- | --- |
| 三平台窗口 | Task 5 / 11 |
| 尺寸、默认位置、钳制、持久化 | Task 3 / 4 / 11 |
| 动画资源与热区 | Task 2 / 3 / 7 |
| 渲染状态机与优先级 | Task 6 |
| 点击穿透 | Task 7 |
| 拖拽、单击、右键 | Task 7 |
| 右键菜单 | Task 7 |
| 任务气泡三形态 | Task 9 |
| 完整交互卡 | Task 8 / 9 |
| IPC 契约与校验 | Task 1 / 5 / 8 |
| 健壮性与降级 | Task 11 |
| 设置页开关 | Task 10 |
| 礼花 | Task 6 / 8 |

**实施顺序注意**

- Task 8 的 preload `desktopPet` 成员、`IPlatformService.desktopPet` 与 `desktopPlatform.ts` 映射必须在同一步完成，否则 Task 10 与 ui 包类型检查会失败。
- Task 11 的 `registerIpc()` 只在 `registerDesktopPet` 首次调用时执行；后续若拆模块，必须保证 `ipcMain.on/handle` 不重复注册。
- 生产包资源路径以 `out/main` 为基准；打包后必须实测 `out/renderer/desktop-pet/*.webp` 与 `hitmaps/*.json` 可读。
- `acquireWorkspaceConnection` 的 lease 在每个主窗口的 effect cleanup 中释放；若窗口隐藏到托盘，effect 不卸载，连接保持，这正是气泡交互所需。

**类型一致性**

- `PetTask.threadId/title/status` 在 shared、UI 投影、主进程合并、气泡 UI 中命名一致。
- `DesktopPetChannels` 通道名在 preload 与主进程发送处必须完全一致。
- `resolveFrameIndex` / `cursorToSourcePoint` / `resolveHitRect` 的签名在测试与运行时一致。
- `DesktopPetState` 不再包含 `reducedMotion`；reduced-motion 完全由渲染层 `matchMedia` 决定。
- `DesktopPetTaskPopupState` 只包含 `tasks`；`expanded` 由气泡页本地管理。

**占位符扫描**

- 无 TBD/TODO；所有代码步骤均给出可执行实现。

# Quin 桌面宠物 Codex v2 图集重构 · 实施计划（第一阶段：P0–P2）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把桌宠从「11 个 WebP 逐帧动画 + 手写热区」重构为「单张 Codex v2 精灵图集（8×12）+ 自动热区 + 16 方向视线」，并保留现有窗口、任务气泡、右键菜单与持久化架构。

**Architecture:** 图集契约常量下沉到 `@quin/shared` 作为唯一真相；渲染层用 CSS `background-position` 切帧替换 `ImageDecoder` 解码；热区由 Python 脚本从图集 alpha 构建期生成；主进程几何层在内部吸收「非正方形单元格」的偏移，对外接口保持不变。

**Tech Stack:** Electron 37 + React 19 + TypeScript、node:test（`scripts/run-node-tests.mjs` + tsx）、Python 3 + Pillow（沿用 `scripts/generate-desktop-pet-hitmaps.py` 的先例）。

**Spec:** `docs/superpowers/specs/2026-11-03-desktop-pet-v2-atlas-design.md`

## Global Constraints

- 图集尺寸 **1536×2496**，8 列 × 12 行，单元格 **192×208**，未使用单元格完全透明。
- 行序固定：`idle / running-right / running-left / waving / jumping / failed / waiting / running / review / look(000–157.5°) / look(180–337.5°) / sleeping`；**禁止重排**。
- Codex 派生包严格 1536×2288（裁掉第 12 行），`spriteVersionNumber: 2`。
- 锚点：水平中心 x=96（±2）、脚底基线 y=190（±2）、站立主体高 168±5、安全区 x∈[16,176] y∈[8,192]、四边留白 ≥6px。
- **本计划不执行任何 git 操作**：不建分支、不提交、不 stash、不 reset。每个任务末尾的「提交」步骤是给用户的手动操作提示，执行者只输出建议的 commit message。
- 不新增任何遥测/埋点；不改任务执行语义。
- 所有新增代码注释用简体中文；不写 `console.log`（主进程用注入的 logger）。
- 测试命令统一用 `node ../../scripts/run-node-tests.mjs <test/文件路径>`（在对应包目录下执行）。
- 旧资源（`public/desktop-pet/assets/*.webp`、`hitmaps/*.json`）在 Task 12 之前**不要删除**，保证可回滚。

---

## 文件结构

| 路径 | 职责 | 创建/修改 |
| --- | --- | --- |
| `scripts/pet_atlas_spec.py` | 图集契约常量（行列、帧数、时长、锚点约束） | 创建 |
| `scripts/placeholder_pet_atlas.py` | 生成占位图集，供渲染层先行开发 | 创建 |
| `scripts/verify_pet_atlas.py` | 图集硬校验，输出 JSON 报告 | 创建 |
| `scripts/build_pet_atlas.py` | 拼装/裁切/生成 pet.json、quin-pet.json、热区、contact sheet | 创建 |
| `packages/shared/src/desktop-pet-atlas.ts` | TS 侧契约常量、视线换算、状态→生命周期映射 | 创建 |
| `packages/shared/src/index.ts` | 导出新增模块 | 修改 |
| `packages/desktop/src/renderer/src/desktop-pet/petAtlas.ts` | 帧调度、背景定位纯函数、运行时元数据加载 | 创建 |
| `packages/desktop/src/renderer/src/desktop-pet/PetAtlasPlayer.tsx` | 图集播放器组件 | 创建 |
| `packages/desktop/src/renderer/src/desktop-pet/PetStage.tsx` | 用播放器替换 canvas 解码器 | 修改 |
| `packages/desktop/src/renderer/src/desktop-pet/usePetStateMachine.ts` | 动画键改为图集行键 | 修改 |
| `packages/desktop/src/renderer/src/desktop-pet/useLookDirection.ts` | 视线列跟随 | 创建 |
| `packages/desktop/src/main/desktopPet/desktopPetGeometry.ts` | 非正方形单元格的布局与包络 | 修改 |
| `packages/desktop/src/main/desktopPet/desktopPetHitTest.ts` | 按「行+列」查热区，替代逐帧 JSON | 修改 |
| `packages/desktop/src/main/desktopPet/index.ts` | 视线角度下发、帧上报改单元格上报 | 修改 |
| `packages/shared/src/desktop-pet.ts` | 新增 `LookDirection` 通道 | 修改 |
| `packages/desktop/src/preload/desktopPet.ts` | 暴露 `onLookDirection`、`hitTestCell` | 修改 |

---

## Task 0: 素材提示词包

**Files:**
- Create: `docs/desktop-pet/atlas-prompt.md`

**Interfaces:**
- Consumes: 规格 §4 的全部数值约束。
- Produces: 一份可直接投喂图像模型的提示词文档，含角色描述、正向/负向提示词、逐行动作说明与自检清单。

- [ ] **Step 1: 写提示词文档**

```markdown
# Quin 桌宠图集 · 素材生成提示词

## 角色描述（每次生成都必须原样带上）

Q 版毛绒机甲机器人，机甲轮廓，表面覆盖细腻奶白色短毛绒面料，圆润大头，
正面是弧形透明面罩，面罩内一对亮晶晶的黑圆大眼睛（带高光）；机甲骨架线条为
低饱和雾灰蓝色；胸口居中一枚珊瑚橙圆形能量指示灯；短小毛绒四肢，圆润手足，
无锐角。chibi 矮胖比例，头部约占整体高度的 45%。3D 毛绒潮玩渲染，C4D Octane
质感，柔和均匀影棚柔光，干净极简。

## 正向提示词

```
{角色描述}

character reference sheet, sprite sheet, 8 columns grid, 12 rows, each cell 192x208,
transparent background, consistent character across all cells, identical size and material,
feet aligned to the same baseline in every cell, character centered horizontally in each cell,
soft studio lighting baked into the material, no contact shadow, no ground shadow,
three-quarter front view, full body visible, chibi proportions,
high detail plush fabric texture, matte pastel palette, coral orange accent light
```

## 负向提示词

```
text, letters, numbers, watermark, logo, signature, label, tag, UI, frame border,
grid lines, background color, gradient background, vignette, drop shadow, contact shadow,
floor, ground plane, extra limbs, extra hands, deformed hands, missing fingers, fused fingers,
asymmetric eyes, distorted face, inconsistent character, different outfit between cells,
cropped character, character touching cell edge, oversaturated colors, harsh specular highlight,
multiple characters, scenery, props, keyboard, chair
```

## 逐行动作（0-based，必须按顺序）

| 行 | 帧数 | 动作描述 |
| --- | --- | --- |
| 0 | 6 | 自然站立，轻微呼吸起伏（胸腔 1-2px），眼神看正前方 |
| 1 | 8 | 朝屏幕右侧行走，短腿交替，手臂前后小幅摆动 |
| 2 | 8 | 朝屏幕左侧行走，同行动作镜像但面罩与胸灯仍正对镜头 |
| 3 | 4 | 一只前爪抬起挥动，另一只自然下垂，身体轻微侧倾 |
| 4 | 5 | 双脚离地弹起：下蹲、起跳、最高点、下落、落地，表情开心，能量灯高亮 |
| 5 | 8 | 能量灯变暗，眼神委屈，嘴角下垂，身体微微垮下 |
| 6 | 6 | 站立等待，头微抬看观众，一只手抬到胸前，能量灯缓慢呼吸闪烁 |
| 7 | 6 | 低头专注，双手在胸前做操作状，能量灯稳定亮起，不出现键盘等道具 |
| 8 | 6 | **双手捧一块小型平板查看**，头微低，表情认真；平板约手掌宽，不遮脸、不落地 |
| 9 | 8 | 视线 000°/022.5°/045°/067.5°/090°/112.5°/135°/157.5°，身体与行 0 第 1 帧完全一致，只动瞳孔 |
| 10 | 8 | 视线 180°/202.5°/225°/247.5°/270°/292.5°/315°/337.5°，同上 |
| 11 | 8 | 闭眼（眼睛呈弧线），身体微蜷、头微低，能量灯极暗并呼吸式明暗 |

## 锚点（每格都必须满足）

- 水平中心 x = 96（±2），脚底基线 y = 190（±2）
- 站立主体高 168 ± 5 px，头顶约 y = 22
- 角色像素必须在 x∈[16,176]、y∈[8,192] 内，四边留 ≥ 6 px 透明
- `jumping` 行允许整体离地，其余行脚底必须踩基线

## 交付

- 整图：`assets/desktop-pet/source/atlas-source.png`，1536×2496，PNG-32
- 或逐行：`assets/desktop-pet/source/rows/row-00.png … row-11.png`，每张 1536×208

## 自检清单（交给校验收敛）

1. 尺寸 1536×2496、8 列 12 行、无分隔线
2. 每格背景全透明，无阴影、无渐变、无地平面
3. 81 个使用格（各行帧数之和）角色大小、造型、材质一致；其余 15 格保持完全透明
4. `review` 行双手捧平板、低头专注
5. 视线行身体逐像素一致，只有瞳孔移动
6. 无文字、水印、编号、辅助线
```

- [ ] **Step 2: 用文档生成一版小样并跑校验**

按文档生成后执行：

```bash
cd scripts && python verify_pet_atlas.py ../assets/desktop-pet/source/atlas-source.png
```
Expected: `"ok": true`。若失败，按报告中的 `code`（`anchor-center` / `height-deviation` / `safe-box` 等）定位到具体 `row/col` 重画该格。

---

## Task 1: Python 图集契约常量

**Files:**
- Create: `scripts/pet_atlas_spec.py`

**Interfaces:**
- Produces: `CELL_WIDTH=192`、`CELL_HEIGHT=208`、`COLUMNS=8`、`QUIN_ROWS=12`、`ATLAS_WIDTH=1536`、`ATLAS_HEIGHT=2496`、`CODEX_ROWS=11`、`CODEX_HEIGHT=2288`、`CENTER_X=96`、`FOOT_BASELINE_Y=190`、`SAFE_BOX=(16,8,176,192)`、`EDGE_MARGIN=6`、`ALPHA_THRESHOLD=8`、`RowSpec`、`ROWS`。后续 Python 脚本一律从这里 import。

- [ ] **Step 1: 写契约模块**

```python
# scripts/pet_atlas_spec.py
"""Codex v2 宠物图集契约常量。

这是 Python 侧的唯一真相；build_pet_atlas.py 会把它写成 quin-pet.json，
TS 侧 packages/shared/src/desktop-pet-atlas.ts 保持同值，由
packages/desktop/test/petAtlasContract.test.ts 做一致性校验。
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Final

CELL_WIDTH: Final = 192
CELL_HEIGHT: Final = 208
COLUMNS: Final = 8
QUIN_ROWS: Final = 12
ATLAS_WIDTH: Final = CELL_WIDTH * COLUMNS      # 1536
ATLAS_HEIGHT: Final = CELL_HEIGHT * QUIN_ROWS  # 2496
CODEX_ROWS: Final = 11
CODEX_HEIGHT: Final = CELL_HEIGHT * CODEX_ROWS  # 2288

# 锚点约束：以单元格左上角为原点
CENTER_X: Final = 96
FOOT_BASELINE_Y: Final = 190
SAFE_BOX: Final = (16, 8, 176, 192)  # left, top, right, bottom
EDGE_MARGIN: Final = 6
ALPHA_THRESHOLD: Final = 8

# 主体高度容差与对齐要求
HEIGHT_TOLERANCE: Final = 0.03
CENTER_TOLERANCE_PX: Final = 2
BASELINE_TOLERANCE_PX: Final = 2

# 视线行与 idle 首帧的最大差异占比（只允许瞳孔区域变化）
LOOK_DIFF_RATIO: Final = 0.15
LOOK_DIFF_MAX_Y: Final = 110


@dataclass(frozen=True)
class RowSpec:
    """单行动画定义。frames 之外的单元格必须完全透明。"""

    row: int
    key: str
    frames: int
    durations_ms: tuple[int, ...]
    loop: bool
    static: bool = False

    @property
    def total_ms(self) -> int:
        return sum(self.durations_ms)


#: 行序与 Codex v2 契约一致；第 11 行 sleeping 是 Quin 扩展。
ROWS: Final[tuple[RowSpec, ...]] = (
    RowSpec(0, "idle", 6, (280, 110, 110, 140, 140, 320), True),
    RowSpec(1, "running-right", 8, (220,) + (120,) * 7, True),
    RowSpec(2, "running-left", 8, (220,) + (120,) * 7, True),
    RowSpec(3, "waving", 4, (140, 140, 140, 280), False),
    RowSpec(4, "jumping", 5, (140, 140, 140, 140, 280), False),
    RowSpec(5, "failed", 8, (240,) + (140,) * 7, False),
    RowSpec(6, "waiting", 6, (260,) + (150,) * 5, True),
    RowSpec(7, "running", 6, (220,) + (120,) * 5, True),
    RowSpec(8, "review", 6, (280,) + (150,) * 5, True),
    RowSpec(9, "look-000", 8, (0,) * 8, False, static=True),
    RowSpec(10, "look-180", 8, (0,) * 8, False, static=True),
    RowSpec(11, "sleeping", 8, (420,) + (300,) * 7, True),
)

#: 视线角度分档：000° 为正上方，顺时针每 22.5° 一档。
LOOK_DEGREES: Final[tuple[float, ...]] = tuple(i * 22.5 for i in range(16))

#: 必须与 idle 保持同一主体高度、质心与基线的行。
ALIGNED_ROWS: Final[frozenset[int]] = frozenset({0, 1, 2, 3, 5, 6, 7, 8})
#: 必须脚底踩在 190 的行（jumping 允许离地）。
GROUNDED_ROWS: Final[frozenset[int]] = ALIGNED_ROWS
```

- [ ] **Step 2: 验证常量可导入且自洽**

Run:
```bash
cd scripts && python -c "
import pet_atlas_spec as s
assert s.ATLAS_WIDTH == 1536 and s.ATLAS_HEIGHT == 2496
assert len(s.ROWS) == 12
for r in s.ROWS:
    assert len(r.durations_ms) == r.frames, r
assert [r.key for r in s.ROWS][:9] == ['idle','running-right','running-left','waving','jumping','failed','waiting','running','review']
print('spec ok')
"
```
Expected: `spec ok`

---

## Task 2: 占位图集生成器

**Files:**
- Create: `scripts/placeholder_pet_atlas.py`

**Interfaces:**
- Consumes: `pet_atlas_spec` 全部常量。
- Produces: CLI `python scripts/placeholder_pet_atlas.py <输出路径>`，写出一张能通过 Task 3 校验的 1536×2496 PNG；模块级函数 `build_placeholder() -> Image.Image`。

- [ ] **Step 1: 写生成器**

```python
# scripts/placeholder_pet_atlas.py
"""生成占位图集：每格一个圆角色块，严格满足锚点约束。

用于图集尚未就绪时开发渲染层与热区，不参与正式发布。
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw

import pet_atlas_spec as spec

BODY_HEIGHT = 168
BODY_WIDTH = 148
CORNER = 24
#: 每行一种颜色，便于肉眼区分行序；alpha 保持不透明。
ROW_COLORS = (
    (122, 162, 247), (247, 145, 122), (247, 199, 122), (152, 217, 153),
    (186, 152, 247), (247, 122, 180), (122, 217, 226), (167, 167, 167),
    (226, 196, 122), (140, 140, 200), (200, 140, 140), (100, 130, 160),
)


def build_placeholder() -> Image.Image:
    """按契约画出一张可通过 verify 的占位图集。"""
    canvas = Image.new("RGBA", (spec.ATLAS_WIDTH, spec.ATLAS_HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)
    for row in spec.ROWS:
        # 视线行必须与 idle 首帧一致（否则校验会判定身体被改动），因此复用 idle 颜色。
        color_index = 0 if row.static else row.row
        color = ROW_COLORS[color_index % len(ROW_COLORS)] + (255,)
        # jumping 行整体抬高 12px：再高就会越过安全区上界 8 与单元格留白 6。
        lift = 12 if row.row == 4 else 0
        row_top = row.row * spec.CELL_HEIGHT
        bottom = row_top + spec.FOOT_BASELINE_Y - lift
        top = bottom - BODY_HEIGHT
        left = spec.CENTER_X - BODY_WIDTH // 2
        right = left + BODY_WIDTH
        for col in range(row.frames):
            x0 = col * spec.CELL_WIDTH
            draw.rounded_rectangle(
                (x0 + left, top, x0 + right, bottom),
                radius=CORNER,
                fill=color,
            )
    return canvas


def main(argv: list[str]) -> int:
    out = Path(argv[1]) if len(argv) > 1 else Path("atlas-placeholder.png")
    out.parent.mkdir(parents=True, exist_ok=True)
    image = build_placeholder()
    image.save(out, format="PNG")
    sys.stdout.write(f"placeholder written: {out} ({image.width}x{image.height})\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
```

- [ ] **Step 2: 生成并确认尺寸**

Run:
```bash
cd scripts && python placeholder_pet_atlas.py ../.tmp/atlas-placeholder.png
```
Expected: `placeholder written: ../.tmp/atlas-placeholder.png (1536x2496)`

---

## Task 3: 图集校验脚本

**Files:**
- Create: `scripts/verify_pet_atlas.py`
- Test: `packages/desktop/test/petAtlasVerify.test.ts`

**Interfaces:**
- Consumes: `pet_atlas_spec`、`placeholder_pet_atlas.build_placeholder()`。
- Produces: `verify_atlas(image: Image.Image) -> dict`，返回 `{"ok": bool, "errors": [...], "warnings": [...]}`；CLI 以退出码 0/1 表示通过/失败，stdout 输出 JSON。

- [ ] **Step 1: 写失败测试**

```ts
// packages/desktop/test/petAtlasVerify.test.ts
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

const repoRoot = resolve(import.meta.dirname, "../../..");

function runPython(args: string[]): { status: number; stdout: string } {
  try {
    const stdout = execFileSync("python", args, { cwd: join(repoRoot, "scripts"), encoding: "utf8" });
    return { status: 0, stdout };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string };
    return { status: failure.status ?? -1, stdout: failure.stdout ?? "" };
  }
}

test("占位图集通过校验", () => {
  const dir = mkdtempSync(join(tmpdir(), "pet-atlas-"));
  try {
    const file = join(dir, "atlas.png");
    runPython(["placeholder_pet_atlas.py", file]);
    const result = runPython(["verify_pet_atlas.py", file]);
    const report = JSON.parse(result.stdout) as { ok: boolean; errors: unknown[] };
    assert.equal(result.status, 0, JSON.stringify(report.errors));
    assert.equal(report.ok, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("尺寸不符时校验失败并指出 code", () => {
  const dir = mkdtempSync(join(tmpdir(), "pet-atlas-bad-"));
  try {
    const file = join(dir, "bad.png");
    runPython([
      "-c",
      [
        "from PIL import Image",
        `Image.new('RGBA', (1500, 2496), (0, 0, 0, 0)).save(r'${file.replace(/\\/gu, "\\\\")}')`,
      ].join("\n"),
    ]);
    const result = runPython(["verify_pet_atlas.py", file]);
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stdout) as { ok: boolean; errors: { code: string }[] };
    assert.equal(report.ok, false);
    assert.ok(report.errors.some((item) => item.code === "atlas-size"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: 运行测试确认失败**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/petAtlasVerify.test.ts
```
Expected: FAIL，`ENOENT` 或 `can't open file 'verify_pet_atlas.py'`

- [ ] **Step 3: 写校验脚本**

```python
# scripts/verify_pet_atlas.py
"""校验 Codex v2 图集：尺寸、网格、透明、锚点、安全区、视线一致性。

输出 JSON 报告；存在问题以退出码 1 结束，供 CI 与 build 脚本调用。
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image

import pet_atlas_spec as spec


def _mask(cell: Image.Image) -> Image.Image:
    """按 alpha 阈值二值化，忽略低 alpha 噪点。"""
    return cell.getchannel("A").point(lambda v: 255 if v > spec.ALPHA_THRESHOLD else 0)


def _bbox(cell: Image.Image) -> tuple[int, int, int, int] | None:
    return _mask(cell).getbbox()


def _centroid_x(cell: Image.Image) -> float:
    mask = _mask(cell)
    total = 0
    count = 0
    for x in range(mask.width):
        column = mask.crop((x, 0, x + 1, mask.height))
        hits = sum(1 for value in column.getdata() if value)
        total += x * hits
        count += hits
    return total / count if count else 0.0


def _is_transparent(cell: Image.Image) -> bool:
    return cell.getchannel("A").getbbox() is None


def _cell_atlas(image: Image.Image, row: int, col: int) -> Image.Image:
    left = col * spec.CELL_WIDTH
    top = row * spec.CELL_HEIGHT
    return image.crop((left, top, left + spec.CELL_WIDTH, top + spec.CELL_HEIGHT))


def _diff_ratio(a: Image.Image, b: Image.Image) -> tuple[float, int]:
    """返回差异像素占比与差异像素的最小 y，用于视线行一致性检查。"""
    a_data = a.convert("RGBA").getdata()
    b_data = b.convert("RGBA").getdata()
    diff = 0
    max_y = -1
    for index, (pa, pb) in enumerate(zip(a_data, b_data)):
        if any(abs(pa[channel] - pb[channel]) > spec.ALPHA_THRESHOLD for channel in range(4)):
            diff += 1
            max_y = max(max_y, index // spec.CELL_WIDTH)
    total = spec.CELL_WIDTH * spec.CELL_HEIGHT
    return diff / total, max_y


def verify_atlas(image: Image.Image) -> dict:
    errors: list[dict] = []
    warnings: list[dict] = []

    if (image.width, image.height) != (spec.ATLAS_WIDTH, spec.ATLAS_HEIGHT):
        errors.append({
            "row": -1, "col": -1, "code": "atlas-size",
            "message": f"图集尺寸应为 {spec.ATLAS_WIDTH}x{spec.ATLAS_HEIGHT}，实际 {image.width}x{image.height}",
        })
        return {"ok": False, "errors": errors, "warnings": warnings}

    image = image.convert("RGBA")
    idle_cell = _cell_atlas(image, 0, 0)
    idle_box = _bbox(idle_cell)
    idle_height = (idle_box[3] - idle_box[1]) if idle_box else 0

    for row in spec.ROWS:
        for col in range(spec.COLUMNS):
            cell = _cell_atlas(image, row.row, col)
            used = col < row.frames
            box = _bbox(cell)
            where = {"row": row.row, "col": col, "key": row.key}

            if not used:
                if not _is_transparent(cell):
                    errors.append({**where, "code": "unused-cell-not-transparent",
                                   "message": "未使用单元格必须完全透明"})
                continue

            if box is None:
                errors.append({**where, "code": "used-cell-empty",
                               "message": "该格应有角色内容，实际全透明"})
                continue

            left, top, right, bottom = box
            safe_left, safe_top, safe_right, safe_bottom = spec.SAFE_BOX
            if (left < safe_left or top < safe_top or right > safe_right
                    or bottom > safe_bottom):
                errors.append({**where, "code": "safe-box",
                               "message": f"角色超出安全区 {spec.SAFE_BOX}，实际 bbox=({left},{top},{right},{bottom})"})

            if (left < spec.EDGE_MARGIN or top < spec.EDGE_MARGIN
                    or right > spec.CELL_WIDTH - spec.EDGE_MARGIN
                    or bottom > spec.CELL_HEIGHT - spec.EDGE_MARGIN):
                errors.append({**where, "code": "cell-edge-touch",
                               "message": "角色触碰单元格边缘，四周需留 ≥6px 透明"})

            if row.row in spec.ALIGNED_ROWS:
                center = _centroid_x(cell)
                if abs(center - spec.CENTER_X) > spec.CENTER_TOLERANCE_PX:
                    errors.append({**where, "code": "anchor-center",
                                   "message": f"水平质心 {center:.1f}，应接近 {spec.CENTER_X}±{spec.CENTER_TOLERANCE_PX}"})
                height = bottom - top
                if idle_height and abs(height - idle_height) / idle_height > spec.HEIGHT_TOLERANCE:
                    errors.append({**where, "code": "height-deviation",
                                   "message": f"主体高 {height}px，idle 为 {idle_height}px，偏差超过 {spec.HEIGHT_TOLERANCE:.0%}"})
                if row.row in spec.GROUNDED_ROWS and abs(bottom - spec.FOOT_BASELINE_Y) > spec.BASELINE_TOLERANCE_PX:
                    errors.append({**where, "code": "anchor-baseline",
                                   "message": f"脚底基线 {bottom}，应为 {spec.FOOT_BASELINE_Y}±{spec.BASELINE_TOLERANCE_PX}"})

            if row.static:
                ratio, diff_max_y = _diff_ratio(cell, idle_cell)
                if ratio > spec.LOOK_DIFF_RATIO:
                    errors.append({**where, "code": "look-diff",
                                   "message": f"视线帧与 idle 差异 {ratio:.1%}，上限 {spec.LOOK_DIFF_RATIO:.0%}"})
                elif diff_max_y > spec.LOOK_DIFF_MAX_Y:
                    warnings.append({**where, "code": "look-diff-region",
                                     "message": f"视线差异出现在 y={diff_max_y}，超出头部区域"})

    return {"ok": not errors, "errors": errors, "warnings": warnings}


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        sys.stderr.write("用法: python verify_pet_atlas.py <atlas.png>\n")
        return 2
    image = Image.open(Path(argv[1]))
    report = verify_atlas(image)
    sys.stdout.write(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
```

- [ ] **Step 4: 运行测试确认通过**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/petAtlasVerify.test.ts
```
Expected: `# pass 2`（两个用例通过）。若占位图集报错，按报告中的 `code` 修正占位图参数后重跑。

---

## Task 4: 图集构建脚本

**Files:**
- Create: `scripts/build_pet_atlas.py`
- Test: `packages/desktop/test/petAtlasBuild.test.ts`

**Interfaces:**
- Consumes: `pet_atlas_spec`、`verify_pet_atlas.verify_atlas()`。
- Produces: CLI `python scripts/build_pet_atlas.py --source <文件或目录> --out <输出目录>`；生成 `spritesheet.png`、`pet.json`、`quin-pet.json`、`atlas-hitboxes.json`、`codex/spritesheet.png`。

- [ ] **Step 1: 写失败测试**

```ts
// packages/desktop/test/petAtlasBuild.test.ts
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

const repoRoot = resolve(import.meta.dirname, "../../..");

test("构建产出图集、manifest 与热区，并裁出 Codex 派生包", () => {
  const dir = mkdtempSync(join(tmpdir(), "pet-atlas-build-"));
  try {
    const source = join(dir, "atlas-source.png");
    const out = join(dir, "out");
    execFileSync("python", ["placeholder_pet_atlas.py", source], { cwd: join(repoRoot, "scripts") });
    execFileSync(
      "python",
      ["build_pet_atlas.py", "--source", source, "--out", out],
      { cwd: join(repoRoot, "scripts"), encoding: "utf8" },
    );

    assert.ok(existsSync(join(out, "spritesheet.png")));
    assert.ok(existsSync(join(out, "codex", "spritesheet.png")));

    const pet = JSON.parse(readFileSync(join(out, "pet.json"), "utf8"));
    assert.equal(pet.spriteVersionNumber, 2);
    assert.equal(pet.spritesheetPath, "spritesheet.png");
    assert.equal(pet.id, "quin");

    const quin = JSON.parse(readFileSync(join(out, "quin-pet.json"), "utf8"));
    assert.equal(quin.rows.length, 12);
    assert.equal(quin.rows[11].key, "sleeping");

    const hitboxes = JSON.parse(readFileSync(join(out, "atlas-hitboxes.json"), "utf8"));
    assert.equal(hitboxes.cellWidth, 192);
    assert.ok(hitboxes.cells["0-0"], "idle 首帧应有热区");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: 运行测试确认失败**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/petAtlasBuild.test.ts
```
Expected: FAIL，`can't open file 'build_pet_atlas.py'`

- [ ] **Step 3: 写构建脚本**

```python
# scripts/build_pet_atlas.py
"""从源图/分行图/逐格图构建 Quin 图集与 Codex 派生包。

支持三种输入：
  --source <file.png>      整图 1536x2496
  --source <dir>/rows/     row-00.png ... row-11.png（每张 1536x208）
  --source <dir>/cells/    row-00-col-00.png ...（每张 192x208）
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

import pet_atlas_spec as spec
from verify_pet_atlas import verify_atlas


def _assemble_from_rows(directory: Path) -> Image.Image:
    canvas = Image.new("RGBA", (spec.ATLAS_WIDTH, spec.ATLAS_HEIGHT), (0, 0, 0, 0))
    for row in spec.ROWS:
        path = directory / f"row-{row.row:02d}.png"
        if not path.exists():
            raise SystemExit(f"缺少行文件: {path}")
        strip = Image.open(path).convert("RGBA")
        if strip.size != (spec.ATLAS_WIDTH, spec.CELL_HEIGHT):
            raise SystemExit(f"{path} 尺寸应为 {spec.ATLAS_WIDTH}x{spec.CELL_HEIGHT}，实际 {strip.size}")
        canvas.paste(strip, (0, row.row * spec.CELL_HEIGHT))
    return canvas


def _assemble_from_cells(directory: Path) -> Image.Image:
    canvas = Image.new("RGBA", (spec.ATLAS_WIDTH, spec.ATLAS_HEIGHT), (0, 0, 0, 0))
    for row in spec.ROWS:
        for col in range(row.frames):
            path = directory / f"row-{row.row:02d}-col-{col:02d}.png"
            if not path.exists():
                raise SystemExit(f"缺少格文件: {path}")
            cell = Image.open(path).convert("RGBA")
            if cell.size != (spec.CELL_WIDTH, spec.CELL_HEIGHT):
                raise SystemExit(f"{path} 尺寸应为 {spec.CELL_WIDTH}x{spec.CELL_HEIGHT}，实际 {cell.size}")
            canvas.paste(cell, (col * spec.CELL_WIDTH, row.row * spec.CELL_HEIGHT))
    return canvas


def load_source(source: Path) -> Image.Image:
    if source.is_file():
        return Image.open(source).convert("RGBA")
    if (source / "rows").is_dir():
        return _assemble_from_rows(source / "rows")
    if (source / "cells").is_dir():
        return _assemble_from_cells(source / "cells")
    raise SystemExit(f"无法识别的素材目录: {source}")


def build_hitboxes(atlas: Image.Image) -> dict:
    """按格取 alpha 包络，向内收 2px 作为点击热区。"""
    cells: dict[str, list[int]] = {}
    for row in spec.ROWS:
        for col in range(row.frames):
            left = col * spec.CELL_WIDTH
            top = row.row * spec.CELL_HEIGHT
            cell = atlas.crop((left, top, left + spec.CELL_WIDTH, top + spec.CELL_HEIGHT))
            box = cell.getchannel("A").point(
                lambda value: 255 if value > spec.ALPHA_THRESHOLD else 0
            ).getbbox()
            if box is None:
                continue
            x1, y1, x2, y2 = box
            inset = 2
            cells[f"{row.row}-{col}"] = [
                min(x1 + inset, spec.CELL_WIDTH - 1),
                min(y1 + inset, spec.CELL_HEIGHT - 1),
                max(x2 - inset, x1 + inset + 1),
                max(y2 - inset, y1 + inset + 1),
            ]
    return {"cellWidth": spec.CELL_WIDTH, "cellHeight": spec.CELL_HEIGHT, "cells": cells}


def build_contact_sheet(atlas: Image.Image, scale: int = 4) -> Image.Image:
    """缩略总览：每行一列展示首帧，便于人工验收行序。"""
    thumb_w = spec.CELL_WIDTH // scale
    thumb_h = spec.CELL_HEIGHT // scale
    sheet = Image.new("RGBA", (thumb_w * max(r.frames for r in spec.ROWS), thumb_h * len(spec.ROWS)),
                      (24, 24, 28, 255))
    for row in spec.ROWS:
        for col in range(row.frames):
            cell = atlas.crop((col * spec.CELL_WIDTH, row.row * spec.CELL_HEIGHT,
                               (col + 1) * spec.CELL_WIDTH, (row.row + 1) * spec.CELL_HEIGHT))
            sheet.paste(cell.resize((thumb_w, thumb_h), Image.LANCZOS), (col * thumb_w, row.row * thumb_h))
    ImageDraw.Draw(sheet).rectangle((0, 0, sheet.width - 1, sheet.height - 1), outline=(80, 80, 90, 255))
    return sheet


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args(argv[1:])

    source = Path(args.source)
    out = Path(args.out)
    atlas = load_source(source)

    report = verify_atlas(atlas)
    if not report["ok"]:
        sys.stdout.write(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        return 1

    out.mkdir(parents=True, exist_ok=True)
    atlas.save(out / "spritesheet.png", format="PNG")

    codex_dir = out / "codex"
    codex_dir.mkdir(exist_ok=True)
    atlas.crop((0, 0, spec.ATLAS_WIDTH, spec.CODEX_HEIGHT)).save(
        codex_dir / "spritesheet.png", format="PNG"
    )
    (codex_dir / "pet.json").write_text(
        json.dumps({
            "id": "quin",
            "displayName": "Quin",
            "description": "A plush mecha companion for Quin Work.",
            "spriteVersionNumber": 2,
            "spritesheetPath": "spritesheet.png",
        }, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    (out / "quin-pet.json").write_text(
        json.dumps({
            "cellWidth": spec.CELL_WIDTH,
            "cellHeight": spec.CELL_HEIGHT,
            "columns": spec.COLUMNS,
            "rows": [
                {
                    "row": row.row,
                    "key": row.key,
                    "frames": row.frames,
                    "durationsMs": list(row.durations_ms),
                    "loop": row.loop,
                    "static": row.static,
                }
                for row in spec.ROWS
            ],
            "lookDegrees": list(spec.LOOK_DEGREES),
        }, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    (out / "atlas-hitboxes.json").write_text(
        json.dumps(build_hitboxes(atlas), separators=(",", ":")), encoding="utf-8"
    )
    build_contact_sheet(atlas).save(out / "contact-sheet.png", format="PNG")

    sys.stdout.write(json.dumps({"ok": True, "out": str(out)}, ensure_ascii=False) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
```

- [ ] **Step 4: 运行测试确认通过**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/petAtlasBuild.test.ts
```
Expected: `# pass 1`

---

## Task 5: shared TS 契约与状态映射

**Files:**
- Create: `packages/shared/src/desktop-pet-atlas.ts`
- Modify: `packages/shared/src/index.ts`（在 `export * from "./desktop-pet.js";` 后追加一行）
- Test: `packages/shared/test/desktop-pet-atlas.test.ts`

**Interfaces:**
- Produces:
  - `PET_ATLAS_CELL_WIDTH = 192`、`PET_ATLAS_CELL_HEIGHT = 208`、`PET_ATLAS_COLUMNS = 8`、`PET_ATLAS_QUIN_ROWS = 12`、`PET_ATLAS_CODEX_ROWS = 11`
  - `type PetAtlasRowKey`、`interface PetAtlasRowSpec`、`PET_ATLAS_ROWS: readonly PetAtlasRowSpec[]`
  - `resolveLookCell(dx: number, dy: number, deadzonePx?: number): { row: number; col: number } | null`
  - `type PetLifecycle`、`interface PetLifecycleFacts`、`resolvePetLifecycle(facts): PetLifecycle`
  - `atlasRowForKey(key: PetAtlasRowKey): PetAtlasRowSpec`

- [ ] **Step 1: 写失败测试**

```ts
// packages/shared/test/desktop-pet-atlas.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  ATLAS_ROWS,
  resolveLookCell,
  resolvePetLifecycle,
} from "../src/desktop-pet-atlas.js";

test("行序与 Codex v2 契约一致，第 12 行为 sleeping", () => {
  assert.deepEqual(
    ATLAS_ROWS.map((row) => row.key),
    [
      "idle", "running-right", "running-left", "waving", "jumping",
      "failed", "waiting", "running", "review", "look-000", "look-180", "sleeping",
    ],
  );
  assert.equal(ATLAS_ROWS[11]?.frames, 8);
});

test("每行帧数与时长表长度一致", () => {
  for (const row of ATLAS_ROWS) {
    assert.equal(row.durationsMs.length, row.frames, row.key);
  }
});

test("视线方向按 22.5 度分档，0 度为正上方", () => {
  assert.deepEqual(resolveLookCell(0, -100), { row: 9, col: 0 });
  assert.deepEqual(resolveLookCell(100, 0), { row: 9, col: 4 });
  assert.deepEqual(resolveLookCell(0, 100), { row: 10, col: 0 });
  assert.deepEqual(resolveLookCell(-100, 0), { row: 10, col: 4 });
  assert.deepEqual(resolveLookCell(-38, -92), { row: 10, col: 7 });
});

test("死区与非法输入回落到正面", () => {
  assert.equal(resolveLookCell(0, 0), null);
  assert.equal(resolveLookCell(10, 10), null);
  assert.equal(resolveLookCell(Number.NaN, 10), null);
});

test("生命周期优先级：等待 > 运行 > 失败 > 庆祝 > 挥手 > 走动 > 睡眠 > 空闲", () => {
  const base = {
    attentionCount: 0,
    runningCount: 0,
    justCompleted: false,
    justFailed: false,
    userInteracted: false,
    taskJustStarted: false,
    walkingDirection: null,
    sleeping: false,
  } as const;
  assert.equal(resolvePetLifecycle({ ...base, attentionCount: 1, runningCount: 2 }), "waiting");
  assert.equal(resolvePetLifecycle({ ...base, runningCount: 2, justFailed: true }), "running");
  assert.equal(resolvePetLifecycle({ ...base, runningCount: 1, taskJustStarted: true }), "review");
  assert.equal(resolvePetLifecycle({ ...base, justFailed: true, sleeping: true }), "failed");
  assert.equal(resolvePetLifecycle({ ...base, justCompleted: true }), "jumping");
  assert.equal(resolvePetLifecycle({ ...base, userInteracted: true }), "waving");
  assert.equal(resolvePetLifecycle({ ...base, walkingDirection: "left" }), "walking");
  assert.equal(resolvePetLifecycle({ ...base, sleeping: true }), "sleeping");
  assert.equal(resolvePetLifecycle(base), "idle");
});
```

- [ ] **Step 2: 运行测试确认失败**

Run:
```bash
cd packages/shared && node ../../scripts/run-node-tests.mjs test/desktop-pet-atlas.test.ts
```
Expected: FAIL，`Cannot find module '../src/desktop-pet-atlas.js'`

- [ ] **Step 3: 写实现**

```ts
// packages/shared/src/desktop-pet-atlas.ts
/**
 * Codex v2 图集契约（TS 侧唯一真相）。
 *
 * 必须与 scripts/pet_atlas_spec.py 保持一致：
 * 前者供渲染层运行时使用，后者供构建期校验/生成使用。
 */

export const PET_ATLAS_CELL_WIDTH = 192;
export const PET_ATLAS_CELL_HEIGHT = 208;
export const PET_ATLAS_COLUMNS = 8;
/** Quin 主图集行数：契约 11 行 + 扩展 sleeping。 */
export const PET_ATLAS_QUIN_ROWS = 12;
/** Codex 派生包行数。 */
export const PET_ATLAS_CODEX_ROWS = 11;
export const PET_ATLAS_WIDTH = PET_ATLAS_CELL_WIDTH * PET_ATLAS_COLUMNS; // 1536
export const PET_ATLAS_HEIGHT = PET_ATLAS_CELL_HEIGHT * PET_ATLAS_QUIN_ROWS; // 2496
export const PET_ATLAS_CODEX_HEIGHT = PET_ATLAS_CELL_HEIGHT * PET_ATLAS_CODEX_ROWS; // 2288

/** 视线死区半径（单元格像素）：光标离宠物中心过近时回落到正面 idle。 */
export const PET_LOOK_DEADZONE_PX = 30;
/** 注视最近的区域（窗口内）用的角度分档。 */
export const PET_LOOK_STEP_DEGREES = 22.5;

export type PetAtlasRowKey =
  | "idle"
  | "running-right"
  | "running-left"
  | "waving"
  | "jumping"
  | "failed"
  | "waiting"
  | "running"
  | "review"
  | "look-000"
  | "look-180"
  | "sleeping";

export interface PetAtlasRowSpec {
  readonly row: number;
  readonly key: PetAtlasRowKey;
  readonly frames: number;
  /** 每帧停留时长，长度等于 frames；static 行为空节奏（全 0）。 */
  readonly durationsMs: readonly number[];
  readonly loop: boolean;
  /** 静态行：列由视线角度决定，不自动播放。 */
  readonly static: boolean;
}

const repeat = (value: number, count: number): number[] => Array.from({ length: count }, () => value);

export const ATLAS_ROWS: readonly PetAtlasRowSpec[] = [
  { row: 0, key: "idle", frames: 6, durationsMs: [280, 110, 110, 140, 140, 320], loop: true, static: false },
  { row: 1, key: "running-right", frames: 8, durationsMs: [...repeat(120, 7), 220], loop: true, static: false },
  { row: 2, key: "running-left", frames: 8, durationsMs: [...repeat(120, 7), 220], loop: true, static: false },
  { row: 3, key: "waving", frames: 4, durationsMs: [140, 140, 140, 280], loop: false, static: false },
  { row: 4, key: "jumping", frames: 5, durationsMs: [140, 140, 140, 140, 280], loop: false, static: false },
  { row: 5, key: "failed", frames: 8, durationsMs: [...repeat(140, 7), 240], loop: false, static: false },
  { row: 6, key: "waiting", frames: 6, durationsMs: [...repeat(150, 5), 260], loop: true, static: false },
  { row: 7, key: "running", frames: 6, durationsMs: [...repeat(120, 5), 220], loop: true, static: false },
  { row: 8, key: "review", frames: 6, durationsMs: [...repeat(150, 5), 280], loop: true, static: false },
  { row: 9, key: "look-000", frames: 8, durationsMs: repeat(0, 8), loop: false, static: true },
  { row: 10, key: "look-180", frames: 8, durationsMs: repeat(0, 8), loop: false, static: true },
  { row: 11, key: "sleeping", frames: 8, durationsMs: [...repeat(300, 7), 420], loop: true, static: false },
];

const ROW_BY_KEY = new Map<PetAtlasRowKey, PetAtlasRowSpec>(
  ATLAS_ROWS.map((row) => [row.key, row]),
);

export function atlasRowForKey(key: PetAtlasRowKey): PetAtlasRowSpec {
  const row = ROW_BY_KEY.get(key);
  if (!row) throw new Error(`unknown atlas row: ${key}`);
  return row;
}

/**
 * 把「光标相对宠物单元格中心的偏移」换算为视线格。
 *
 * 屏幕坐标 y 向下为正；契约规定 000° 指向正上方，因此以 (dx, -dy) 求角。
 * 距离小于 deadzonePx 视为没有方向向量，回落到正面 idle（返回 null）。
 */
export function resolveLookCell(
  dx: number,
  dy: number,
  deadzonePx = PET_LOOK_DEADZONE_PX,
): { row: number; col: number } | null {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  if (Math.hypot(dx, dy) < deadzonePx) return null;
  const angle = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const normalized = (angle + 360) % 360;
  const index = Math.round(normalized / PET_LOOK_STEP_DEGREES) % 16;
  return { row: index < 8 ? 9 : 10, col: index % 8 };
}

export type PetLifecycle =
  | "idle"
  | "waiting"
  | "running"
  | "review"
  | "failed"
  | "jumping"
  | "waving"
  | "walking"
  | "sleeping";

export interface PetLifecycleFacts {
  /** 需要用户处理的会话数（权限/提问）。 */
  attentionCount: number;
  /** 正在运行的会话数。 */
  runningCount: number;
  /** 完成边沿（completionToken 递增）。 */
  justCompleted: boolean;
  /** 错误边沿（本帧内出现 error 会话）。 */
  justFailed: boolean;
  /** 用户刚刚点了宠物。 */
  userInteracted: boolean;
  /** 任务刚起步，先播一轮 review。 */
  taskJustStarted: boolean;
  /** 走动方向；null 表示不处于走动状态。 */
  walkingDirection: "left" | "right" | null;
  /** 是否处于入睡状态。 */
  sleeping: boolean;
}

/** 高优先级状态覆盖低优先级状态，顺序不可调整（有单测守护）。 */
export function resolvePetLifecycle(facts: PetLifecycleFacts): PetLifecycle {
  if (facts.attentionCount > 0) return "waiting";
  if (facts.runningCount > 0) return facts.taskJustStarted ? "review" : "running";
  if (facts.justFailed) return "failed";
  if (facts.justCompleted) return "jumping";
  if (facts.userInteracted) return "waving";
  if (facts.walkingDirection) return "walking";
  if (facts.sleeping) return "sleeping";
  return "idle";
}
```

- [ ] **Step 4: 导出模块**

在 `packages/shared/src/index.ts` 的 `export * from "./desktop-pet.js";` 下一行追加：

```ts
export * from "./desktop-pet-atlas.js";
```

- [ ] **Step 5: 运行测试确认通过**

Run:
```bash
cd packages/shared && node ../../scripts/run-node-tests.mjs test/desktop-pet-atlas.test.ts
```
Expected: `# pass 5`

---

## Task 6: 渲染层帧调度纯函数

**Files:**
- Create: `packages/desktop/src/renderer/src/desktop-pet/petAtlas.ts`
- Test: `packages/desktop/test/petAtlasTiming.test.ts`

**Interfaces:**
- Consumes: `@quin/shared` 的 `PetAtlasRowSpec`、`PET_ATLAS_CELL_WIDTH/HEIGHT`。
- Produces:
  - `frameIndexAt(row: PetAtlasRowSpec, elapsedMs: number): number`
  - `atlasBackgroundStyle(row: number, col: number, displayWidth: number): { backgroundSize: string; backgroundPosition: string }`
  - `ATLAS_IMAGE_PATH = "./desktop-pet/atlas/spritesheet.png"`

- [ ] **Step 1: 写失败测试**

```ts
// packages/desktop/test/petAtlasTiming.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { atlasRowForKey } from "@quin/shared";
import { atlasBackgroundStyle, frameIndexAt } from "../src/renderer/src/desktop-pet/petAtlas.js";

test("按逐帧时长累加定位当前帧", () => {
  const idle = atlasRowForKey("idle");
  assert.equal(frameIndexAt(idle, 0), 0);
  assert.equal(frameIndexAt(idle, 279), 0);
  assert.equal(frameIndexAt(idle, 280), 1);
  assert.equal(frameIndexAt(idle, 390), 2);
  assert.equal(frameIndexAt(idle, 1000), 5);
});

test("循环行动画在总时长后回卷", () => {
  const idle = atlasRowForKey("idle");
  const total = idle.durationsMs.reduce((sum, value) => sum + value, 0);
  assert.equal(frameIndexAt(idle, total), 0);
  assert.equal(frameIndexAt(idle, total + 280), 1);
});

test("非循环行封顶在末帧", () => {
  const wave = atlasRowForKey("waving");
  assert.equal(frameIndexAt(wave, 10_000), wave.frames - 1);
});

test("静态行恒为第 0 帧", () => {
  assert.equal(frameIndexAt(atlasRowForKey("look-000"), 12_345), 0);
});

test("背景定位按单元格像素与缩放换算", () => {
  const style = atlasBackgroundStyle(3, 2, 144);
  const ratio = 144 / 192;
  assert.equal(style.backgroundSize, `${1536 * ratio}px ${2496 * ratio}px`);
  assert.equal(style.backgroundPosition, `-${2 * 192 * ratio}px -${3 * 208 * ratio}px`);
});
```

- [ ] **Step 2: 运行测试确认失败**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/petAtlasTiming.test.ts
```
Expected: FAIL，`Cannot find module .../petAtlas.js`

- [ ] **Step 3: 写实现**

```ts
// packages/desktop/src/renderer/src/desktop-pet/petAtlas.ts
import {
  PET_ATLAS_CELL_HEIGHT,
  PET_ATLAS_CELL_WIDTH,
  PET_ATLAS_HEIGHT,
  PET_ATLAS_WIDTH,
  type PetAtlasRowSpec,
} from "@quin/shared";

/** 图集在渲染页中的资源路径（public/desktop-pet/atlas 下）。 */
export const ATLAS_IMAGE_PATH = "./desktop-pet/atlas/spritesheet.png";

/**
 * 按逐帧时长累加求当前帧。
 * 循环行对总时长取模；非循环行封顶在末帧；静态行恒为 0。
 */
export function frameIndexAt(row: PetAtlasRowSpec, elapsedMs: number): number {
  if (row.static || row.frames <= 0) return 0;
  const total = row.durationsMs.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return 0;
  const time = row.loop ? Math.max(0, elapsedMs) % total : Math.min(Math.max(0, elapsedMs), total);
  let acc = 0;
  for (let index = 0; index < row.frames; index += 1) {
    acc += row.durationsMs[index] ?? 0;
    if (time < acc) return index;
  }
  return row.frames - 1;
}

/**
 * 生成切帧用的 background 样式。
 *
 * displayWidth 是单元格在屏幕上的显示宽度；图集整体按同一比例缩放，
 * 因此背景尺寸与偏移都要乘以该比例，避免 1px 累积错位。
 */
export function atlasBackgroundStyle(
  row: number,
  col: number,
  displayWidth: number,
): { backgroundSize: string; backgroundPosition: string } {
  const ratio = displayWidth / PET_ATLAS_CELL_WIDTH;
  return {
    backgroundSize: `${PET_ATLAS_WIDTH * ratio}px ${PET_ATLAS_HEIGHT * ratio}px`,
    backgroundPosition: `-${col * PET_ATLAS_CELL_WIDTH * ratio}px -${row * PET_ATLAS_CELL_HEIGHT * ratio}px`,
  };
}
```

- [ ] **Step 4: 运行测试确认通过**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/petAtlasTiming.test.ts
```
Expected: `# pass 5`

## Task 7: 状态机改用图集行键

**Files:**
- Modify: `packages/desktop/src/renderer/src/desktop-pet/usePetStateMachine.ts`
- Test: `packages/desktop/test/desktopPetStateMachine.test.ts`

**Interfaces:**
- Consumes: `atlasRowForKey`、`type PetAtlasRowKey`（来自 `@quin/shared`）。
- Produces: `PetStateMachineHandlers.onPlay(row: PetAtlasRowKey): Promise<void>`；`PetStateMachine.requestWalk(direction: "left" | "right"): void`。reducer 的状态字段与事件名**保持不变**，避免连带修改单测。

- [ ] **Step 1: 更新既有测试的动画断言**

打开 `packages/desktop/test/desktopPetStateMachine.test.ts`，把所有对 `onPlay` 参数的断言改成新行键。典型改法：

```ts
// 旧
assert.deepEqual(played, ["gift-intro", "idle-intro", "idle-standing"]);
// 新
assert.deepEqual(played, ["jumping", "waving", "idle"]);
```

全文件替换规则：`gift-intro → jumping`、`idle-intro → waving`、`task-start → review`、`task-loop → running`、`task-end → review`、`celebrate → jumping`、`sleep-start/sleep-loop → sleeping`、`sleep-end → idle`、`idle-standing/idle-walking → idle / running-left / running-right`。

- [ ] **Step 2: 运行测试确认失败**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetStateMachine.test.ts
```
Expected: FAIL，断言里出现旧键（`gift-intro` 等）

- [ ] **Step 3: 替换导入与类型**

`usePetStateMachine.ts` 第 1 行：

```ts
// 旧
import { PET_ANIMATIONS, type PetAnimationKey } from "./petAnimations.js";
// 新
import { atlasRowForKey, type PetAtlasRowKey } from "@quin/shared";
```

`PetStateMachineHandlers.onPlay`：

```ts
// 旧
onPlay: (animation: PetAnimationKey) => Promise<void>;
// 新
onPlay: (row: PetAtlasRowKey) => Promise<void>;
```

- [ ] **Step 4: 统一时长查询**

在 `const WALK_DURATION_MS = 10_000;` 下方新增：

```ts
/** 行的完整播放时长（毫秒）；循环行即一轮周期。 */
const rowDurationMs = (key: PetAtlasRowKey): number =>
  atlasRowForKey(key).durationsMs.reduce((sum, value) => sum + value, 0);
```

`playAndWait` 内：

```ts
// 旧
const playAndWait = async (key: PetAnimationKey, gen: number): Promise<boolean> => {
  ...
  return wait(PET_ANIMATIONS[key].durationMs, gen);
};
// 新
const playAndWait = async (key: PetAtlasRowKey, gen: number): Promise<boolean> => {
  ...
  return wait(rowDurationMs(key), gen);
};
```

`firePlay` 参数类型改为 `PetAtlasRowKey`。

- [ ] **Step 5: 逐序列替换动画键**

`runIntro`：

```ts
// 旧
await handlers.onPlay("gift-intro");
...
if (!(await wait(PET_ANIMATIONS["gift-intro"].durationMs, gen))) return;
...
if (!(await playAndWait("idle-intro", gen))) return;
...
await handlers.onPlay("idle-standing");
// 新
await handlers.onPlay("jumping");
...
if (!(await wait(rowDurationMs("jumping"), gen))) return;
...
if (!(await playAndWait("waving", gen))) return;
...
await handlers.onPlay("idle");
```

`runTaskSequence`：

```ts
// 旧：task-start / task-loop / task-end / celebrate / idle-standing
// 新：
setState({ ...state, taskPhase: "start", taskEndRequested: false });
if (!(await playAndWait("review", gen))) return;          // 先读一遍需求
setState({ ...state, taskPhase: "loop", loopCompleted: false });
await handlers.onPlay("running");                          // 工作中
...
if (!(await wait(rowDurationMs("running"), gen))) return;  // 两处等待都要改
...
if (!(await playAndWait("review", gen))) return;           // 收尾
...
if (!(await playAndWait("jumping", gen))) return;          // 完成庆祝
...
await handlers.onPlay("idle");
```

`runSleepSequence`：

```ts
// 旧：sleep-start / sleep-loop / sleep-end
// 新：入睡与循环都用 sleeping，收尾回 idle
if (!(await playAndWait("sleeping", gen))) return;
...
await handlers.onPlay("sleeping");
...
while (generation === gen && !state.wakePending) {
  if (!(await wait(rowDurationMs("sleeping"), gen))) return;
}
...
if (!(await playAndWait("idle", gen))) return;
```

`sleep` 分支里 `setState({ ...state, sleepPhase: "end", ... })` 之前的 `playAndWait("sleep-end")` 整段替换为上面最后一行。

`settleAfterSleep` 与 `boot` 里的 `firePlay("idle-standing")` 全部改为 `firePlay("idle")`。

`requestWalk` 改为接收方向：

```ts
// 旧
requestWalk() { ... firePlay("idle-walking"); ... firePlay("idle-standing"); }
// 新
requestWalk(direction: "left" | "right") {
  ...
  firePlay(direction === "left" ? "running-left" : "running-right");
  void wait(WALK_DURATION_MS, gen).then((ok) => {
    if (!ok || disposed) return;
    setState({ ...state, idlePhase: "standing" });
    bridge.walkEnded(gen);
    firePlay("idle");
  });
},
```

`PetStateMachine` 接口同步：

```ts
requestWalk(direction: "left" | "right"): void;
```

`interact()` 中的 `firePlay("idle-standing")` 改为 `firePlay("idle")`。

- [ ] **Step 6: 运行测试确认通过**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetStateMachine.test.ts
```
Expected: 全部通过

---

## Task 8: 图集播放器与舞台接入

**Files:**
- Create: `packages/desktop/src/renderer/src/desktop-pet/PetAtlasPlayer.tsx`
- Modify: `packages/desktop/src/renderer/src/desktop-pet/PetStage.tsx`
- Delete（Task 8 内完成）: `packages/desktop/src/renderer/src/desktop-pet/petAnimations.ts`

**Interfaces:**
- Consumes: `PetAtlasRowSpec`、`atlasRowForKey`、`frameIndexAt`、`atlasBackgroundStyle`。
- Produces: `<PetAtlasPlayer row={spec} lookCol={number | null} displayWidth={number} reducedMotion={boolean} />`。

- [ ] **Step 1: 写播放器组件**

```tsx
// packages/desktop/src/renderer/src/desktop-pet/PetAtlasPlayer.tsx
import { useEffect, useRef, useState } from "react";
import {
  PET_ATLAS_CELL_HEIGHT,
  PET_ATLAS_CELL_WIDTH,
  type PetAtlasRowSpec,
} from "@quin/shared";
import { ATLAS_IMAGE_PATH, atlasBackgroundStyle, frameIndexAt } from "./petAtlas.js";

interface PetAtlasPlayerProps {
  row: PetAtlasRowSpec;
  /** 静态行（视线）使用的列；null 表示正面。 */
  lookCol: number | null;
  /** 单元格显示宽度，高度按 192:208 等比换算。 */
  displayWidth: number;
  reducedMotion: boolean;
  /** 图集加载失败回调；由舞台转成 assetError 触发本次会话停用。 */
  onAssetError: () => void;
}

/**
 * 图集切帧播放器。
 *
 * 用 background-position 播放静态图集：相比逐帧解码 WebP，
 * 没有帧解码与 DWM 合成残影，CPU 占用也更低。
 */
export function PetAtlasPlayer({
  row,
  lookCol,
  displayWidth,
  reducedMotion,
  onAssetError,
}: PetAtlasPlayerProps) {
  const [frame, setFrame] = useState(0);
  const startedAtRef = useRef(0);
  const frameRef = useRef(0);

  // 预加载一次图集，失败时立刻上报，避免窗口里留下一块空白。
  useEffect(() => {
    const image = new Image();
    image.onerror = () => onAssetError();
    image.src = ATLAS_IMAGE_PATH;
    return () => {
      image.onerror = null;
    };
  }, [onAssetError]);

  useEffect(() => {
    // 换行时重置计时，避免沿用上一行的 phase 造成跳帧。
    startedAtRef.current = performance.now();
    frameRef.current = 0;
    setFrame(0);
    if (reducedMotion || row.static) return;
    let handle = 0;
    const tick = (now: number) => {
      const next = frameIndexAt(row, now - startedAtRef.current);
      if (next !== frameRef.current) {
        frameRef.current = next;
        setFrame(next);
      }
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [row, reducedMotion]);

  const col = row.static ? (lookCol ?? 0) : frame;
  const displayHeight = Math.round((displayWidth * PET_ATLAS_CELL_HEIGHT) / PET_ATLAS_CELL_WIDTH);

  return (
    <div
      aria-hidden="true"
      style={{
        width: displayWidth,
        height: displayHeight,
        backgroundImage: `url(${ATLAS_IMAGE_PATH})`,
        backgroundRepeat: "no-repeat",
        pointerEvents: "none",
        ...atlasBackgroundStyle(row.row, col, displayWidth),
      }}
    />
  );
}
```

- [ ] **Step 2: 重写 PetStage 的渲染部分**

保留 `PetStage` 中的状态机创建、空闲计时、订阅逻辑，替换以下内容：

```tsx
// 删除这些导入
import {
  PET_ANIMATIONS,
  imageReady,
  type PetAnimationKey,
  type PetAnimationMeta,
} from "./petAnimations.js";
// 改为
import { atlasRowForKey, type PetAtlasRowKey } from "@quin/shared";
import { PetAtlasPlayer } from "./PetAtlasPlayer.js";
```

`useState` 与 play：

```tsx
const [rowKey, setRowKey] = useState<PetAtlasRowKey>("idle");

const play = async (key: PetAtlasRowKey) => {
  // 图集是单张静态图，切换行不再需要解码等待；保留函数签名让状态机顺序不变。
  if (!active) return;
  setRowKey(key);
};
```

删除 `playRequestRef`、`imageReady` 调用、`window.desktopPet.hitTestFrame(...)` 与 `requestRedraw()` 调用（改由 Task 10 的 `hitTestCell` 承担）。

`useEffect` 中按行上报热区：

```tsx
useEffect(() => {
  const spec = atlasRowForKey(rowKey);
  // 播放器内部按帧推进，热区按「行进/列」逐帧上报由播放器回调完成；
  // 这里先上报行首帧，保证切换行时热区立刻生效。
  window.desktopPet.hitTestCell(spec.row, 0);
}, [rowKey, playToken]);
```

渲染：

```tsx
const spec = atlasRowForKey(rowKey);
const displayWidth = Math.round((window.innerWidth * 0.625 * 192) / 208);

return (
  <div
    style={{
      position: "relative",
      width: "100%",
      height: "100%",
      backgroundColor: "transparent",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transform: drag.dragging ? "scale(0.7)" : undefined,
      transition: "transform 120ms ease-out",
    }}
    onPointerDown={drag.onPointerDown}
    onPointerMove={drag.onPointerMove}
    onPointerUp={drag.onPointerUp}
    onPointerCancel={drag.onPointerCancel}
    onLostPointerCapture={drag.onLostPointerCapture}
    onContextMenu={drag.onContextMenu}
  >
    <PetAtlasPlayer
      row={spec}
      lookCol={null}
      displayWidth={displayWidth}
      reducedMotion={reducedMotion}
      onAssetError={() => window.desktopPet.assetError()}
    />
    <style>{`html,body,#root{width:100%;height:100%;margin:0;overflow:hidden;background:transparent}`}</style>
  </div>
);
```

删除 `PetCanvas`、`DecodedFrame`、`ImageDecoderLike`、`ImageDecoderConstructor`、`PET_VIEW_STYLE`、`CELEBRATE_TRANSFORM`、`PET_VIEW_RATIO` 等全部相关代码。

- [ ] **Step 3: 删除旧动画表**

```bash
rm packages/desktop/src/renderer/src/desktop-pet/petAnimations.ts
```

- [ ] **Step 4: 类型检查**

Run:
```bash
cd packages/desktop && npx tsc -p tsconfig.renderer.json --noEmit
```
Expected: 无报错。若报 `hitTestCell` 不存在，这是 Task 8 先于 Task 10 的顺序性依赖：本步骤可临时加 `// @ts-expect-error 由 Task 10 补齐 hitTestCell`，Task 10 Step 4 完成后**必须删除该注释并重跑本命令**。

- [ ] **Step 5: 手动验证占位图集可播放**

```bash
cd packages/desktop && python ../../scripts/placeholder_pet_atlas.py src/renderer/public/desktop-pet/atlas/spritesheet.png
```
启动 `pnpm dev`，确认宠物窗口出现占位色块并按 idle 节奏呼吸。

---

## Task 9: 几何层适配非正方形单元格

**Files:**
- Modify: `packages/desktop/src/main/desktopPet/desktopPetGeometry.ts`
- Test: `packages/desktop/test/desktopPetGeometry.test.ts`

**Interfaces:**
- Produces: `PetLayout` 新增 `cellWidth: number`、`cellOffsetX: number`；`PET_CELL_WIDTH=192`、`PET_CELL_HEIGHT=208`；`PET_VISIBLE_ENVELOPE` 改为 `{ left: 16, top: 8, right: 176, bottom: 194 }`。`resolveVisibleRect` / `resolveWindowShape` / `clampWindowPosition` 签名不变。

- [ ] **Step 1: 更新测试**

在 `desktopPetGeometry.test.ts` 中新增：

```ts
test("1080p 下单元格显示尺寸与窗口尺寸符合新比例", () => {
  const layout = resolvePetLayout(1080);
  assert.ok(layout.cellWidth > 0 && layout.cellWidth < 192);
  assert.equal(layout.windowSize, Math.round(layout.petSize * 1.6));
  assert.equal(layout.cellOffsetX, Math.round((layout.petSize - layout.cellWidth) / 2));
});

test("窗口形状包含单元格水平偏移", () => {
  const layout = resolvePetLayout(1080);
  const shape = resolveWindowShape(layout);
  assert.equal(shape[0]?.x, layout.padding + layout.cellOffsetX + Math.round(16 * layout.petScale));
});
```

- [ ] **Step 2: 运行测试确认失败**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetGeometry.test.ts
```
Expected: FAIL，`layout.cellWidth` 为 undefined

- [ ] **Step 3: 改实现**

`desktopPetGeometry.ts` 顶部常量替换：

```ts
// 旧
export const PET_SOURCE_SIZE = 128;
export const PET_VISIBLE_ENVELOPE = { left: 13, top: 11, right: 119, bottom: 126 } as const;
// 新
/** 图集单元格尺寸（源像素），与 @quin/shared 的 PET_ATLAS_CELL_* 一致。 */
export const PET_CELL_WIDTH = 192;
export const PET_CELL_HEIGHT = 208;
/** 角色在单元格内的可触达包络。 */
export const PET_VISIBLE_ENVELOPE = { left: 16, top: 8, right: 176, bottom: 194 } as const;
```

`PetLayout` 与 `resolvePetLayout` 替换：

```ts
export interface PetLayout {
  petScale: number;
  /** 单元格高度在屏幕上的显示尺寸（以此为准计算窗口）。 */
  petSize: number;
  /** 单元格宽度在屏幕上的显示尺寸。 */
  cellWidth: number;
  /** 单元格在 petSize 方形区域内的水平偏移（窗口是正方形，单元格偏高）。 */
  cellOffsetX: number;
  padding: number;
  windowSize: number;
}

/**
 * 按工作区高度解析宠物布局。
 * 1080p 下 scale≈0.78，单元格约 150×163；1440p 封顶 0.83，绝不无限放大。
 */
export function resolvePetLayout(workAreaHeight: number): PetLayout {
  const petScale = clamp((0.9 * workAreaHeight) / 1240, 0.6, 0.83);
  const petSize = Math.round(PET_CELL_HEIGHT * petScale);
  const cellWidth = Math.round(PET_CELL_WIDTH * petScale);
  const windowSize = Math.round(petSize * PET_WINDOW_RATIO);
  return {
    petScale,
    petSize,
    cellWidth,
    cellOffsetX: Math.round((petSize - cellWidth) / 2),
    padding: Math.round((windowSize - petSize) / 2),
    windowSize,
  };
}
```

`resolveVisibleRect` 与 `resolveEnvelopeOffsets` 的 `left` 加上 `layout.cellOffsetX`：

```ts
// resolveVisibleRect
x: win.x + layout.padding + layout.cellOffsetX + Math.round(envelope.left * layout.petScale),
// resolveEnvelopeOffsets
const left = layout.padding + layout.cellOffsetX + Math.round(envelope.left * layout.petScale);
```

`resolveWindowShape` 同步加上 `layout.cellOffsetX`。

- [ ] **Step 4: 运行测试确认通过**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetGeometry.test.ts
```
Expected: 全部通过

---

## Task 10: 热区改为按单元格查表

**Files:**
- Modify: `packages/desktop/src/main/desktopPet/desktopPetHitTest.ts`
- Modify: `packages/shared/src/desktop-pet.ts`（`FrameHitTest` 载荷类型注释）
- Modify: `packages/desktop/src/preload/desktopPet.ts`
- Modify: `packages/desktop/src/main/desktopPet/index.ts`
- Test: `packages/desktop/test/desktopPetHitTest.test.ts`

**Interfaces:**
- Produces: `createHitTestController` 选项去掉 `assetsDir`，改为 `hitboxesPath: string`；控制器方法 `updateCell(row: number, col: number): void`；`PET_FALLBACK_HIT_RECT = [16, 8, 176, 194]`；`cursorToSourcePoint` 的 layout 参数新增 `cellOffsetX: number`。

- [ ] **Step 1: 更新测试**

```ts
test("光标换算扣除单元格水平偏移", () => {
  const point = cursorToSourcePoint(
    { x: 1100, y: 800 },
    { x: 1000, y: 700 },
    { petScale: 1, padding: 40, cellOffsetX: 20 },
  );
  assert.equal(point.x, 40);
  assert.equal(point.y, 60);
});
```

并在原有 `shouldIgnoreMouse` 用例里把 `PET_FALLBACK_HIT_RECT` 期望值改为 `[16, 8, 176, 194]`。

- [ ] **Step 2: 运行测试确认失败**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetHitTest.test.ts
```
Expected: FAIL，`cellOffsetX` 未参与计算

- [ ] **Step 3: 改实现**

```ts
// desktopPetHitTest.ts 顶部
export const PET_FALLBACK_HIT_RECT: HitRect = [16, 8, 176, 194];
```

`cursorToSourcePoint`：

```ts
export function cursorToSourcePoint(
  cursor: { x: number; y: number },
  winOrigin: { x: number; y: number },
  layout: { petScale: number; padding: number; cellOffsetX: number },
): { x: number; y: number } {
  return {
    x: (cursor.x - winOrigin.x - layout.padding - layout.cellOffsetX) / layout.petScale,
    y: (cursor.y - winOrigin.y - layout.padding) / layout.petScale,
  };
}
```

`shouldIgnoreMouse` 删除 `animation` 与 celebrate 偏移参数，直接调用上面的换算。

控制器替换热区加载：

```ts
export interface HitTestControllerOptions {
  getWindow: () => BrowserWindow | null;
  getLayout: () => PetLayout;
  /** atlas-hitboxes.json 的绝对路径。 */
  hitboxesPath: string;
  logger: { warn: (...args: unknown[]) => void };
  /** 光标相对单元格中心的偏移（屏幕像素），供视线跟随使用。 */
  onCursorMoved?: (offset: { dx: number; dy: number } | null) => void;
}

export interface HitTestController {
  updateCell(row: number, col: number): void;
  setDragging(value: boolean): void;
  dispose(): void;
}
```

`createHitTestController` 内部：

```ts
type HitboxTable = { cellWidth: number; cellHeight: number; cells: Record<string, HitRect> };
let table: HitboxTable | null = null;
let currentRow = 0;
let currentCol = 0;

const loadHitboxes = (): HitboxTable | null => {
  if (table) return table;
  try {
    table = JSON.parse(readFileSync(options.hitboxesPath, "utf8")) as HitboxTable;
    return table;
  } catch (error) {
    options.logger.warn("[desktop-pet] hitboxes load failed", { error });
    return null;
  }
};

const currentRect = (): HitRect => {
  const loaded = loadHitboxes();
  if (!loaded) return PET_FALLBACK_HIT_RECT;
  return loaded.cells[`${currentRow}-${currentCol}`] ?? PET_FALLBACK_HIT_RECT;
};
```

轮询回调里计算并上报光标偏移：

```ts
const layout = options.getLayout();
const centerX = bounds.x + layout.padding + layout.cellOffsetX + layout.cellWidth / 2;
const centerY = bounds.y + layout.padding + layout.petSize / 2;
options.onCursorMoved?.({ dx: cursor.x - centerX, dy: cursor.y - centerY });
```

- [ ] **Step 4: 更新 preload 与 IPC**

`packages/shared/src/desktop-pet.ts`：`FrameHitTest` 通道注释改为「渲染层上报当前图集单元（row/col）」。

`preload/desktopPet.ts`：

```ts
// 旧
hitTestFrame: (animation: string, frameIndex: number) =>
  ipcRenderer.send(DesktopPetChannels.FrameHitTest, { animation, frameIndex }),
// 新
hitTestCell: (row: number, col: number) =>
  ipcRenderer.send(DesktopPetChannels.FrameHitTest, { row, col }),
```

`main/desktopPet/index.ts` 中 `createHitTestController({ ... })` 的 `assetsDir` 改为 `hitboxesPath: join(assetsDir, "atlas", "atlas-hitboxes.json")`（`assetsDir` 现为 `desktop-pet` 目录），并把 `updateFrame(animation, frameIndex)` 调用改为：

```ts
ipcMain.on(DesktopPetChannels.FrameHitTest, (_event, payload: { row?: number; col?: number }) => {
  if (typeof payload?.row !== "number" || typeof payload?.col !== "number") return;
  hitTestController?.updateCell(payload.row, payload.col);
});
```

- [ ] **Step 5: 运行测试**

Run:
```bash
cd packages/desktop && node ../../scripts/run-node-tests.mjs test/desktopPetHitTest.test.ts
```
Expected: 全部通过

---

## Task 11: 16 方向视线跟随

**Files:**
- Modify: `packages/shared/src/desktop-pet.ts`（新增 `LookDirection` 通道）
- Modify: `packages/desktop/src/preload/desktopPet.ts`
- Modify: `packages/desktop/src/main/desktopPet/index.ts`
- Create: `packages/desktop/src/renderer/src/desktop-pet/useLookDirection.ts`
- Modify: `packages/desktop/src/renderer/src/desktop-pet/PetStage.tsx`

**Interfaces:**
- Consumes: `resolveLookCell`（shared）、`onCursorMoved`（Task 10）。
- Produces: 通道 `quin:desktop-pet-look-direction`，载荷 `{ row: number; col: number } | null`；hook `useLookDirection(active: boolean): number | null`。

- [ ] **Step 1: 新增通道**

`packages/shared/src/desktop-pet.ts` 的 `DesktopPetChannels` 增加：

```ts
LookDirection: "quin:desktop-pet-look-direction",
```

- [ ] **Step 2: preload 暴露订阅**

```ts
onLookDirection: (callback: (cell: { row: number; col: number } | null) => void) =>
  subscribe(DesktopPetChannels.LookDirection, callback),
```

- [ ] **Step 3: 主进程节流下发**

在 `index.ts` 创建 hit-test 控制器处增加：

```ts
let lastLook: string | null = null;
const hitTestController = createHitTestController({
  ...,
  onCursorMoved: (offset) => {
    const cell = offset ? resolveLookCell(offset.dx, offset.dy) : null;
    const key = cell ? `${cell.row}-${cell.col}` : "none";
    // 只在档位变化时下发，50ms 轮询不会制造 IPC 洪水。
    if (key === lastLook) return;
    lastLook = key;
    petWindow?.webContents.send(DesktopPetChannels.LookDirection, cell);
  },
});
```

`resolveLookCell` 从 `@quin/shared` 导入。

- [ ] **Step 4: 渲染层 hook**

```ts
// packages/desktop/src/renderer/src/desktop-pet/useLookDirection.ts
import { useEffect, useState } from "react";

/**
 * 订阅主进程下发的视线格。
 * active 为 false（动作行播放中）时返回 null，回落到正面 idle。
 */
export function useLookDirection(active: boolean): number | null {
  const [col, setCol] = useState<number | null>(null);

  useEffect(() => {
    const off = window.desktopPet.onLookDirection((cell) => {
      setCol(cell ? cell.col : null);
    });
    return off;
  }, []);

  return active ? col : null;
}
```

- [ ] **Step 5: 舞台接入**

`PetStage.tsx`：

```tsx
const lookActive = rowKey === "idle" || rowKey === "waiting" || rowKey === "sleeping";
const lookCol = useLookDirection(lookActive);
...
<PetAtlasPlayer row={spec} lookCol={lookCol} displayWidth={displayWidth} reducedMotion={reducedMotion} />
```

- [ ] **Step 6: 手动验证**

启动 `pnpm dev`，让宠物处于 idle，移动鼠标绕宠物一圈，确认 16 个方向的瞳孔跟随，正前方死区回落到 idle 正面且不闪烁。

---

## Task 12: 接入正式图集并清理旧资源

**Files:**
- Delete: `packages/desktop/src/renderer/public/desktop-pet/assets/*.webp`
- Delete: `packages/desktop/src/renderer/public/desktop-pet/hitmaps/*.json`
- Delete: `scripts/generate-desktop-pet-hitmaps.py`
- Modify: 受影响的测试与文档

**Interfaces:**
- Consumes: Task 1–11 的全部产物 + 用户交付的 `assets/desktop-pet/source/`。

- [ ] **Step 1: 构建正式图集**

```bash
cd scripts && python build_pet_atlas.py \
  --source ../assets/desktop-pet/source \
  --out ../packages/desktop/src/renderer/public/desktop-pet/atlas
```
Expected: `{"ok": true, ...}`，且 `atlas/` 下出现 `spritesheet.png`、`pet.json`、`quin-pet.json`、`atlas-hitboxes.json`、`contact-sheet.png`、`codex/`

- [ ] **Step 2: 人工验收 contact sheet**

打开 `atlas/contact-sheet.png`，逐行核对：行序、锚点、`review` 双手平板、视线行身体一致。不合格则回到源图修正并重跑 Step 1。

- [ ] **Step 3: 删除旧资源**

```bash
rm -rf packages/desktop/src/renderer/public/desktop-pet/assets
rm -rf packages/desktop/src/renderer/public/desktop-pet/hitmaps
rm scripts/generate-desktop-pet-hitmaps.py
```

- [ ] **Step 4: 清理引用**

全量搜索并修复：

```bash
grep -rn "desktop-pet/assets\|desktop-pet/hitmaps\|petAnimations\|hitTestFrame\|PET_CELEBRATE_OFFSET_Y" packages scripts --include="*.ts" --include="*.tsx" --include="*.mjs"
```

预期命中：`PetStage.tsx`（Task 8 已处理）、`desktopPetHitTest.ts`（Task 10 已处理）、`TaskPopup.tsx` 的 `task-loading-sprite.webp`（改用纯 CSS 转圈或保留该单文件，二选一并在 PR 说明）。`TaskPopup` 若继续使用该 sprite，需要把 `task-loading-sprite.webp` 单独保留。

- [ ] **Step 5: 全量验证**

```bash
cd packages/shared && pnpm test
cd ../desktop && pnpm test
cd ../.. && pnpm lint
```
Expected: 全部通过（无 console.log、无未使用导出）

- [ ] **Step 6: 人工验收清单**

- 9 个标准行动作逐行播放无误，锚点不抖动；
- 任务开始/等待审批/完成/失败与动作、气泡严格同步；
- 跨显示器与混合 DPI 下热区准确；
- `prefers-reduced-motion` 下全部静止首帧；
- 右键菜单、气泡、设置开关行为与本计划前一致。

---

## 后续阶段（P3–P4，另立计划）

第一阶段的交付物是「可运行的图集桌宠」。以下内容在 P2 验收通过后单独出计划，不并入本文件：

| 阶段 | 内容 |
| --- | --- |
| P3 | 右键菜单扩到 6 项 + 动态高度（`ResizeObserver` 上报）+ 主题 token 化 |
| P3 | 气泡跟随宠物拖拽、指向尾巴、1.5s 完成态、主题 token 化 |
| P4 | 走动时窗口真实平移、引导编排（jumping→waving→idle）、zzz 睡眠气泡 |
| P4 | 设置页新增「允许宠物四处走动」开关、旧设置项文案更新 |

---

## 自查记录

- **规格覆盖**：图集契约（Task 1/5）、校验与构建（Task 3/4）、渲染（Task 6/8）、状态映射（Task 5/7）、热区（Task 10）、几何（Task 9）、视线（Task 5/11）、资源替换（Task 12）；菜单/气泡/走动编排按 spec §8–10 明确划入 P3–P4。
- **类型一致性**：`PetAtlasRowKey`（Task 5）→ `onPlay`（Task 7）→ `atlasRowForKey`（Task 8）命名一致；`cellOffsetX`（Task 9）→ `cursorToSourcePoint`（Task 10）→ 主进程中心点计算（Task 11）一致；`hitTestCell`（Task 8 调用、Task 10 实现）一致。
- **已知临时抑制**：Task 8 Step 4 允许 `@ts-expect-error` 占位，Task 10 完成后必须移除，已在步骤中注明。

# -*- coding: utf-8 -*-
"""按 docs/desktop-pet/atlas-prompt.md 的《自检清单》逐条核对交付物。"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

def _repo_root() -> Path:
    """向上查找含 scripts/pet_atlas_spec.py 的仓库根目录。"""
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "scripts" / "pet_atlas_spec.py").exists():
            return parent
    return here.parents[2]


ROOT = _repo_root()
sys.path.insert(0, str(ROOT / "scripts"))

import pet_atlas_spec as spec  # noqa: E402

# 校验目标目录：可用第一个参数指定，默认 assets/desktop-pet/source
SOURCE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / "assets" / "desktop-pet" / "source"
ATLAS = SOURCE / "atlas-source.png"
ROWS = SOURCE / "rows"

results: list[tuple[bool, str]] = []


def check(ok: bool, label: str, detail: str = "") -> None:
    results.append((ok, f"{label}{(' — ' + detail) if detail else ''}"))


def cell_of(image: Image.Image, row: int, col: int) -> Image.Image:
    return image.crop((col * spec.CELL_WIDTH, row * spec.CELL_HEIGHT,
                       (col + 1) * spec.CELL_WIDTH, (row + 1) * spec.CELL_HEIGHT))


def bbox(cell: Image.Image):
    return cell.getchannel("A").point(lambda v: 255 if v > spec.ALPHA_THRESHOLD else 0).getbbox()


image = Image.open(ATLAS)

# 1. 尺寸 1536×2496、8 列 12 行、无分隔线
check((image.width, image.height) == (spec.ATLAS_WIDTH, spec.ATLAS_HEIGHT),
      "1 尺寸 1536x2496", f"{image.width}x{image.height}")
check(image.mode == "RGBA" and not image.info.get("interlace", 0),
      "1 PNG-32 且非隔行", f"mode={image.mode} interlace={image.info.get('interlace', 0)}")
check(image.width == spec.CELL_WIDTH * spec.COLUMNS and image.height == spec.CELL_HEIGHT * spec.QUIN_ROWS,
      "1 网格 8 列 12 行")
check(image.getpixel((spec.CELL_WIDTH - 1, 0))[3] == 0, "1 无单元格分隔线")

# 2. 每格背景全透明，无阴影、无渐变、无地平面
opaque_bg = 0
for row in spec.ROWS:
    for col in range(spec.COLUMNS):
        cell = cell_of(image, row.row, col)
        arr = np.array(cell)
        box = bbox(cell)
        if box is None:
            continue
        mask = np.zeros(arr.shape[:2], dtype=bool)
        mask[box[1]:box[3], box[0]:box[2]] = True
        # 角色包围盒之外必须完全透明（无阴影、无渐变、无地平面）
        outside = arr[~mask]
        if outside.size and outside[:, 3].max() > spec.ALPHA_THRESHOLD:
            opaque_bg += 1
check(opaque_bg == 0, "2 每格背景全透明（无阴影/渐变/地平面）", f"异常格数={opaque_bg}")

# 3. 81 个使用格内容一致；15 个空格完全透明；每行从第 0 列连续占用
used = sum(r.frames for r in spec.ROWS)
check(used == 81, "3 使用格总数 = 81", f"{used}")
empty_used = []
bad_transparent = []
non_contiguous = []
for row in spec.ROWS:
    for col in range(spec.COLUMNS):
        cell = cell_of(image, row.row, col)
        box = bbox(cell)
        if col < row.frames:
            if box is None:
                empty_used.append((row.row, col))
        else:
            if box is not None:
                bad_transparent.append((row.row, col))
    # 连续占用检查
    occupied = [col for col in range(spec.COLUMNS) if bbox(cell_of(image, row.row, col))]
    if occupied != list(range(row.frames)):
        non_contiguous.append((row.row, occupied))
check(not empty_used, "3 使用格均有角色内容", str(empty_used[:5]))
check(not bad_transparent, "3 其余 15 格完全透明", str(bad_transparent[:5]))
check(not non_contiguous, "3 每行从第 0 列起连续占用", str(non_contiguous[:3]))

# 主体高度一致性（MD：站立主体高 168 ± 5 px，即 163..173）
heights = []
per_row_height = {}
for row in spec.ROWS:
    if row.row not in spec.ALIGNED_ROWS:
        continue
    row_heights = []
    for col in range(row.frames):
        box = bbox(cell_of(image, row.row, col))
        if box:
            row_heights.append(box[3] - box[1])
            heights.append(box[3] - box[1])
    per_row_height[row.row] = (min(row_heights), max(row_heights))
check(all(163 <= h <= 173 for h in heights), "3 对齐行主体高度在 168±5 内",
      f"min={min(heights)} max={max(heights)}")
check(max(heights) - min(heights) <= 5, "3 对齐行主体高度互相一致（≤5px）",
      f"min={min(heights)} max={max(heights)} per_row={per_row_height}")

# 4. review 行双手捧平板、低头专注
review = cell_of(image, 8, 0)
arr = np.array(review)
grey = (np.abs(arr[:, :, 0].astype(int) - arr[:, :, 2].astype(int)) < 14) & \
       (arr[:, :, 0] > 70) & (arr[:, :, 0] < 190) & (arr[:, :, 3] > 100)
check(grey.sum() >= 20, "4 review 行存在平板（灰蓝色小板）", f"灰色像素={int(grey.sum())}")

# 5. 视线行身体逐像素一致，只有瞳孔移动
idle = np.array(cell_of(image, 0, 0)).astype(int)
look_bad = []
for row in (9, 10):
    for col in range(8):
        arr = np.array(cell_of(image, row, col)).astype(int)
        diff = np.abs(arr - idle).max(axis=2)
        mask = diff > spec.ALPHA_THRESHOLD
        ys, xs = np.nonzero(mask)
        if len(ys) == 0:
            look_bad.append((row, col, "no-diff"))
            continue
        # 差异必须局限在头部面罩内（y < 110）
        if ys.max() > spec.LOOK_DIFF_MAX_Y:
            look_bad.append((row, col, f"diff y={ys.max()}"))
check(not look_bad, "5 视线行差异仅限头部瞳孔区域", str(look_bad[:5]))

# 6. 无文字、水印、编号、辅助线
# 交由人工核对；此处确认整图无半透明矩形条等辅助线结构
straight_lines = 0
for row in spec.ROWS:
    for col in range(spec.COLUMNS):
        cell = cell_of(image, row.row, col)
        arr = np.array(cell)
        alpha = arr[:, :, 3]
        rows_full = np.sum(alpha > spec.ALPHA_THRESHOLD, axis=1)
        cols_full = np.sum(alpha > spec.ALPHA_THRESHOLD, axis=0)
        if (rows_full == spec.CELL_WIDTH).sum() > 0 or (cols_full == spec.CELL_HEIGHT).sum() > 0:
            straight_lines += 1
check(straight_lines == 0, "6 无贯穿格子的辅助线/分隔线", f"{straight_lines}")

# 逐行交付文件
row_files_ok = all((ROWS / f"row-{r.row:02d}.png").exists() for r in spec.ROWS)
sizes_ok = all(Image.open(ROWS / f"row-{r.row:02d}.png").size == (spec.ATLAS_WIDTH, spec.CELL_HEIGHT)
               for r in spec.ROWS)
check(row_files_ok and sizes_ok, "交付 逐行 row-00..row-11 每张 1536x208")

failed = [m for ok, m in results if not ok]
for ok, msg in results:
    print(("PASS  " if ok else "FAIL  ") + msg)
print()
print(json.dumps({"passed": len(results) - len(failed), "failed": len(failed)}, ensure_ascii=False))
raise SystemExit(1 if failed else 0)

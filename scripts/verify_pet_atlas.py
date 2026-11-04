# scripts/verify_pet_atlas.py
"""校验 Codex v2 图集：尺寸、网格、透明、锚点、安全区、视线一致性。

输出 JSON 报告；存在问题以退出码 1 结束，供 CI 与 build 脚本调用。
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageChops

import pet_atlas_spec as spec


def _mask(cell: Image.Image) -> Image.Image:
    """按 alpha 阈值二值化，忽略低 alpha 噪点。"""
    return cell.getchannel("A").point(lambda v: 255 if v > spec.ALPHA_THRESHOLD else 0)


def _bbox(cell: Image.Image) -> tuple[int, int, int, int] | None:
    return _mask(cell).getbbox()


def _centroid_x(cell: Image.Image) -> float:
    """以原始 alpha（0–255）为权重返回水平质心。

    不再使用二值掩码：半透明光晕按其实际不透明度计入权重，避免光晕被
    当作满权重像素而掩盖主体偏移。按列切片后 sum 在 C 层完成，等价于
    逐像素加权平均。
    """
    alpha = cell.getchannel("A")
    width = alpha.width
    column = alpha.tobytes()
    weighted = 0
    total = 0
    for x in range(width):
        # 第 x 列共 208 个 alpha 值，直接求和即该列的权重
        weight = sum(column[x::width])
        weighted += x * weight
        total += weight
    return weighted / total if total else 0.0


def _is_transparent(cell: Image.Image) -> bool:
    return cell.getchannel("A").getbbox() is None


def _cell_atlas(image: Image.Image, row: int, col: int) -> Image.Image:
    left = col * spec.CELL_WIDTH
    top = row * spec.CELL_HEIGHT
    return image.crop((left, top, left + spec.CELL_WIDTH, top + spec.CELL_HEIGHT))


def _diff_ratio(a: Image.Image, b: Image.Image) -> tuple[float, int]:
    """返回差异像素占比与差异像素的最大 y，用于视线行一致性检查。

    优化：先比较原始字节，完全一致时直接返回，跳过逐像素计算（占位图集命中此路径）；
    不一致时用 ImageChops.difference 在 C 层求四通道绝对差，再按阈值合成掩码，
    与「逐像素比较任一通道差 > ALPHA_THRESHOLD」的判定语义一致。

    占比的分母取两帧可见区域的并集（而非整个单元格）：单元格大部分是透明留白，
    用整格面积会稀释差异，导致整体位移 20px 这类明显变形仍低于阈值。
    """
    a_rgba = a.convert("RGBA")
    b_rgba = b.convert("RGBA")
    if a_rgba.tobytes() == b_rgba.tobytes():
        return 0.0, -1

    diff_image = ImageChops.difference(a_rgba, b_rgba)
    combined: Image.Image | None = None
    for channel in range(4):
        channel_mask = diff_image.getchannel(channel).point(
            lambda value: 255 if value > spec.ALPHA_THRESHOLD else 0
        )
        combined = channel_mask if combined is None else ImageChops.lighter(combined, channel_mask)

    assert combined is not None  # RGBA 固定 4 通道，循环至少执行一次
    diff = combined.histogram()[255]
    box = combined.getbbox()
    if box is None:
        return 0.0, -1
    max_y = box[3] - 1

    visible_boxes = [
        visible for visible in (a_rgba.getchannel("A").getbbox(), b_rgba.getchannel("A").getbbox())
        if visible is not None
    ]
    if not visible_boxes:
        return 0.0, max_y
    union_left = min(visible[0] for visible in visible_boxes)
    union_top = min(visible[1] for visible in visible_boxes)
    union_right = max(visible[2] for visible in visible_boxes)
    union_bottom = max(visible[3] for visible in visible_boxes)
    area = (union_right - union_left) * (union_bottom - union_top)
    return (diff / area if area else 0.0), max_y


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
            # PIL getbbox 的 right/bottom 是 exclusive，换算成最后一个像素的下标
            right_inclusive = right - 1
            bottom_inclusive = bottom - 1
            safe_left, safe_top, safe_right, safe_bottom = spec.SAFE_BOX
            if (left < safe_left or top < safe_top or right_inclusive > safe_right
                    or bottom_inclusive > safe_bottom):
                errors.append({**where, "code": "safe-box",
                               "message": f"角色超出安全区 {spec.SAFE_BOX}，实际 bbox=({left},{top},{right_inclusive},{bottom_inclusive})"})

            if (left < spec.EDGE_MARGIN or top < spec.EDGE_MARGIN
                    or right_inclusive > spec.CELL_WIDTH - spec.EDGE_MARGIN
                    or bottom_inclusive > spec.CELL_HEIGHT - spec.EDGE_MARGIN):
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
                if row.row in spec.GROUNDED_ROWS and abs(bottom_inclusive - spec.FOOT_BASELINE_Y) > spec.BASELINE_TOLERANCE_PX:
                    errors.append({**where, "code": "anchor-baseline",
                                   "message": f"脚底基线 {bottom_inclusive}，应为 {spec.FOOT_BASELINE_Y}±{spec.BASELINE_TOLERANCE_PX}"})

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

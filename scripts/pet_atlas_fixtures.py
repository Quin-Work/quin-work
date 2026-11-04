# scripts/pet_atlas_fixtures.py
"""生成定点破坏的宠物图集变体，供 verify_pet_atlas.py 的负例测试使用。

每条 kind 对应一条校验规则；以占位图集为底，只改动必要单元格，
其余部分保持可通过校验，从而让报告的 code 可归因。

用法：python pet_atlas_fixtures.py <kind> <输出路径>
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw

import pet_atlas_spec as spec
from placeholder_pet_atlas import build_placeholder

#: 支持的破坏类型，与测试用例一一对应。
KINDS = (
    "shift-x",
    "lift",
    "shrink",
    "empty-cell",
    "dirty-unused",
    "outside-safe",
    "look-shift",
)

TRANSPARENT = (0, 0, 0, 0)


def _cell_box(row: int, col: int) -> tuple[int, int, int, int]:
    left = col * spec.CELL_WIDTH
    top = row * spec.CELL_HEIGHT
    return left, top, left + spec.CELL_WIDTH, top + spec.CELL_HEIGHT


def _load_cell(image: Image.Image, row: int, col: int) -> tuple[Image.Image, tuple[int, int, int, int]]:
    """裁出单元格及内容的 alpha 包围盒（exclusive 语义，与 getbbox 一致）。"""
    cell = image.crop(_cell_box(row, col))
    box = cell.getchannel("A").getbbox()
    if box is None:
        raise ValueError(f"row {row} col {col} 为空，无法做相对位移")
    return cell, box


def _replace_cell(image: Image.Image, row: int, col: int, cell: Image.Image) -> None:
    left, top, _, _ = _cell_box(row, col)
    image.paste(cell, (left, top))


def _clear_cell(cell: Image.Image) -> None:
    cell.paste(TRANSPARENT, (0, 0, cell.width, cell.height))


def _move_content(image: Image.Image, row: int, col: int, dx: int = 0, dy: int = 0,
                  left: int | None = None) -> None:
    """把单元格内容整体平移到新位置，原位置清空。"""
    cell, box = _load_cell(image, row, col)
    content = cell.crop(box)
    new_left = box[0] + dx if left is None else left
    new_top = box[1] + dy
    _clear_cell(cell)
    cell.paste(content, (new_left, new_top))
    _replace_cell(image, row, col, cell)


def _shift_x(image: Image.Image) -> Image.Image:
    """第 0 行第 0 格右移 10px：水平质心偏移。"""
    _move_content(image, 0, 0, dx=10)
    return image


def _lift(image: Image.Image) -> Image.Image:
    """第 0 行第 0 格上移 10px：高度不变，仅脚底基线抬高。"""
    _move_content(image, 0, 0, dy=-10)
    return image


def _shrink(image: Image.Image) -> Image.Image:
    """第 0 行第 0 格从底部收缩到 80% 高度：底边不变，主体变矮。"""
    cell, box = _load_cell(image, 0, 0)
    content = cell.crop(box)
    new_height = round(content.height * 0.8)
    scaled = content.resize((content.width, new_height), Image.Resampling.LANCZOS)
    _clear_cell(cell)
    cell.paste(scaled, (box[0], box[3] - new_height))
    _replace_cell(image, 0, 0, cell)
    return image


def _empty_cell(image: Image.Image) -> Image.Image:
    """清空第 1 行第 0 格（该格应被使用）。"""
    cell, _ = _load_cell(image, 1, 0)
    _clear_cell(cell)
    _replace_cell(image, 1, 0, cell)
    return image


def _dirty_unused(image: Image.Image) -> Image.Image:
    """在第 0 行第 6 格（未使用）画一个小方块。"""
    draw = ImageDraw.Draw(image)
    left, top, _, _ = _cell_box(0, 6)
    draw.rectangle((left + 90, top + 90, left + 110, top + 110), fill=(255, 0, 0, 255))
    return image


def _outside_safe(image: Image.Image) -> Image.Image:
    """第 0 行第 0 格左移到 x=4：越过安全区左边界。"""
    _move_content(image, 0, 0, left=4)
    return image


def _look_shift(image: Image.Image) -> Image.Image:
    """第 9 行第 0 格下移 20px：视线帧偏离 idle。"""
    _move_content(image, 9, 0, dy=20)
    return image


def make_variant(kind: str) -> Image.Image:
    """以占位图集为底，按 kind 做定点破坏并返回新图集。"""
    builders = {
        "shift-x": _shift_x,
        "lift": _lift,
        "shrink": _shrink,
        "empty-cell": _empty_cell,
        "dirty-unused": _dirty_unused,
        "outside-safe": _outside_safe,
        "look-shift": _look_shift,
    }
    if kind not in builders:
        raise ValueError(f"未知 kind: {kind}，可选 {', '.join(KINDS)}")
    return builders[kind](build_placeholder())


def main(argv: list[str]) -> int:
    if len(argv) < 3:
        sys.stderr.write("用法: python pet_atlas_fixtures.py <kind> <输出路径>\n")
        return 2
    kind = argv[1]
    out = Path(argv[2])
    out.parent.mkdir(parents=True, exist_ok=True)
    image = make_variant(kind)
    image.save(out, format="PNG")
    sys.stdout.write(f"fixture written: {kind} -> {out} ({image.width}x{image.height})\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))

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

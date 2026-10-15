#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# @brand-check-exempt: 本脚本的职责就是把上游 ZCode 的 DMG 背景替换成 Quin Work，说明文字必须点出被替换的字样。
"""
DMG 安装背景生成器（需 Pillow）

上游 ZCode 的背景图上是 "ZCODE" 大字，品牌迁移时必须换掉——否则用户挂载 DMG 后
第一眼看到的仍是别家品牌。

布局与 packages/desktop/electron-builder.config.js 的 dmg.contents 对齐：
  - 应用图标在 (130, 220)，Applications 链接在 (410, 220)（540x380 逻辑坐标）
  - 因此箭头水平向右、落在两者之间；品牌名放在上方留白处

输出：
  - packages/desktop/build/dmg_background.png    540x380
  - packages/desktop/build/dmg_background@2x.png 1080x760

用法：python scripts/generate-dmg-background.py
"""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "packages", "desktop", "build")

BG = (244, 245, 247)      # 与上游背景同色，安装窗口观感一致
INK = (43, 43, 43)        # 文字与箭头
FONT_PATH = "C:/Windows/Fonts/ariblk.ttf"   # Arial Black：与上游同款重粗体
BRAND_TEXT = "QUIN WORK"

BASE_W, BASE_H = 540, 380
SCALES = [(1, "dmg_background.png"), (2, "dmg_background@2x.png")]

TEXT_CENTER_Y = 96        # 品牌名基线中心（逻辑坐标）
ARROW_Y = 220             # 与两个图标同一水平线
ARROW_X0, ARROW_X1 = 236, 330
ARROW_WIDTH = 5
HEAD_LEN, HEAD_HALF = 26, 17


def draw_arrow(d: "ImageDraw.ImageDraw", scale: int) -> None:
    """水平向右的引导箭头，提示把应用拖到 Applications。"""
    y = ARROW_Y * scale
    x0, x1 = ARROW_X0 * scale, ARROW_X1 * scale
    w = ARROW_WIDTH * scale
    head_len, head_half = HEAD_LEN * scale, HEAD_HALF * scale

    d.line([(x0, y), (x1 - head_len // 2, y)], fill=INK, width=w)
    d.polygon(
        [(x1, y), (x1 - head_len, y - head_half), (x1 - head_len, y + head_half)],
        fill=INK,
    )


def render(scale: int) -> Image.Image:
    w, h = BASE_W * scale, BASE_H * scale
    img = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(img)

    font = ImageFont.truetype(FONT_PATH, 46 * scale)
    d.text((w // 2, TEXT_CENTER_Y * scale), BRAND_TEXT, font=font, fill=INK, anchor="mm")

    draw_arrow(d, scale)
    return img


def main() -> int:
    if not os.path.exists(FONT_PATH):
        raise SystemExit(f"找不到字体: {FONT_PATH}")
    os.makedirs(OUT_DIR, exist_ok=True)

    for scale, name in SCALES:
        path = os.path.join(OUT_DIR, name)
        render(scale).save(path, "PNG", optimize=True)
        print(f"已生成 {os.path.relpath(path, ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

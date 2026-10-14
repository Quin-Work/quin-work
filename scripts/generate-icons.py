#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FR-2 图标资产生成器（需 Pillow）

输入：D:/projects/Quin/quin-logo/Quinlogo-扁平徽章款-纯透明底款.png（1024x1024 RGBA）
输出：
  - public/logo/icons/{16,24,32,48,64,128,256,512,1024}.png  透明底变体
  - public/logo/icons/icon.icns / icon.ico
  - public/icon_512@2x.png
  - packages/desktop/build/{icon.png,icon.icns,icon.ico,icon_windows.png,icons/*}
  - packages/desktop/build/icon_installer.{png,icns,ico}
  - packages/web/public/favicon.ico

设计依据 PRD 4.3：
  ① macOS 用「squircle 背景 + 徽章」构图（内容位于 824 安全区，圆角 185/1024），
     避免原「Apple 图标款」白底方块的问题；
  ② 透明底变体的徽章内容放大到画布的 80%（原为 74%，偏小）。

用法：python scripts/generate-icons.py
"""
import os
import struct
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(os.path.dirname(ROOT), "quin-logo",
                   "Quinlogo-扁平徽章款-纯透明底款.png")

CANVAS = 1024
SAFE = 824                 # macOS 图标内容安全区
SQUIRCLE_RADIUS = 185      # 824 安全区上的连续圆角半径
EMBLEM_RATIO_TRANSPARENT = 0.80   # 透明变体：徽章占画布比例（PRD 4.3②）
EMBLEM_RATIO_MACOS = 0.62         # macOS squircle 内：徽章占画布比例

BRAND = (68, 118, 249)     # 实测徽章主色 #4476F9
RING = (214, 226, 253)


def load_emblem():
    """加载徽章并按内容 bbox 裁切，得到紧凑的徽章图。"""
    im = Image.open(SRC).convert("RGBA")
    bbox = im.getchannel("A").getbbox()
    if bbox:
        im = im.crop(bbox)
    return im


def fit(emblem, box_px):
    """把徽章等比缩放到 box_px 的方框内并居中返回（不改变画布）。"""
    w, h = emblem.size
    scale = box_px / max(w, h)
    return emblem.resize((max(1, round(w * scale)), max(1, round(h * scale))),
                         Image.LANCZOS)


def make_transparent(size, emblem):
    """透明底变体：徽章内容占画布的 EMBLEM_RATIO_TRANSPARENT。"""
    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    e = fit(emblem, round(CANVAS * EMBLEM_RATIO_TRANSPARENT))
    canvas.paste(e, ((CANVAS - e.width) // 2, (CANVAS - e.height) // 2), e)
    return canvas.resize((size, size), Image.LANCZOS) if size != CANVAS else canvas


def linear_gradient(size, top, bottom):
    grad = Image.new("RGB", (1, size), top)
    px = grad.load()
    for y in range(size):
        t = y / max(1, size - 1)
        px[0, y] = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
    return grad.resize((size, size), Image.BILINEAR)


def make_macos(emblem):
    """macOS squircle 图标：浅色渐变底 + 淡蓝圆环 + 居中徽章，四角透明。"""
    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))

    # squircle 底（安全区内）
    plate = linear_gradient(SAFE, (255, 255, 255), (238, 243, 254)).convert("RGBA")
    mask = Image.new("L", (SAFE, SAFE), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, SAFE - 1, SAFE - 1], radius=SQUIRCLE_RADIUS, fill=255)
    offset = (CANVAS - SAFE) // 2
    mask_full = Image.new("L", (CANVAS, CANVAS), 0)
    mask_full.paste(mask, (offset, offset))
    canvas.paste(plate, (offset, offset), mask)

    # 淡蓝圆环（内缩到 squircle 内，并裁切到 squircle 形状，避免溢出圆角）
    ring = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(ring)
    inset = (CANVAS - SAFE) // 2 + 34      # 100 + 34 = 134，环半径 378 < 安全区半宽 412
    d.ellipse([inset, inset, CANVAS - inset, CANVAS - inset],
              outline=RING + (255,), width=6)
    ring.putalpha(Image.composite(ring.getchannel("A"),
                                  Image.new("L", (CANVAS, CANVAS), 0), mask_full))
    canvas = Image.alpha_composite(canvas, ring)

    # 徽章
    e = fit(emblem, round(CANVAS * EMBLEM_RATIO_MACOS))
    canvas.paste(e, ((CANVAS - e.width) // 2, (CANVAS - e.height) // 2), e)
    return canvas


def write_png(img, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "PNG", optimize=True)
    return path


def write_ico(img, path, sizes):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "ICO", sizes=[(s, s) for s in sizes])
    return path


def write_icns(macos_img, path):
    """写出 PNG 型 ICNS（ic07..ic14），macOS 10.7+ 原生支持。"""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    chunks = []
    for ctype, px in (("ic07", 128), ("ic11", 32), ("ic12", 64),
                      ("ic13", 256), ("ic14", 512), ("ic08", 256),
                      ("ic09", 512), ("ic10", 1024)):
        buf = os.path.join(ROOT, ".icon-tmp.png")
        macos_img.resize((px, px), Image.LANCZOS).save(buf, "PNG", optimize=True)
        with open(buf, "rb") as fh:
            data = fh.read()
        os.remove(buf)
        chunks.append(ctype.encode("ascii") + struct.pack(">I", len(data) + 8) + data)
    body = b"".join(chunks)
    with open(path, "wb") as fh:
        fh.write(b"icns" + struct.pack(">I", len(body) + 8) + body)
    return path


def main():
    if not os.path.exists(SRC):
        raise SystemExit(f"找不到源图: {SRC}")
    emblem = load_emblem()
    print(f"徽章源: {emblem.size[0]}x{emblem.size[1]}")

    transparent = make_transparent(CANVAS, emblem)
    macos = make_macos(emblem)

    made = []

    # 1) 应用内图标（透明底）
    icons_dir = os.path.join(ROOT, "public", "logo", "icons")
    for s in (16, 24, 32, 48, 64, 128, 256, 512, 1024):
        made.append(write_png(transparent.resize((s, s), Image.LANCZOS),
                              os.path.join(icons_dir, f"{s}x{s}.png")))
    made.append(write_ico(transparent, os.path.join(icons_dir, "icon.ico"),
                          [16, 24, 32, 48, 64, 128, 256]))
    made.append(write_icns(macos, os.path.join(icons_dir, "icon.icns")))

    # 2) 公共 @2x
    made.append(write_png(transparent.resize((1024, 1024), Image.LANCZOS),
                          os.path.join(ROOT, "public", "icon_512@2x.png")))

    # 3) 桌面打包图标
    b = os.path.join(ROOT, "packages", "desktop", "build")
    made.append(write_png(macos, os.path.join(b, "icon.png")))
    made.append(write_icns(macos, os.path.join(b, "icon.icns")))
    made.append(write_ico(transparent, os.path.join(b, "icon.ico"),
                          [16, 24, 32, 48, 64, 128, 256]))
    made.append(write_png(transparent, os.path.join(b, "icon_windows.png")))
    made.append(write_png(transparent, os.path.join(b, "icon_installer.png")))
    made.append(write_icns(macos, os.path.join(b, "icon_installer.icns")))
    made.append(write_ico(transparent, os.path.join(b, "icon_installer.ico"),
                          [16, 24, 32, 48, 64, 128, 256]))
    for s in (16, 24, 32, 48, 64, 128, 256, 512, 1024):
        made.append(write_png(transparent.resize((s, s), Image.LANCZOS),
                              os.path.join(b, "icons", f"{s}x{s}.png")))

    # 4) Web favicon
    made.append(write_ico(transparent.resize((256, 256), Image.LANCZOS),
                          os.path.join(ROOT, "packages", "web", "public", "favicon.ico"),
                          [16, 32, 48]))

    # 5) 参考图（便于人工核对）
    made.append(write_png(macos, os.path.join(ROOT, ".icon-preview-macos.png")))
    made.append(write_png(transparent, os.path.join(ROOT, ".icon-preview-flat.png")))

    print(f"已生成 {len(made)} 个文件")
    for m in made:
        print("  ", os.path.relpath(m, ROOT))


if __name__ == "__main__":
    main()

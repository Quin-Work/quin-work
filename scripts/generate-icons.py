#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FR-2 图标资产生成器（需 Pillow）

输入：D:/projects/Quin/quin-logo/小囊logo-毛绒质感.png（1024x1024 RGBA，透明底）
输出：
  - public/logo/icons/{16,24,32,48,64,128,256,512,1024}.png  透明底变体
  - public/logo/icons/icon.icns / icon.ico
  - public/icon_512@2x.png
  - packages/desktop/build/{icon.png,icon.icns,icon.ico,icon_windows.png,icons/*}
  - packages/desktop/build/icon_installer.{png,icns,ico}
  - packages/web/public/favicon.ico

设计依据 PRD 4.3：
  ① macOS 用「squircle 背景 + 形象」构图（内容位于 824 安全区，圆角 185/1024），
     避免白底方块的问题；
  ② 透明底变体的形象内容放大到画布的 80%；
  ③ 配色取自「小囊」毛绒吉祥物本身：主体橄榄绿 #6E874B、绳结暖金 #E6D3A3。

用法：python scripts/generate-icons.py
"""
import os
import struct
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(os.path.dirname(ROOT), "quin-logo", "小囊logo-毛绒质感.png")

CANVAS = 1024
SAFE = 824                 # macOS 图标内容安全区
SQUIRCLE_RADIUS = 185      # 824 安全区上的连续圆角半径
EMBLEM_RATIO_TRANSPARENT = 0.80   # 透明变体：形象占画布比例（PRD 4.3②）
EMBLEM_RATIO_MACOS = 0.68         # macOS squircle 内：形象占画布比例
                                  # 形象比徽章更「高」（内容 803x889），故比原 0.62 略放大

BRAND = (110, 135, 75)     # 吉祥物主体色 #6E874B（品牌主色，供 UI 取色参考）
PLATE_TOP = (255, 253, 248)    # squircle 底：暖白
PLATE_BOTTOM = (240, 235, 222)  # squircle 底：米色


def load_emblem():
    """加载形象并按内容 bbox 裁切，得到紧凑的图形。"""
    im = Image.open(SRC).convert("RGBA")
    bbox = im.getchannel("A").getbbox()
    if bbox:
        im = im.crop(bbox)
    return im


def fit(emblem, box_px):
    """把形象等比缩放到 box_px 的方框内并居中返回（不改变画布）。"""
    w, h = emblem.size
    scale = box_px / max(w, h)
    return emblem.resize((max(1, round(w * scale)), max(1, round(h * scale))),
                         Image.LANCZOS)


def make_transparent(size, emblem):
    """透明底变体：形象内容占画布的 EMBLEM_RATIO_TRANSPARENT。"""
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
    """macOS squircle 图标：暖白渐变底 + 居中形象，四角透明。

    不画圆环：形象是「高瘦」的不规则毛绒角色（内容 803x889），圆环会被遮掉大半，
    只剩四个角露在背后，读起来像噪点。暖白底 + 形象本身已足够成图。
    """
    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))

    # squircle 底（安全区内）
    plate = linear_gradient(SAFE, PLATE_TOP, PLATE_BOTTOM).convert("RGBA")
    mask = Image.new("L", (SAFE, SAFE), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, SAFE - 1, SAFE - 1], radius=SQUIRCLE_RADIUS, fill=255)
    offset = (CANVAS - SAFE) // 2
    canvas.paste(plate, (offset, offset), mask)

    # 形象
    e = fit(emblem, round(CANVAS * EMBLEM_RATIO_MACOS))
    canvas.paste(e, ((CANVAS - e.width) // 2, (CANVAS - e.height) // 2), e)
    return canvas


def make_maskable(emblem, size):
    """PWA maskable 图标：平台会按圆形/圆角裁切，内容必须收进中心安全区。

    maskable 不允许透明底（透明会被平台填成黑块），因此垫暖白底；
    形象按 0.58 缩放，落在规范要求的 80% 安全圆内。
    """
    canvas = Image.new("RGBA", (CANVAS, CANVAS), PLATE_TOP + (255,))
    e = fit(emblem, round(CANVAS * 0.58))
    canvas.paste(e, ((CANVAS - e.width) // 2, (CANVAS - e.height) // 2), e)
    return canvas.resize((size, size), Image.LANCZOS)


def make_android(emblem, size, round_icon):
    """Android 传统启动图标：暖白底 + 居中形象；round 变体裁成圆形。

    安卓桌面会对图标再套一层圆角遮罩，所以方形变体留更多边距（0.70），
    圆形变体自己就是裁切边界，可以略满（0.62 已落在系统安全圆内）。
    """
    canvas = Image.new("RGBA", (CANVAS, CANVAS), PLATE_TOP + (255,))
    e = fit(emblem, round(CANVAS * (0.62 if round_icon else 0.70)))
    canvas.paste(e, ((CANVAS - e.width) // 2, (CANVAS - e.height) // 2), e)
    if round_icon:
        mask = Image.new("L", (CANVAS, CANVAS), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, CANVAS - 1, CANVAS - 1], fill=255)
        canvas.putalpha(mask)
    return canvas.resize((size, size), Image.LANCZOS)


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

    # 5) Web PWA 图标（manifest.webmanifest 引用）
    web_public = os.path.join(ROOT, "packages", "web", "public")
    for s in (192, 256, 512):
        made.append(write_png(transparent.resize((s, s), Image.LANCZOS),
                              os.path.join(web_public, f"icon-{s}.png")))
    made.append(write_png(make_maskable(emblem, 512),
                          os.path.join(web_public, "icon-maskable-512.png")))

    # 6) UI 内品牌图（React 侧 import）
    ui_assets = os.path.join(ROOT, "packages", "ui", "src", "assets")
    made.append(write_png(transparent.resize((256, 256), Image.LANCZOS),
                          os.path.join(ui_assets, "quin-mark.png")))
    made.append(write_png(transparent, os.path.join(ui_assets, "quin-app-icon.png")))

    # 7) Android 传统启动图标（各密度方形 + 圆形）
    android_res = os.path.join(ROOT, "packages", "android", "app", "src", "main", "res")
    for density, s in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96),
                       ("xxhdpi", 144), ("xxxhdpi", 192)):
        d = os.path.join(android_res, f"mipmap-{density}")
        if not os.path.isdir(d):
            continue
        for name, is_round in (("ic_launcher.webp", False), ("ic_launcher_round.webp", True)):
            target = os.path.join(d, name)
            make_android(emblem, s, is_round).save(target, "WEBP", lossless=True, quality=100)
            made.append(target)

    # 8) 参考图（便于人工核对）
    made.append(write_png(macos, os.path.join(ROOT, ".icon-preview-macos.png")))
    made.append(write_png(transparent, os.path.join(ROOT, ".icon-preview-flat.png")))

    print(f"已生成 {len(made)} 个文件")
    for m in made:
        print("  ", os.path.relpath(m, ROOT))


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FR-2 图标资产生成器（需 Pillow + numpy）

输入：D:/projects/Quin/quin-logo/小囊图标-Q字母-橙色底.png（1024x1024 RGBA）
      橙红圆角方块底 + 白色毛绒「Q」+ 金色流苏——它本身就是一枚完整的 app 图标。

输出：
  - public/logo/icons/{16,24,32,48,64,128,256,512,1024}.png
  - public/logo/icons/icon.icns / icon.ico
  - public/icon_512@2x.png
  - packages/desktop/build/{icon.png,icon.icns,icon.ico,icon_windows.png,icons/*}
  - packages/desktop/build/icon_installer.{png,icns,ico}
  - packages/web/public/{favicon.ico,icon-192.png,icon-256.png,icon-512.png,icon-maskable-512.png}
  - packages/ui/src/assets/{quin-mark.png,quin-app-icon.png}
  - packages/android/app/src/main/res/mipmap-*/ic_launcher{,_round}.webp

构图依据：
  ① 源图自带底板与圆角，所以**不再另画底板**。旧素材是透明底的吉祥物，脚本要在
     macOS 变体上补一层「暖白渐变 squircle」；换成自带青绿方块的图标后再补那一层，
     就成了「橙色方块外套一圈白底」，必须去掉。现在所有变体共用一条规则：
     按 alpha bbox 裁到紧贴内容 → 等比缩放 → 居中。
  ② 满画布变体（Windows / Linux / favicon / UI 内品牌图 / Android）铺满整块画布：
     这些宿主不会替我们留白，缩到 80% 只会比同屏的其它图标小一圈。
  ③ macOS 变体把内容收进 824 安全区（Apple 图标网格），四角透明，
     Dock 里与其它 app 占位一致。
  ④ 圆形/遮罩场景（PWA maskable、Android 圆形图标）把底板收到 88%：金流苏最外沿在
     画布半径的 1.09 倍，照原样裁圆会把它切断。maskable 还要求整块不透明（部分启动器
     会把透明垫成怪色），所以先把透明处按邻近色外扩填平，再压成无 alpha 的 RGB。
  ⑤ 配色：橙红底均值 #ED6A4E、毛绒 Q 为白、流苏为金。UI 侧的 --color-quin-brand 仍是
     旧吉祥物的橄榄绿，未随本素材调整（见 packages/ui/src/styles.css）。

用法：python scripts/generate-icons.py
"""
import os
import shutil
import struct

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(os.path.dirname(ROOT), "quin-logo", "小囊图标-Q字母-橙色底.png")

CANVAS = 1024
SAFE = 824          # macOS 图标内容安全区（Apple 网格：824/1024）
CIRCLE_FIT = 0.88   # 圆形遮罩下底板的占画布比例（把金流苏收进圆内，见 make_circle_ready）
FILL_WORK = 128     # 填平透明处的中间分辨率（小图上迭代外扩，快且够准）

# 八邻域：逐圈外扩填色时每个像素向哪些方向找已定色的邻居。
NEIGHBORS = ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1))


def load_mark():
    """加载图标并按内容 bbox 裁到紧贴边缘（bbox 取的是内容外沿，不会裁掉圆角）。"""
    im = Image.open(SRC).convert("RGBA")
    bbox = im.getchannel("A").getbbox()
    if bbox:
        im = im.crop(bbox)
    return im


def fit_contain(mark, box_px):
    """等比缩放到 box_px 的方框内（长边贴合），不拉伸。"""
    w, h = mark.size
    scale = box_px / max(w, h)
    return mark.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)


def make_flat(mark, box_px=CANVAS):
    """满画布变体：底板铺满整块方框，四角保留源图自带的透明圆角。

    源图内容 904x862 略宽于高（生成时的轻微不规则），所以按**短边**贴合再居中裁掉
    多出来的那 1%：按长边贴合会在上下留两条透明边，按 alpha 各自拉满又会把圆角压歪。
    """
    w, h = mark.size
    scale = box_px / min(w, h)
    scaled = mark.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    left = (scaled.width - box_px) // 2
    top = (scaled.height - box_px) // 2
    return scaled.crop((left, top, left + box_px, top + box_px))


def make_macos(mark):
    """macOS 变体：同一枚图标收进 824 安全区，四角透明。

    不画底板：源图自带橙红圆角方块，再垫一层暖白就成了「橙色方块外一圈白边」。
    """
    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    icon = fit_contain(mark, SAFE)
    canvas.paste(icon, ((CANVAS - icon.width) // 2, (CANVAS - icon.height) // 2), icon)
    return canvas


def shift(src, dy, dx):
    """把数组沿 (dy, dx) 平移一格，空出来的边补零（不环绕，免得把对边的颜色拉过来）。"""
    out = np.zeros_like(src)
    dst_y = slice(max(dy, 0), src.shape[0] + min(dy, 0))
    dst_x = slice(max(dx, 0), src.shape[1] + min(dx, 0))
    src_y = slice(max(-dy, 0), src.shape[0] + min(-dy, 0))
    src_x = slice(max(-dx, 0), src.shape[1] + min(-dx, 0))
    out[dst_y, dst_x] = src[src_y, src_x]
    return out


def downsample_premultiplied(arr, factor):
    """按 factor 倍做块均值缩小；颜色先乘 alpha，避免透明像素的黑渗进边界。"""
    h, w, _ = arr.shape
    return arr.reshape(h // factor, factor, w // factor, factor, 4).mean(axis=(1, 3))


def flatten_transparent(img):
    """把透明处按邻近色外扩填平，返回整块不透明的 RGB 图（maskable 不允许透明）。

    分两步，都是为了让填出来的颜色和底板边界对得上：
    ① 在 FILL_WORK 的小图上逐圈外扩——每轮把「透明但有已定色邻居」的像素取邻居均值；
       满画布构图里透明区只剩四个圆角与上下边缘，几十轮就收敛，小图上迭代很快。
    ② 把填好的小图放大回原尺寸，只盖在原图透明的区域（用 alpha 当遮罩）：
       底板本身的细节仍取原图，边界处按 alpha 自然过渡。
    小图必须用 alpha 加权的块均值缩小——普通 resize 会把透明像素的黑混进边界，
    放大回去就是一圈暗边。另外只认「过半覆盖」的块：源图圆角外那圈 alpha 只有 1/255
    且 RGB 是黑的抗锯齿像素，混进来会把整片填色拉黑。
    """
    arr = np.asarray(img).astype(np.float32)
    # 颜色与 alpha 都换算到 0..1 再相乘，除回来时两边同量纲，否则会差 255 倍（填出一片黑）。
    alpha01 = arr[..., 3:4] / 255.0
    premul = np.concatenate([arr[..., :3] * alpha01, alpha01], axis=2)
    small = downsample_premultiplied(premul, CANVAS // FILL_WORK)
    known = small[..., 3] > 0.5
    weight = np.maximum(small[..., 3:4], 1e-6)
    rgb = np.zeros(small.shape[:2] + (3,), np.float32)
    rgb[known] = small[..., :3][known] / weight[known]

    for _ in range(FILL_WORK):
        if known.all():
            break
        acc = np.zeros_like(rgb)
        cnt = np.zeros(known.shape, np.float32)
        for dy, dx in NEIGHBORS:
            neighbor = shift(known, dy, dx)
            acc += np.where(neighbor[..., None], shift(rgb, dy, dx), 0.0)
            cnt += neighbor
        take = (~known) & (cnt > 0)
        rgb[take] = acc[take] / cnt[take][..., None]
        known = known | take

    fill = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB")
    fill = fill.resize(img.size, Image.BICUBIC).convert("RGBA")
    return Image.composite(img, fill, img.getchannel("A")).convert("RGB")


def make_circle_ready(mark):
    """圆形/遮罩场景的公共底板：整块不透明，内容收进 CIRCLE_FIT。

    底板自带的圆角比圆更「方」，裁圆只会切掉四角那点橙红底；但金流苏伸到了画布半径
    的 1.09 倍，照原样裁圆会把流苏切断，所以先收到 88%（1.09 × 0.88 ≈ 0.96）再裁。
    透明处按邻近色填平：填色与底板边界连续，收进去的那圈看不出来，遮罩也不会露出透明。
    """
    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    icon = make_flat(mark, round(CANVAS * CIRCLE_FIT))
    canvas.paste(icon, ((CANVAS - icon.width) // 2, (CANVAS - icon.height) // 2), icon)
    return flatten_transparent(canvas)


def make_maskable(mark, size):
    """PWA maskable：整块不透明，内容收在中心安全圆内。

    这里不自己裁圆——遮罩形状由平台决定，只保证「没有透明」+「内容在 80% 安全圆里」：
    白色 Q 的外沿只到画布半径的 51%（0.88 × 0.58），远在安全圆内。
    """
    return make_circle_ready(mark).resize((size, size), Image.LANCZOS)


def make_android(mark, size, round_icon):
    """Android 传统启动图标：方形铺满画布；圆形变体裁成圆形。"""
    if not round_icon:
        return make_flat(mark).resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (CANVAS, CANVAS), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, CANVAS - 1, CANVAS - 1], fill=255)
    disc = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    disc.paste(make_circle_ready(mark), (0, 0), mask)
    return disc.resize((size, size), Image.LANCZOS)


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
    mark = load_mark()
    print(f"图标源（已裁到内容）: {mark.size[0]}x{mark.size[1]}")

    flat = make_flat(mark)
    macos = make_macos(mark)

    made = []

    # 1) 应用内图标（满画布，四角透明）
    icons_dir = os.path.join(ROOT, "public", "logo", "icons")
    for s in (16, 24, 32, 48, 64, 128, 256, 512, 1024):
        made.append(write_png(flat.resize((s, s), Image.LANCZOS),
                              os.path.join(icons_dir, f"{s}x{s}.png")))
    made.append(write_ico(flat, os.path.join(icons_dir, "icon.ico"),
                          [16, 24, 32, 48, 64, 128, 256]))
    made.append(write_icns(macos, os.path.join(icons_dir, "icon.icns")))

    # 2) 公共 @2x（更新弹窗里当 macOS Dock 图标展示）
    made.append(write_png(flat.resize((1024, 1024), Image.LANCZOS),
                          os.path.join(ROOT, "public", "icon_512@2x.png")))

    # 3) 桌面打包图标
    b = os.path.join(ROOT, "packages", "desktop", "build")
    made.append(write_png(macos, os.path.join(b, "icon.png")))
    made.append(write_icns(macos, os.path.join(b, "icon.icns")))
    made.append(write_ico(flat, os.path.join(b, "icon.ico"),
                          [16, 24, 32, 48, 64, 128, 256]))
    made.append(write_png(flat, os.path.join(b, "icon_windows.png")))
    made.append(write_png(flat, os.path.join(b, "icon_installer.png")))
    made.append(write_icns(macos, os.path.join(b, "icon_installer.icns")))
    made.append(write_ico(flat, os.path.join(b, "icon_installer.ico"),
                          [16, 24, 32, 48, 64, 128, 256]))
    for s in (16, 24, 32, 48, 64, 128, 256, 512, 1024):
        made.append(write_png(flat.resize((s, s), Image.LANCZOS),
                              os.path.join(b, "icons", f"{s}x{s}.png")))

    # 4) Web favicon：直接复用桌面 icon.ico（字节级同源）。曾有测试钉住两者逐字节相等；
    #    分别 write_ico 时即使档位相同，输入尺寸不同（flat 1024 vs resize 256）会让
    #    各档降采样路径不同、字节对不上，所以这里直接 copyfile 而不是再写一遍。
    icon_ico_path = os.path.join(b, "icon.ico")
    favicon_path = os.path.join(ROOT, "packages", "web", "public", "favicon.ico")
    shutil.copyfile(icon_ico_path, favicon_path)
    made.append(favicon_path)

    # 5) Web PWA 图标（manifest.webmanifest 引用）
    web_public = os.path.join(ROOT, "packages", "web", "public")
    for s in (192, 256, 512):
        made.append(write_png(flat.resize((s, s), Image.LANCZOS),
                              os.path.join(web_public, f"icon-{s}.png")))
    made.append(write_png(make_maskable(mark, 512),
                          os.path.join(web_public, "icon-maskable-512.png")))

    # 6) UI 内品牌图（React 侧 import）
    ui_assets = os.path.join(ROOT, "packages", "ui", "src", "assets")
    made.append(write_png(flat.resize((256, 256), Image.LANCZOS),
                          os.path.join(ui_assets, "quin-mark.png")))
    made.append(write_png(flat, os.path.join(ui_assets, "quin-app-icon.png")))

    # 7) Android 传统启动图标（各密度方形 + 圆形）
    android_res = os.path.join(ROOT, "packages", "android", "app", "src", "main", "res")
    for density, s in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96),
                       ("xxhdpi", 144), ("xxxhdpi", 192)):
        d = os.path.join(android_res, f"mipmap-{density}")
        if not os.path.isdir(d):
            continue
        for name, is_round in (("ic_launcher.webp", False), ("ic_launcher_round.webp", True)):
            target = os.path.join(d, name)
            make_android(mark, s, is_round).save(target, "WEBP", lossless=True, quality=100)
            made.append(target)

    # 8) 参考图（便于人工核对）
    made.append(write_png(macos, os.path.join(ROOT, ".icon-preview-macos.png")))
    made.append(write_png(flat, os.path.join(ROOT, ".icon-preview-flat.png")))

    print(f"已生成 {len(made)} 个文件")
    for m in made:
        print("  ", os.path.relpath(m, ROOT))


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把品牌形象内联进 HTML / TS 里的 base64 logo（需 Pillow）

启动壳与「关于」窗口必须在 React 挂载前就显示品牌图，因此这几处不是 import 图片，
而是把 PNG 直接内联进源码。generate-icons.py 不覆盖它们，所以单独用本脚本同步。

处理位置（按出现顺序匹配原图尺寸）：
  - packages/desktop/src/renderer/index.html  启动壳 logo（128x128）
  - packages/web/index.html                   favicon（32x32）+ 启动壳 logo（128x128）
  - packages/desktop/src/main/aboutWindow.ts  「关于」窗口 logo（128x128）

用法：python scripts/embed-brand-logo.py
"""
import base64
import io
import os
import re

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(os.path.dirname(ROOT), "quin-logo", "小囊logo-毛绒质感.png")

CANVAS = 1024
EMBLEM_RATIO = 0.80   # 与 generate-icons.py 的透明底变体保持一致

BASE64_RE = re.compile(r"data:image/png;base64,([A-Za-z0-9+/=]+)")

TARGETS = [
    ("packages/desktop/src/renderer/index.html", [128]),
    ("packages/web/index.html", [32, 128]),
    ("packages/desktop/src/main/aboutWindow.ts", [128]),
]


def load_emblem() -> Image.Image:
    im = Image.open(SRC).convert("RGBA")
    bbox = im.getchannel("A").getbbox()
    return im.crop(bbox) if bbox else im


def render(emblem: Image.Image, size: int) -> str:
    """按透明底变体的构图渲染指定尺寸，返回 data URI。"""
    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    w, h = emblem.size
    scale = round(CANVAS * EMBLEM_RATIO) / max(w, h)
    e = emblem.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    canvas.paste(e, ((CANVAS - e.width) // 2, (CANVAS - e.height) // 2), e)

    buf = io.BytesIO()
    canvas.resize((size, size), Image.LANCZOS).save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def main() -> int:
    if not os.path.exists(SRC):
        raise SystemExit(f"找不到源图: {SRC}")

    emblem = load_emblem()
    cache: dict[int, str] = {}

    for rel, sizes in TARGETS:
        path = os.path.join(ROOT, rel)
        with open(path, encoding="utf-8") as fh:
            content = fh.read()

        found = BASE64_RE.findall(content)
        if len(found) != len(sizes):
            raise SystemExit(
                f"{rel}: 期望 {len(sizes)} 处内联图，实际 {len(found)} 处；"
                "源码结构已变，请先核对再更新本脚本的 TARGETS"
            )

        # 逐处替换：用函数式替换按顺序消费 sizes，避免 str.replace 误伤重复串
        order = iter(sizes)

        def swap(match: "re.Match[str]") -> str:
            size = next(order)
            if size not in cache:
                cache[size] = render(emblem, size)
            return cache[size]

        updated = BASE64_RE.sub(swap, content)
        with open(path, "w", encoding="utf-8", newline="") as fh:
            fh.write(updated)
        print(f"已更新 {rel}：{', '.join(f'{s}x{s}' for s in sizes)}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())

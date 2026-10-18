# scripts/generate-desktop-pet-hitmaps.py
"""从 240x240 WebP 动画逐帧生成点击热区。

普通动画取整帧 alpha bbox；celebrate 取最大连通域（身体），
排除左上角独立散开的礼花粒子。产物提交仓库，运行时不再依赖 Pillow。
"""
from __future__ import annotations

import json
import shutil
from collections import deque
from pathlib import Path

from PIL import Image

# 本脚本位于 <仓库根>/scripts，仓库根即 quin-work。
ROOT = Path(__file__).resolve().parents[1]
# 素材来源位于 quin-work 的同级目录 quin-logo。
SOURCE = ROOT.parent / "quin-logo" / "小囊动画资源"
OUT_PUBLIC = ROOT / "packages" / "desktop" / "src" / "renderer" / "public" / "desktop-pet"
ASSETS = OUT_PUBLIC / "assets"
HITMAPS = OUT_PUBLIC / "hitmaps"

ANIMATIONS = [
    "gift-intro", "idle-intro", "idle-standing", "idle-walking",
    "sleep-start", "sleep-loop", "sleep-end",
    "task-start", "task-loop", "task-end",
]
BODY_ONLY = ["celebrate"]
ALPHA_THRESHOLD = 8
INSET_PX = 2


def alpha_bbox(image: Image.Image) -> tuple[int, int, int, int] | None:
    """按 alpha 阈值取整帧包围盒，透明像素不参与。"""
    return image.convert("RGBA").getchannel("A").point(
        lambda value: 255 if value > ALPHA_THRESHOLD else 0
    ).getbbox()


def largest_component_bbox(image: Image.Image) -> tuple[int, int, int, int]:
    """取面积最大的 4 连通 alpha 区域包围盒，用于排除礼花等离散粒子。"""
    alpha = image.convert("RGBA").getchannel("A")
    width, height = alpha.size
    mask = [[alpha.getpixel((x, y)) > ALPHA_THRESHOLD for x in range(width)] for y in range(height)]
    seen = [[False] * width for _ in range(height)]
    best_size = 0
    best_box = (0, 0, width, height)
    for y in range(height):
        for x in range(width):
            if not mask[y][x] or seen[y][x]:
                continue
            queue = deque([(y, x)])
            seen[y][x] = True
            count = 0
            min_x = max_x = x
            min_y = max_y = y
            while queue:
                cy, cx = queue.popleft()
                count += 1
                min_x, max_x = min(min_x, cx), max(max_x, cx)
                min_y, max_y = min(min_y, cy), max(max_y, cy)
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < height and 0 <= nx < width and mask[ny][nx] and not seen[ny][nx]:
                        seen[ny][nx] = True
                        queue.append((ny, nx))
            if count > best_size:
                best_size = count
                best_box = (min_x, min_y, max_x + 1, max_y + 1)
    return best_box


def inset(box: tuple[int, int, int, int], size: tuple[int, int]) -> tuple[int, int, int, int]:
    """向内收缩热区，避免点击边缘误差，并保证坐标落在帧内。"""
    width, height = size
    x1, y1, x2, y2 = box
    # 先确定收缩后的左上角，再用它兜底右下角，保证窄小热区至少保留 1px 宽高。
    left = min(max(0, x1 + INSET_PX), width - 1)
    top = min(max(0, y1 + INSET_PX), height - 1)
    return (
        left,
        top,
        min(width, max(x2 - INSET_PX, left + 1)),
        min(height, max(y2 - INSET_PX, top + 1)),
    )


def generate(name: str, body_only: bool) -> dict:
    """逐帧计算热区并返回 { animation, frames } 结构。"""
    path = SOURCE / f"{name}.webp"
    image = Image.open(path)
    frames: list[list[int]] = []
    for index in range(image.n_frames):
        image.seek(index)
        frame = image.convert("RGBA")
        box = largest_component_bbox(frame) if body_only else alpha_bbox(frame)
        frames.append(list(inset(box, frame.size)) if box else [0, 0, frame.width, frame.height])
    return {"animation": name, "frames": frames}


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    HITMAPS.mkdir(parents=True, exist_ok=True)
    # 复制全部 WebP（11 个动画 + 1 个 sprite）到渲染进程静态资源目录。
    for source_file in SOURCE.glob("*.webp"):
        shutil.copy2(source_file, ASSETS / source_file.name)
    for name in ANIMATIONS + BODY_ONLY:
        payload = generate(name, name in BODY_ONLY)
        (HITMAPS / f"{name}.json").write_text(
            json.dumps(payload, separators=(",", ":")), encoding="utf-8"
        )
        first = payload["frames"][0]
        print(f"{name}: {len(payload['frames'])} frames, first={first}")


if __name__ == "__main__":
    main()

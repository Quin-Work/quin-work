"""把生成的 Quin 动作美术整理为严格 8×12 透明桌宠图集。"""
from __future__ import annotations

import argparse
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, PngImagePlugin

import pet_atlas_spec as spec

RGBA = tuple[int, int, int, int]


def key_out_green(image: Image.Image) -> Image.Image:
    """移除绿色幕布与分离噪点，并纠正毛绒边缘的绿色溢色。"""
    rgba = np.array(image.convert("RGBA"))
    rgb = rgba[:, :, :3].astype(np.int16)
    red, green, blue = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    dominance = green - np.maximum(red, blue)

    # 纯绿幕的 dominance 很高；奶白毛绒与雾灰蓝骨架则接近 0 或为负数。
    soft_alpha = np.clip((42.0 - dominance) / 36.0, 0.0, 1.0)
    alpha = (soft_alpha * (rgba[:, :, 3].astype(np.float32) / 255.0) * 255.0).astype(np.uint8)
    alpha[alpha < 3] = 0

    # 只保留最大连通主体，清除水印、零散绿点及与角色分离的阴影。
    count, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 8).astype(np.uint8), 8)
    if count > 1:
        largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        alpha[labels != largest] = 0

    result = rgba.copy()
    green_cast = (dominance > 0) & (alpha > 0)
    result[:, :, 1][green_cast] = np.maximum(red, blue)[green_cast].astype(np.uint8)
    result[:, :, 3] = alpha
    result[alpha == 0, :3] = 0
    return Image.fromarray(result, "RGBA")


def crop_to_content(image: Image.Image) -> Image.Image:
    mask = image.getchannel("A").point(lambda value: 255 if value > spec.ALPHA_THRESHOLD else 0)
    box = mask.getbbox()
    if box is None:
        raise ValueError("素材没有可见角色")
    return image.crop(box)


def load_sprite(path: Path, quadrant: int | None = None) -> Image.Image:
    image = Image.open(path).convert("RGBA")
    if quadrant is not None:
        half_w, half_h = image.width // 2, image.height // 2
        left = (quadrant % 2) * half_w
        top = (quadrant // 2) * half_h
        image = image.crop((left, top, left + half_w, top + half_h))
    return crop_to_content(key_out_green(image))


def _centroid_x(image: Image.Image) -> float:
    alpha = np.array(image.getchannel("A"), dtype=np.float64)
    total = float(alpha.sum())
    if total == 0:
        return 0.0
    return float((alpha.sum(axis=0) * np.arange(image.width)).sum() / total)


def normalize_sprite(sprite: Image.Image, height: int = 168, baseline: int = 190) -> Image.Image:
    """统一角色高度、脚底基线和 alpha 加权水平质心。"""
    sprite = crop_to_content(sprite.convert("RGBA"))
    width = max(1, round(sprite.width * height / sprite.height))
    resized = sprite.resize((width, height), Image.Resampling.LANCZOS)

    def place(x: int) -> Image.Image:
        canvas = Image.new("RGBA", (spec.CELL_WIDTH, spec.CELL_HEIGHT), (0, 0, 0, 0))
        canvas.paste(resized, (x, baseline + 1 - height), resized)
        return canvas

    left = (spec.CELL_WIDTH - width) // 2
    result = place(left)
    shift = int(round(spec.CENTER_X - _centroid_x(result)))
    if shift:
        result = place(left + shift)

    box = result.getchannel("A").point(lambda value: 255 if value > spec.ALPHA_THRESHOLD else 0).getbbox()
    if box is None:
        raise ValueError("归一化后角色为空")
    if box[0] < spec.SAFE_BOX[0] or box[2] - 1 > spec.SAFE_BOX[2]:
        raise ValueError(f"动作横向超出安全区: bbox={box}")
    if box[1] < spec.SAFE_BOX[1] or box[3] - 1 > spec.SAFE_BOX[3]:
        raise ValueError(f"动作纵向超出安全区: bbox={box}")
    return result


def adjust_energy(image: Image.Image, factor: float) -> Image.Image:
    """只调整珊瑚橙胸灯颜色，不产生外发光。"""
    rgba = np.array(image.convert("RGBA"))
    rgb = rgba[:, :, :3].astype(np.float32)
    red, green, blue = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    mask = (
        (rgba[:, :, 3] > 0)
        & (red > 150)
        & (red > green * 1.18)
        & (green > blue * 1.03)
    )
    rgb[mask] = np.clip(rgb[mask] * factor, 0, 255)
    rgba[:, :, :3] = rgb.astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def _eye_regions(idle: Image.Image) -> list[tuple[int, int, int, int]]:
    """在 idle 首帧的面罩上半部定位两个黑色圆形眼睛。"""
    rgba = np.array(idle.convert("RGBA"))
    rgb = rgba[:, :, :3]
    luminance = rgb.mean(axis=2)
    mask = ((luminance < 62) & (rgba[:, :, 3] > 240)).astype(np.uint8)
    mask[110:, :] = 0
    mask[:25, :] = 0
    mask[:, :32] = 0
    mask[:, 160:] = 0
    count, _, stats, centers = cv2.connectedComponentsWithStats(mask, 8)
    candidates: list[tuple[int, int, int, int, int]] = []
    for index in range(1, count):
        x, y, width, height, area = (int(value) for value in stats[index])
        if area >= 35 and width >= 5 and height >= 5 and 0.45 <= width / height <= 2.2:
            candidates.append((x, y, width, height, area))
    candidates.sort(key=lambda item: item[4], reverse=True)
    selected = candidates[:2]
    if len(selected) != 2:
        raise ValueError(f"无法定位双眼，候选={candidates}")
    regions = []
    for x, y, width, height, _ in selected:
        cx = x + width // 2
        cy = y + height // 2
        rx = max(5, width // 2 + 2)
        ry = max(5, height // 2 + 2)
        regions.append((cx, cy, rx, ry))
    regions.sort(key=lambda item: item[0])
    return regions


def gaze_frame(idle: Image.Image, degrees: float) -> Image.Image:
    """复用 idle 全部像素，仅修复原瞳孔并绘制方向化的新瞳孔与高光。"""
    regions = _eye_regions(idle)
    base = np.array(idle.convert("RGBA"))
    eye_mask = np.zeros((spec.CELL_HEIGHT, spec.CELL_WIDTH), dtype=np.uint8)
    for cx, cy, rx, ry in regions:
        cv2.ellipse(eye_mask, (cx, cy), (rx + 1, ry + 1), 0, 0, 360, 255, -1, cv2.LINE_AA)
    inpainted = cv2.inpaint(base[:, :, :3], eye_mask, 3, cv2.INPAINT_TELEA)

    angle = math.radians(degrees)
    dx, dy = math.sin(angle), -math.cos(angle)
    for cx, cy, rx, ry in regions:
        pupil_rx = max(4, rx - 2)
        pupil_ry = max(5, ry - 2)
        px = int(round(cx + dx * rx * 0.34))
        py = int(round(cy + dy * ry * 0.34))
        cv2.ellipse(inpainted, (px, py), (pupil_rx + 1, pupil_ry + 1), 0, 0, 360, (42, 45, 52), -1, cv2.LINE_AA)
        cv2.ellipse(inpainted, (px, py), (pupil_rx, pupil_ry), 0, 0, 360, (7, 9, 14), -1, cv2.LINE_AA)
        hx = int(round(px - pupil_rx * 0.28 + dx * 1.2))
        hy = int(round(py - pupil_ry * 0.38 + dy * 1.2))
        cv2.circle(inpainted, (hx, hy), max(1, round(pupil_rx * 0.24)), (246, 249, 250), -1, cv2.LINE_AA)
        cv2.circle(
            inpainted,
            (px + max(1, pupil_rx // 3), py + max(1, pupil_ry // 3)),
            1,
            (128, 142, 154),
            -1,
            cv2.LINE_AA,
        )

    # 仅允许原眼睛区域和新瞳孔所落的面罩区域变化；alpha 与 idle 完全相同。
    changed_mask = np.zeros_like(eye_mask)
    for cx, cy, rx, ry in regions:
        cv2.ellipse(changed_mask, (cx, cy), (rx + 4, ry + 4), 0, 0, 360, 255, -1, cv2.LINE_AA)
    result = base.copy()
    changed = changed_mask > 0
    result[:, :, :3][changed] = inpainted[changed]
    result[:, :, 3] = base[:, :, 3]
    return Image.fromarray(result, "RGBA")


def build_atlas(raw_dir: Path) -> tuple[Image.Image, list[Image.Image]]:
    base = normalize_sprite(load_sprite(raw_dir / "base.png"))
    idle_heights = [168, 167, 166, 167, 168, 169]
    idle = [base if height == 168 else normalize_sprite(base, height) for height in idle_heights]

    walk_keys = [normalize_sprite(load_sprite(raw_dir / "walk.png", index)) for index in range(4)]
    baselines = [190, 189, 190, 189, 189, 190, 189, 190]
    walk_right = [normalize_sprite(walk_keys[index % 4], baseline=baselines[index]) for index in range(8)]
    walk_left = [frame.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for frame in walk_right]

    waving = [normalize_sprite(load_sprite(raw_dir / "wave.png", index)) for index in range(4)]

    jump = normalize_sprite(load_sprite(raw_dir / "jumping.png"), height=166)
    jumping = [
        normalize_sprite(base, height=160),
        normalize_sprite(jump, height=166, baseline=186),
        normalize_sprite(jump, height=166, baseline=176),
        normalize_sprite(jump, height=166, baseline=183),
        base.copy(),
    ]

    failed_key = load_sprite(raw_dir / "failed.png")
    failed_heights = [168, 167, 166, 167, 168, 169, 168, 167]
    failed = [
        adjust_energy(normalize_sprite(failed_key, height=height), factor)
        for height, factor in zip(failed_heights, [0.82, 0.78, 0.74, 0.72, 0.74, 0.78, 0.82, 0.80])
    ]

    waiting_key = load_sprite(raw_dir / "waiting.png")
    waiting = [
        adjust_energy(normalize_sprite(waiting_key), factor)
        for factor in [0.92, 0.97, 1.03, 1.08, 1.03, 0.97]
    ]

    working_key = load_sprite(raw_dir / "working.png")
    working_heights = [168, 167, 168, 169, 168, 167]
    working = [normalize_sprite(working_key, height=height) for height in working_heights]

    review_key = load_sprite(raw_dir / "review.png")
    review_heights = [168, 167, 168, 168, 169, 167]
    review = [normalize_sprite(review_key, height=height) for height in review_heights]

    gaze = [gaze_frame(idle[0], degrees) for degrees in spec.LOOK_DEGREES]

    sleeping_key = load_sprite(raw_dir / "sleeping.png")
    sleeping_heights = [164, 163, 162, 162, 163, 164, 165, 164]
    sleeping_factors = [0.58, 0.50, 0.44, 0.42, 0.46, 0.52, 0.58, 0.54]
    sleeping = [
        adjust_energy(normalize_sprite(sleeping_key, height=height), factor)
        for height, factor in zip(sleeping_heights, sleeping_factors)
    ]

    frames_by_row = [
        idle,
        walk_right,
        walk_left,
        waving,
        jumping,
        failed,
        waiting,
        working,
        review,
        gaze[:8],
        gaze[8:],
        sleeping,
    ]
    for row, frames in zip(spec.ROWS, frames_by_row):
        if len(frames) != row.frames:
            raise ValueError(f"{row.key} 帧数 {len(frames)} != {row.frames}")

    atlas = Image.new("RGBA", (spec.ATLAS_WIDTH, spec.ATLAS_HEIGHT), (0, 0, 0, 0))
    strips: list[Image.Image] = []
    for row, frames in zip(spec.ROWS, frames_by_row):
        strip = Image.new("RGBA", (spec.ATLAS_WIDTH, spec.CELL_HEIGHT), (0, 0, 0, 0))
        for col, frame in enumerate(frames):
            strip.paste(frame, (col * spec.CELL_WIDTH, 0))
        strips.append(strip)
        atlas.paste(strip, (0, row.row * spec.CELL_HEIGHT))
    return atlas, strips


def save_png(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    metadata = PngImagePlugin.PngInfo()
    metadata.add(b"sRGB", b"\x00")
    image.save(path, format="PNG", pnginfo=metadata, interlace=False)


def main() -> int:
    repo = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser()
    parser.add_argument("--raw", type=Path, default=repo / ".tmp" / "quin-atlas-v2")
    parser.add_argument("--out", type=Path, default=repo / "assets" / "desktop-pet" / "source")
    args = parser.parse_args()

    atlas, strips = build_atlas(args.raw)
    save_png(atlas, args.out / "atlas-source.png")
    for index, strip in enumerate(strips):
        save_png(strip, args.out / "rows" / f"row-{index:02d}.png")
    print(f"written: {args.out / 'atlas-source.png'} ({atlas.width}x{atlas.height})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

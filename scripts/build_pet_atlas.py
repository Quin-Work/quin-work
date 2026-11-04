# scripts/build_pet_atlas.py
"""从源图/分行图/逐格图构建 Quin 图集与 Codex 派生包。

支持三种输入：
  --source <file.png>        整图 1536x2496
  --source <dir>             目录内含 rows/（row-00.png ... row-11.png，每张 1536x208）
                             或 cells/（row-00-col-00.png ...，每张 192x208）
  --source <dir>/rows/       也可直接指向分行目录
  --source <dir>/cells/      也可直接指向逐格目录
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, PngImagePlugin

import pet_atlas_spec as spec
from verify_pet_atlas import verify_atlas


def _assemble_from_rows(directory: Path) -> Image.Image:
    """把 12 张行条按 row.row 拼成整图。"""
    canvas = Image.new("RGBA", (spec.ATLAS_WIDTH, spec.ATLAS_HEIGHT), (0, 0, 0, 0))
    for row in spec.ROWS:
        path = directory / f"row-{row.row:02d}.png"
        if not path.exists():
            raise SystemExit(f"缺少行文件: {path}")
        strip = Image.open(path).convert("RGBA")
        if strip.size != (spec.ATLAS_WIDTH, spec.CELL_HEIGHT):
            raise SystemExit(
                f"{path} 尺寸应为 {spec.ATLAS_WIDTH}x{spec.CELL_HEIGHT}，实际 {strip.size}"
            )
        canvas.paste(strip, (0, row.row * spec.CELL_HEIGHT))
    return canvas


def _assemble_from_cells(directory: Path) -> Image.Image:
    """把逐格 PNG 按 row/col 拼成整图。"""
    canvas = Image.new("RGBA", (spec.ATLAS_WIDTH, spec.ATLAS_HEIGHT), (0, 0, 0, 0))
    for row in spec.ROWS:
        for col in range(row.frames):
            path = directory / f"row-{row.row:02d}-col-{col:02d}.png"
            if not path.exists():
                raise SystemExit(f"缺少格文件: {path}")
            cell = Image.open(path).convert("RGBA")
            if cell.size != (spec.CELL_WIDTH, spec.CELL_HEIGHT):
                raise SystemExit(
                    f"{path} 尺寸应为 {spec.CELL_WIDTH}x{spec.CELL_HEIGHT}，实际 {cell.size}"
                )
            canvas.paste(cell, (col * spec.CELL_WIDTH, row.row * spec.CELL_HEIGHT))
    return canvas


def load_source(source: Path) -> Image.Image:
    """按整图 / rows 子目录 / cells 子目录顺序识别输入形态。

    同时兼容「父目录含 rows|cells」与「直接指向 rows|cells 目录」两种传参，
    避免用户按文档写 `--source asset/rows` 时多套一层目录导致找不到文件。
    """
    if source.is_file():
        return Image.open(source).convert("RGBA")
    if source.is_dir():
        if (source / "rows").is_dir():
            return _assemble_from_rows(source / "rows")
        if (source / "cells").is_dir():
            return _assemble_from_cells(source / "cells")
        # 直接指向分行/逐格目录的情况
        if (source / "row-00.png").exists():
            return _assemble_from_rows(source)
        if (source / "row-00-col-00.png").exists():
            return _assemble_from_cells(source)
    raise SystemExit(f"无法识别的素材目录: {source}")


def build_hitboxes(atlas: Image.Image) -> dict:
    """按格取 alpha 包络，向内收 2px 作为点击热区。

    坐标以单元格左上角为原点，右/下边界为 exclusive，与 Canvas 常用语义一致。
    """
    cells: dict[str, list[int]] = {}
    for row in spec.ROWS:
        for col in range(row.frames):
            left = col * spec.CELL_WIDTH
            top = row.row * spec.CELL_HEIGHT
            cell = atlas.crop(
                (left, top, left + spec.CELL_WIDTH, top + spec.CELL_HEIGHT)
            )
            box = cell.getchannel("A").point(
                lambda value: 255 if value > spec.ALPHA_THRESHOLD else 0
            ).getbbox()
            if box is None:
                continue
            x1, y1, x2, y2 = box
            inset = 2
            # 保底 1px 宽高，避免亚像素内容内收后出现负尺寸
            cells[f"{row.row}-{col}"] = [
                min(x1 + inset, spec.CELL_WIDTH - 1),
                min(y1 + inset, spec.CELL_HEIGHT - 1),
                max(x2 - inset, x1 + inset + 1),
                max(y2 - inset, y1 + inset + 1),
            ]
    return {
        "cellWidth": spec.CELL_WIDTH,
        "cellHeight": spec.CELL_HEIGHT,
        "cells": cells,
    }


def build_contact_sheet(atlas: Image.Image, scale: int = 4) -> Image.Image:
    """缩略总览：按行序平铺全部帧，便于人工验收行序与逐帧差异。"""
    thumb_w = spec.CELL_WIDTH // scale
    thumb_h = spec.CELL_HEIGHT // scale
    sheet = Image.new(
        "RGBA",
        (thumb_w * max(r.frames for r in spec.ROWS), thumb_h * len(spec.ROWS)),
        (24, 24, 28, 255),
    )
    for row in spec.ROWS:
        for col in range(row.frames):
            cell = atlas.crop(
                (
                    col * spec.CELL_WIDTH,
                    row.row * spec.CELL_HEIGHT,
                    (col + 1) * spec.CELL_WIDTH,
                    (row.row + 1) * spec.CELL_HEIGHT,
                )
            )
            sheet.paste(
                cell.resize((thumb_w, thumb_h), Image.LANCZOS),
                (col * thumb_w, row.row * thumb_h),
            )
    ImageDraw.Draw(sheet).rectangle(
        (0, 0, sheet.width - 1, sheet.height - 1), outline=(80, 80, 90, 255)
    )
    return sheet


def _write_pet_manifest(path: Path) -> None:
    """写 Codex v2 兼容的 pet.json（根目录与 codex 派生包共用）。"""
    path.write_text(
        json.dumps(
            {
                "id": "quin",
                "displayName": "Quin",
                "description": "A plush mecha companion for Quin Work.",
                "spriteVersionNumber": 2,
                "spritesheetPath": "spritesheet.png",
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )


def _save_png(image: Image.Image, path: Path) -> None:
    """写出 8bit RGBA 非隔行 PNG，并写入 sRGB 色彩空间标记。"""
    metadata = PngImagePlugin.PngInfo()
    metadata.add(b"sRGB", b"\x00")
    image.save(path, format="PNG", pnginfo=metadata, interlace=False)


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args(argv[1:])

    source = Path(args.source)
    out = Path(args.out)
    atlas = load_source(source)

    report = verify_atlas(atlas)
    if not report["ok"]:
        sys.stdout.write(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        return 1

    out.mkdir(parents=True, exist_ok=True)
    _save_png(atlas, out / "spritesheet.png")

    # 根目录 manifest：输出目录本身即可作为标准 Codex 宠物包使用
    _write_pet_manifest(out / "pet.json")

    codex_dir = out / "codex"
    codex_dir.mkdir(exist_ok=True)
    _save_png(
        atlas.crop((0, 0, spec.ATLAS_WIDTH, spec.CODEX_HEIGHT)),
        codex_dir / "spritesheet.png",
    )
    _write_pet_manifest(codex_dir / "pet.json")

    (out / "quin-pet.json").write_text(
        json.dumps(
            {
                "cellWidth": spec.CELL_WIDTH,
                "cellHeight": spec.CELL_HEIGHT,
                "columns": spec.COLUMNS,
                "rows": [
                    {
                        "row": row.row,
                        "key": row.key,
                        "frames": row.frames,
                        "durationsMs": list(row.durations_ms),
                        "loop": row.loop,
                        "static": row.static,
                    }
                    for row in spec.ROWS
                ],
                "lookDegrees": list(spec.LOOK_DEGREES),
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    (out / "atlas-hitboxes.json").write_text(
        json.dumps(build_hitboxes(atlas), separators=(",", ":")), encoding="utf-8"
    )
    build_contact_sheet(atlas).save(out / "contact-sheet.png", format="PNG")

    sys.stdout.write(
        json.dumps({"ok": True, "out": str(out)}, ensure_ascii=False) + "\n"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))

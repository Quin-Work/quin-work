# -*- coding: utf-8 -*-
"""minimax 交付包的自包含重建入口。

用法：
    python minimax/tools/build_atlas.py            # 就地重建 minimax/atlas-source.png 与 minimax/rows/
    python minimax/tools/build_atlas.py --out DIR  # 输出到其它目录

底层实现复用仓库脚本 scripts/quin_atlas_art.py（绿幕抠图 → 锚点归一 →
逐行动作 → 16 向视线 → 8×12 图集），原始 AI 素材放在 minimax/raw/。
"""
from __future__ import annotations

import sys
from pathlib import Path


def _repo_root() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "scripts" / "quin_atlas_art.py").exists():
            return parent
    raise SystemExit("找不到仓库根目录（缺少 scripts/quin_atlas_art.py）")


ROOT = _repo_root()
sys.path.insert(0, str(ROOT / "scripts"))

import quin_atlas_art as art  # noqa: E402

PACKAGE = Path(__file__).resolve().parents[1]


def main(argv: list[str]) -> int:
    raw = PACKAGE / "raw"
    out = PACKAGE
    args = list(argv[1:])
    if "--out" in args:
        index = args.index("--out")
        out = Path(args[index + 1]).resolve()
        del args[index:index + 2]
    if "--raw" in args:
        index = args.index("--raw")
        raw = Path(args[index + 1]).resolve()
        del args[index:index + 2]

    atlas, strips = art.build_atlas(raw)
    art.save_png(atlas, out / "atlas-source.png")
    for index, strip in enumerate(strips):
        art.save_png(strip, out / "rows" / f"row-{index:02d}.png")
    print(f"written: {out / 'atlas-source.png'} ({atlas.width}x{atlas.height})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))

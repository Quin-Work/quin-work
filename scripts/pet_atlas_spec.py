# scripts/pet_atlas_spec.py
"""Codex v2 宠物图集契约常量。

这是 Python 侧的唯一真相；build_pet_atlas.py 会把它写成 quin-pet.json，
TS 侧 packages/shared/src/desktop-pet-atlas.ts 保持同值，由
packages/desktop/test/petAtlasContract.test.ts 做一致性校验。
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Final

CELL_WIDTH: Final = 192
CELL_HEIGHT: Final = 208
COLUMNS: Final = 8
QUIN_ROWS: Final = 12
ATLAS_WIDTH: Final = CELL_WIDTH * COLUMNS      # 1536
ATLAS_HEIGHT: Final = CELL_HEIGHT * QUIN_ROWS  # 2496
CODEX_ROWS: Final = 11
CODEX_HEIGHT: Final = CELL_HEIGHT * CODEX_ROWS  # 2288

# 锚点约束：以单元格左上角为原点
CENTER_X: Final = 96
FOOT_BASELINE_Y: Final = 190
SAFE_BOX: Final = (16, 8, 176, 192)  # left, top, right, bottom
EDGE_MARGIN: Final = 6
ALPHA_THRESHOLD: Final = 8

# 主体高度容差与对齐要求
HEIGHT_TOLERANCE: Final = 0.03
CENTER_TOLERANCE_PX: Final = 2
BASELINE_TOLERANCE_PX: Final = 2

# 视线行与 idle 首帧的最大差异占比（只允许瞳孔区域变化）
LOOK_DIFF_RATIO: Final = 0.15
LOOK_DIFF_MAX_Y: Final = 110


@dataclass(frozen=True)
class RowSpec:
    """单行动画定义。frames 之外的单元格必须完全透明。"""

    row: int
    key: str
    frames: int
    durations_ms: tuple[int, ...]
    loop: bool
    static: bool = False

    @property
    def total_ms(self) -> int:
        return sum(self.durations_ms)


#: 行序与 Codex v2 契约一致；第 11 行 sleeping 是 Quin 扩展。
ROWS: Final[tuple[RowSpec, ...]] = (
    RowSpec(0, "idle", 6, (280, 110, 110, 140, 140, 320), True),
    RowSpec(1, "running-right", 8, (120,) * 7 + (220,), True),
    RowSpec(2, "running-left", 8, (120,) * 7 + (220,), True),
    RowSpec(3, "waving", 4, (140, 140, 140, 280), False),
    RowSpec(4, "jumping", 5, (140, 140, 140, 140, 280), False),
    RowSpec(5, "failed", 8, (140,) * 7 + (240,), False),
    RowSpec(6, "waiting", 6, (150,) * 5 + (260,), True),
    RowSpec(7, "running", 6, (120,) * 5 + (220,), True),
    RowSpec(8, "review", 6, (150,) * 5 + (280,), True),
    RowSpec(9, "look-000", 8, (0,) * 8, False, static=True),
    RowSpec(10, "look-180", 8, (0,) * 8, False, static=True),
    RowSpec(11, "sleeping", 8, (300,) * 7 + (420,), True),
)

#: 视线角度分档：000° 为正上方，顺时针每 22.5° 一档。
LOOK_DEGREES: Final[tuple[float, ...]] = tuple(i * 22.5 for i in range(16))

#: 必须与 idle 保持同一主体高度、质心与基线的行（含两条视线行）。
ALIGNED_ROWS: Final[frozenset[int]] = frozenset({0, 1, 2, 3, 5, 6, 7, 8, 9, 10})
#: 必须脚底踩在 190 的行（jumping 允许离地）。
GROUNDED_ROWS: Final[frozenset[int]] = ALIGNED_ROWS

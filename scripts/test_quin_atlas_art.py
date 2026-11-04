"""Quin 生成美术后处理的单元测试。"""
from __future__ import annotations

import unittest

import numpy as np
from PIL import Image

from quin_atlas_art import key_out_green, normalize_sprite


class ChromaKeyTests(unittest.TestCase):
    def test_green_is_transparent_and_white_plush_is_preserved(self) -> None:
        pixels = np.zeros((5, 5, 4), dtype=np.uint8)
        pixels[:, :, :3] = (0, 255, 0)
        pixels[:, :, 3] = 255
        pixels[2, 2] = (240, 238, 230, 255)
        result = key_out_green(Image.fromarray(pixels, "RGBA"))
        self.assertEqual(result.getpixel((0, 0))[3], 0)
        self.assertEqual(result.getpixel((2, 2)), (240, 238, 230, 255))


class AnchorTests(unittest.TestCase):
    def test_normalized_sprite_has_expected_height_baseline_and_center(self) -> None:
        source = Image.new("RGBA", (40, 80), (240, 238, 230, 255))
        result = normalize_sprite(source, height=168)
        alpha = result.getchannel("A")
        box = alpha.getbbox()
        self.assertIsNotNone(box)
        assert box is not None
        self.assertEqual(box[3] - box[1], 168)
        self.assertEqual(box[3] - 1, 190)
        self.assertAlmostEqual((box[0] + box[2] - 1) / 2, 96, delta=1)


if __name__ == "__main__":
    unittest.main()

import assert from "node:assert/strict";
import test from "node:test";
import {
  LOOK_KEY_NONE,
  resolveLookUpdate,
} from "../src/main/desktopPet/desktopPetLook.js";

test("视线档位按 22.5 度分档并映射到行 9/10", () => {
  // 正上方 0° → 行 9 第 0 列。
  const up = resolveLookUpdate(null, { dx: 0, dy: -100 });
  assert.deepEqual(up.cell, { row: 9, col: 0 });
  assert.equal(up.key, "9-0");

  // 正右 90° → 行 9 第 4 列。
  const right = resolveLookUpdate(null, { dx: 100, dy: 0 });
  assert.deepEqual(right.cell, { row: 9, col: 4 });

  // 正下 180° → 行 10 第 0 列。
  const down = resolveLookUpdate(null, { dx: 0, dy: 100 });
  assert.deepEqual(down.cell, { row: 10, col: 0 });

  // 337.5°（左侧偏上）→ 行 10 最后一列，验证跨 0° 环绕。
  const wrapped = resolveLookUpdate(null, { dx: -38.27, dy: -92.39 });
  assert.deepEqual(wrapped.cell, { row: 10, col: 7 });
});

test("同一档位不重复下发，跨档位才下发", () => {
  const first = resolveLookUpdate(null, { dx: 0, dy: -100 });
  assert.equal(first.changed, true);

  // 角度仍在 0° 档内（5.7°）时不得重复下发。
  const same = resolveLookUpdate(first.key, { dx: 10, dy: -100 });
  assert.equal(same.changed, false);
  assert.equal(same.key, first.key);

  // 进入 90° 档后必须下发一次。
  const next = resolveLookUpdate(same.key, { dx: 100, dy: 0 });
  assert.equal(next.changed, true);
  assert.equal(next.key, "9-4");

  // 再回到同一档不重复。
  assert.equal(resolveLookUpdate(next.key, { dx: 100, dy: 5 }).changed, false);
});

test("最大跟随距离：800 跟随，801 回落 null 且只下发一次", () => {
  const edge = resolveLookUpdate(null, { dx: 800, dy: 0 });
  assert.deepEqual(edge.cell, { row: 9, col: 4 });
  assert.equal(edge.key, "9-4");

  const tooFar = resolveLookUpdate(edge.key, { dx: 801, dy: 0 });
  assert.equal(tooFar.cell, null);
  assert.equal(tooFar.key, LOOK_KEY_NONE);
  assert.equal(tooFar.changed, true);

  // 保持超距时不重复下发，与死区语义一致。
  assert.equal(resolveLookUpdate(LOOK_KEY_NONE, { dx: 801, dy: 0 }).changed, false);
});

test("死区与窗口外回落到 null，且 null 档位也只下发一次", () => {
  // 死区（距离 <= 30px）→ 正面。
  const deadzone = resolveLookUpdate("9-4", { dx: 10, dy: 10 });
  assert.equal(deadzone.cell, null);
  assert.equal(deadzone.key, LOOK_KEY_NONE);
  assert.equal(deadzone.changed, true);

  // 仍处于死区/窗口外时不重复下发。
  assert.equal(resolveLookUpdate(deadzone.key, { dx: 0, dy: 0 }).changed, false);
  assert.equal(resolveLookUpdate(deadzone.key, null).changed, false);

  // 从死区重新获得方向时再次下发。
  assert.equal(
    resolveLookUpdate(LOOK_KEY_NONE, { dx: 0, dy: -100 }).changed,
    true,
  );
});

test("屏幕像素偏移按 petScale 换算为源像素，阈值语义固定为源像素", () => {
  // 同一源像素偏移，在不同缩放下对应的屏幕偏移不同；判定结果必须一致。
  // 用 29/31、799/801 而非边界值本身，避开 1.2 倍率下浮点乘除的 1ulp 误差。
  const atScale = (sourceDx: number, scale: number) =>
    resolveLookUpdate(null, { dx: sourceDx * scale, dy: 0 }, scale);

  for (const scale of [0.5, 1.2]) {
    // 源 29px 在死区内 → 正面；源 31px 已出死区 → 正右（行 9 第 4 列）。
    assert.equal(atScale(29, scale).cell, null, `scale=${scale} 死区内`);
    assert.deepEqual(atScale(31, scale).cell, { row: 9, col: 4 }, `scale=${scale} 死区外`);
    // 源 799px 仍在跟随上限内；801px 超距回落。
    assert.deepEqual(atScale(799, scale).cell, { row: 9, col: 4 }, `scale=${scale} 上限内`);
    assert.equal(atScale(801, scale).cell, null, `scale=${scale} 超距`);
  }

  // 非法倍率按 1 处理，不能除零产生 Infinity 而误判为超距。
  assert.deepEqual(
    resolveLookUpdate(null, { dx: 100, dy: 0 }, 0).cell,
    { row: 9, col: 4 },
  );
  assert.deepEqual(
    resolveLookUpdate(null, { dx: 100, dy: 0 }, Number.NaN).cell,
    { row: 9, col: 4 },
  );
});

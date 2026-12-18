import assert from "node:assert/strict";
import test from "node:test";
import { computeScrollAdvance } from "@quin/shared";

function makeFrame(width: number, height: number, rowPainter: (row: number) => number): Uint8Array {
  const bytes = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const value = rowPainter(y);
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      bytes[offset] = value;
      bytes[offset + 1] = (value * 3) % 256;
      bytes[offset + 2] = (value * 7) % 256;
      bytes[offset + 3] = 255;
    }
  }
  return bytes;
}

test("向下滚动 d 行后匹配出新增行数 d", () => {
  const width = 8;
  const height = 40;
  const prev = makeFrame(width, height, (row) => (row * 13) % 251);
  const scroll = 9;
  const next = makeFrame(width, height, (row) =>
    row < height - scroll ? (row + scroll) * 13 % 251 : 200 + (row % 30),
  );
  const result = computeScrollAdvance(prev, next, width, height);
  assert.equal(result.matched, true);
  assert.equal(result.advance, scroll);
});

test("画面完全没变化时返回 advance=0 且算作匹配", () => {
  const frame = makeFrame(6, 20, (row) => row * 9);
  const result = computeScrollAdvance(frame, frame.slice(), 6, 20);
  assert.equal(result.matched, true);
  assert.equal(result.advance, 0);
});

test("内容毫不相干的帧判为未匹配", () => {
  const prev = makeFrame(6, 20, (row) => row * 9);
  const next = makeFrame(6, 20, (row) => 250 - row * 7);
  const result = computeScrollAdvance(prev, next, 6, 20);
  assert.equal(result.matched, false);
});

test("字节长度不足或尺寸非法时判为未匹配", () => {
  const prev = new Uint8Array(16);
  assert.equal(computeScrollAdvance(prev, prev, 8, 8).matched, false);
  assert.equal(computeScrollAdvance(new Uint8Array(0), new Uint8Array(0), 0, 0).matched, false);
});

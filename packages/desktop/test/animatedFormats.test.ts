import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import test from "node:test";
import {
  encodeGif,
  muxAnimatedWebp,
  muxApng,
  type RgbaFrame,
} from "../src/renderer/src/recording/animatedFormats.js";

function solidFrame(width: number, height: number, rgba: [number, number, number], delayMs: number): RgbaFrame {
  const bytes = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    bytes[i * 4] = rgba[0];
    bytes[i * 4 + 1] = rgba[1];
    bytes[i * 4 + 2] = rgba[2];
    bytes[i * 4 + 3] = 255;
  }
  return { rgba: bytes, width, height, delayMs };
}

/** 仅用于测试的最小 GIF LZW 解码器（LSB 优先，按子块读取）。 */
function decodeGifLzw(data: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let dict: number[][] = [];
  const resetDict = () => {
    dict = [];
    for (let i = 0; i < clearCode; i += 1) dict.push([i]);
    dict.push([], []);
    codeSize = minCodeSize + 1;
  };
  resetDict();
  let bitPos = 0;
  const readCode = (): number => {
    let value = 0;
    for (let i = 0; i < codeSize; i += 1) {
      const byte = data[bitPos >> 3] ?? 0;
      const bit = (byte >> (bitPos & 7)) & 1;
      value |= bit << i;
      bitPos += 1;
    }
    return value;
  };
  const out: number[] = [];
  let previous: number[] | null = null;
  while (true) {
    const code = readCode();
    if (code === clearCode) {
      resetDict();
      previous = null;
      continue;
    }
    if (code === endCode) break;
    let entry: number[];
    if (code < dict.length) {
      entry = dict[code] as number[];
    } else if (previous) {
      entry = [...previous, previous[0] as number];
    } else {
      break;
    }
    out.push(...entry);
    if (previous) {
      dict.push([...previous, entry[0] as number]);
      if (dict.length === 1 << codeSize && codeSize < 12) codeSize += 1;
    }
    previous = entry;
  }
  return out;
}

function readSubBlocks(data: Uint8Array, start: number): { bytes: Uint8Array; next: number } {
  const parts: number[] = [];
  let offset = start;
  while (true) {
    const size = data[offset] ?? 0;
    offset += 1;
    if (size === 0) break;
    for (let i = 0; i < size; i += 1) parts.push(data[offset + i] as number);
    offset += size;
  }
  return { bytes: Uint8Array.from(parts), next: offset };
}

test("GIF 编码：文件头、循环扩展、调色板索引 LZW 往返正确", () => {
  const gif = encodeGif([
    solidFrame(2, 2, [255, 0, 0], 100),
    solidFrame(2, 2, [0, 0, 255], 100),
  ]);
  assert.equal(String.fromCharCode(...gif.subarray(0, 6)), "GIF89a");
  assert.equal(gif[6]! | (gif[7]! << 8), 2);
  assert.equal(gif[8]! | (gif[9]! << 8), 2);
  assert.equal(gif[gif.length - 1], 0x3b);
  assert.ok(Buffer.from(gif).includes(Buffer.from("NETSCAPE2.0")));
  // 解析第一帧：header(13)+GCT(768)+netscape(19)+GCE(8)+descriptor(10) 之后是 LZW 最小码长。
  let offset = 13 + 768;
  // netscape 扩展：0x21 0xff 0x0b + 11 字节名 + 0x03 0x01 + 2 字节循环 + 0x00 = 19
  offset += 19;
  offset += 8; // GCE
  assert.equal(gif[offset], 0x2c);
  offset += 10; // image descriptor
  const minCodeSize = gif[offset]!;
  offset += 1;
  assert.equal(minCodeSize, 8);
  const { bytes, next } = readSubBlocks(gif, offset);
  const indexes = decodeGifLzw(bytes, minCodeSize);
  assert.deepEqual(indexes.slice(0, 4), [180, 180, 180, 180]); // 红 255 → 5*36
  // 第二帧：从 next 之后继续（GCE 8 + descriptor 10 + minCodeSize 1）
  offset = next + 8 + 10 + 1;
  const second = readSubBlocks(gif, offset);
  assert.deepEqual(decodeGifLzw(second.bytes, 8).slice(0, 4), [5, 5, 5, 5]); // 蓝 255 → 5
});

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  new DataView(out.buffer).setUint32(0, data.length, false);
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  // 测试里不需要真实 CRC 正确性，只要 chunk 结构可被 mux 解析；写 0 即可。
  return out;
}

function makeTinyPng(width: number, height: number, rgba: [number, number, number, number]): Uint8Array {
  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = new Uint8Array(height * (1 + width * 4));
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const offset = rowStart + 1 + x * 4;
      raw[offset] = rgba[0];
      raw[offset + 1] = rgba[1];
      raw[offset + 2] = rgba[2];
      raw[offset + 3] = rgba[3];
    }
  }
  const idat = new Uint8Array(deflateSync(Buffer.from(raw)));
  const parts = [signature, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function listPngChunkTypes(png: Uint8Array): string[] {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const types: string[] = [];
  let offset = 8;
  while (offset + 8 <= png.length) {
    const length = view.getUint32(offset, false);
    types.push(String.fromCharCode(png[offset + 4]!, png[offset + 5]!, png[offset + 6]!, png[offset + 7]!));
    offset += 12 + length;
  }
  return types;
}

test("APNG 封装：2 帧输出 acTL/fcTL/fdAT 结构", () => {
  const frame = makeTinyPng(2, 2, [255, 0, 0, 255]);
  const apng = muxApng(
    [
      { png: frame, delayMs: 50 },
      { png: frame, delayMs: 50 },
    ],
    0,
  );
  assert.deepEqual(listPngChunkTypes(apng), [
    "IHDR",
    "acTL",
    "fcTL",
    "IDAT",
    "fcTL",
    "fdAT",
    "IEND",
  ]);
  // 找到 acTL 数据：帧数=2、循环=0
  const view = new DataView(apng.buffer, apng.byteOffset, apng.byteLength);
  let offset = 8;
  while (offset + 8 <= apng.length) {
    const length = view.getUint32(offset, false);
    const type = String.fromCharCode(apng[offset + 4]!, apng[offset + 5]!, apng[offset + 6]!, apng[offset + 7]!);
    if (type === "acTL") {
      assert.equal(view.getUint32(offset + 8, false), 2);
      assert.equal(view.getUint32(offset + 12, false), 0);
      break;
    }
    offset += 12 + length;
  }
});

function riffChunk(id: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(8 + data.length + (data.length & 1));
  for (let i = 0; i < 4; i += 1) out[i] = id.charCodeAt(i);
  new DataView(out.buffer).setUint32(4, data.length, true);
  out.set(data, 8);
  return out;
}

function makeTinyWebp(): Uint8Array {
  const body = riffChunk("VP8 ", Uint8Array.from([0x10, 0x00, 0x00, 0x9d, 0x01, 0x2a, 0x01, 0x00]));
  const out = new Uint8Array(12 + body.length);
  for (const [i, ch] of Array.from("RIFF").entries()) out[i] = ch.charCodeAt(0);
  new DataView(out.buffer).setUint32(4, 4 + body.length, true);
  for (const [i, ch] of Array.from("WEBP").entries()) out[8 + i] = ch.charCodeAt(0);
  out.set(body, 12);
  return out;
}

test("动画 WebP 封装：VP8X 动画标志、ANIM、每帧 ANMF", () => {
  const frame = makeTinyWebp();
  const webp = muxAnimatedWebp(
    [
      { webp: frame, delayMs: 80 },
      { webp: frame, delayMs: 120 },
    ],
    640,
    360,
    0,
  );
  assert.equal(String.fromCharCode(...webp.subarray(0, 4)), "RIFF");
  assert.equal(String.fromCharCode(...webp.subarray(8, 12)), "WEBP");
  const view = new DataView(webp.buffer, webp.byteOffset, webp.byteLength);
  const chunkIds: string[] = [];
  let offset = 12;
  while (offset + 8 <= webp.length) {
    const id = String.fromCharCode(webp[offset]!, webp[offset + 1]!, webp[offset + 2]!, webp[offset + 3]!);
    const size = view.getUint32(offset + 4, true);
    chunkIds.push(id);
    if (id === "VP8X") {
      assert.equal((webp[offset + 8] ?? 0) & 0x02, 0x02); // 动画标志
      // 画布尺寸（24 位小端，减 1）
      const width = (webp[offset + 12] ?? 0) | ((webp[offset + 13] ?? 0) << 8) | ((webp[offset + 14] ?? 0) << 16);
      const height = (webp[offset + 15] ?? 0) | ((webp[offset + 16] ?? 0) << 8) | ((webp[offset + 17] ?? 0) << 16);
      assert.equal(width, 639);
      assert.equal(height, 359);
    }
    if (id === "ANMF") {
      const duration = (webp[offset + 8 + 12] ?? 0) | ((webp[offset + 8 + 13] ?? 0) << 8) | ((webp[offset + 8 + 14] ?? 0) << 16);
      assert.ok(duration === 80 || duration === 120);
    }
    offset += 8 + size + (size & 1);
  }
  assert.deepEqual(chunkIds.filter((id) => id === "ANMF").length, 2);
  assert.ok(chunkIds.includes("ANIM"));
});

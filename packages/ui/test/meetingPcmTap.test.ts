import { describe, expect, it } from "vitest";
import { splitPcmChunks } from "@/v4/meeting/meetingPcmTap.js";

describe("会议 PCM 分块", () => {
  it("按块大小切分并保留余量", () => {
    const { chunks, carry } = splitPcmChunks(new Float32Array(0), new Float32Array(10_000), 4_000);
    expect(chunks.map((chunk) => chunk.length)).toEqual([4_000, 4_000]);
    expect(carry.length).toBe(2_000);
  });

  it("跨多次喂入保持连续", () => {
    let carry = new Float32Array(0);
    const chunks: Float32Array[] = [];
    for (let index = 0; index < 5; index += 1) {
      const next = splitPcmChunks(carry, new Float32Array(1_500), 4_000);
      carry = next.carry;
      chunks.push(...next.chunks);
    }
    expect(chunks.map((chunk) => chunk.length)).toEqual([4_000]);
    expect(carry.length).toBe(3_500);
  });

  it("样本不足一块时不产生数据", () => {
    const { chunks, carry } = splitPcmChunks(new Float32Array(0), new Float32Array(1_000), 4_000);
    expect(chunks).toHaveLength(0);
    expect(carry.length).toBe(1_000);
  });

  it("空输入原样返回余量", () => {
    const carry = new Float32Array(500);
    const result = splitPcmChunks(carry, new Float32Array(0), 4_000);
    expect(result.chunks).toHaveLength(0);
    expect(result.carry).toBe(carry);
  });
});

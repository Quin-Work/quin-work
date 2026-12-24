import { describe, expect, it } from "vitest";
import {
  SPEAKER_JOIN_THRESHOLD,
  SPEAKER_NEW_MIN_SECONDS,
  SPEAKER_SHOWN_AFTER,
  SPEAKER_STRAY_MAX_LINES,
  SPEAKER_STRAY_MERGE_THRESHOLD,
  SPEAKER_STRAY_QUIET_LINES,
  SpeakerClusterer,
  cosineSimilarity,
  normalizeEmbedding,
} from "../src/main/meeting/meetingSpeakerClusterer.js";

/** 构造单位向量：给定角度返回 2 维单位向量。 */
function unit(angleRad: number): Float32Array {
  return new Float32Array([Math.cos(angleRad), Math.sin(angleRad)]);
}

describe("说话人聚类器 SpeakerClusterer", () => {
  it("常量阈值与 huiyi 对齐", () => {
    expect(SPEAKER_JOIN_THRESHOLD).toBe(0.55);
    expect(SPEAKER_NEW_MIN_SECONDS).toBe(2.0);
    expect(SPEAKER_STRAY_MAX_LINES).toBe(3);
    expect(SPEAKER_STRAY_QUIET_LINES).toBe(10);
    expect(SPEAKER_STRAY_MERGE_THRESHOLD).toBe(0.55);
    expect(SPEAKER_SHOWN_AFTER).toBe(2);
  });

  it("cosineSimilarity 处理空向量、维度不一致与零向量", () => {
    const a = new Float32Array([1, 0]);
    expect(cosineSimilarity(a, a)).toBeCloseTo(1, 6);
    expect(cosineSimilarity(a, new Float32Array([0, 1]))).toBeCloseTo(0, 6);
    expect(cosineSimilarity(new Float32Array(), a)).toBe(0);
    expect(cosineSimilarity(a, new Float32Array([1, 0, 0]))).toBe(0);
    expect(cosineSimilarity(new Float32Array([0, 0]), a)).toBe(0);
  });

  it("normalizeEmbedding 归一化单位向量，零向量返回 null", () => {
    const normalized = normalizeEmbedding([3, 4]);
    expect(normalized).not.toBeNull();
    expect(normalized![0]).toBeCloseTo(0.6, 6);
    expect(normalized![1]).toBeCloseTo(0.8, 6);
    expect(normalizeEmbedding([0, 0, 0])).toBeNull();
  });

  it("同向量句三次归入同一簇", () => {
    const clusterer = new SpeakerClusterer();
    const v = unit(0.3);
    const first = clusterer.label(v, 2.5);
    const second = clusterer.label(v, 1.0);
    const third = clusterer.label(v, 0.5);
    expect(first.cluster).toBe(0);
    expect(second.cluster).toBe(0);
    expect(third.cluster).toBe(0);
    expect(clusterer.clusterCount).toBe(1);
  });

  it("低相似的长句（≥2 秒）开新簇", () => {
    const clusterer = new SpeakerClusterer();
    const a = unit(0);
    const b = unit(Math.PI / 2); // 与 a 余弦为 0，低于阈值
    expect(clusterer.label(a, 2.5).cluster).toBe(0);
    expect(clusterer.label(b, 2.5).cluster).toBe(1);
    expect(clusterer.clusterCount).toBe(2);
  });

  it("低相似的短句（<2 秒）不建簇也不标注", () => {
    const clusterer = new SpeakerClusterer();
    const a = unit(0);
    const b = unit(Math.PI / 2);
    expect(clusterer.label(a, 2.5).cluster).toBe(0);
    const short = clusterer.label(b, 1.5);
    expect(short.cluster).toBeNull();
    expect(clusterer.clusterCount).toBe(1);
  });

  it("散簇静默 10 句后折叠进相近主簇", () => {
    // joinAt 抬到 0.7：首发向量与主簇向量余弦 0.6，不足以直接归入，从而形成 1 句散簇；
    // 主簇连续 10 句后，散簇静默满 10 句，余弦 0.6 ≥ 0.55 折叠进主簇。
    const clusterer = new SpeakerClusterer({ joinAt: 0.7 });
    const strayVec = unit(0);
    const mainVec = unit(Math.acos(0.6)); // 与 strayVec 余弦恰为 0.6
    expect(clusterer.label(strayVec, 3).cluster).toBe(0);
    let folded: Array<{ from: number; into: number }> = [];
    for (let index = 0; index < 10; index += 1) {
      const result = clusterer.label(mainVec, 3);
      if (result.cluster !== 1) {
        throw new Error(`第 ${index + 1} 句主簇句子应归入簇 1，实际为 ${String(result.cluster)}`);
      }
      folded = result.folded;
    }
    expect(folded).toContainEqual({ from: 0, into: 1 });
    // 折叠后原散簇不再参与匹配
    expect(clusterer.centroid(0)).toBeNull();
  });

  it("centroid 返回单位向量，不存在的簇返回 null", () => {
    const clusterer = new SpeakerClusterer();
    expect(clusterer.centroid(0)).toBeNull();
    clusterer.label(new Float32Array([3, 4]), 3);
    clusterer.label(new Float32Array([2, 0]), 3);
    const centroid = clusterer.centroid(0);
    expect(centroid).not.toBeNull();
    const norm = Math.sqrt(centroid!.reduce((sum, value) => sum + value * value, 0));
    expect(norm).toBeCloseTo(1, 5);
    expect(clusterer.centroid(99)).toBeNull();
  });

  it("merge 将源簇并入目标簇，源簇清空", () => {
    const clusterer = new SpeakerClusterer();
    const a = unit(0);
    const b = unit(Math.PI / 2);
    clusterer.label(a, 2.5);
    clusterer.label(b, 2.5);
    clusterer.merge(1, 0);
    expect(clusterer.centroid(1)).toBeNull();
    expect(clusterer.centroid(0)).not.toBeNull();
  });
});

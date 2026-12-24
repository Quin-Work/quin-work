import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { MeetingVoiceProfile } from "@quin/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  MeetingVoiceLibrary,
  VOICE_LIBRARY_AUTO_MARGIN,
  VOICE_LIBRARY_AUTO_MIN_SIMILARITY,
  VOICE_LIBRARY_SUGGEST_MARGIN,
  VOICE_LIBRARY_SUGGEST_MIN_SIMILARITY,
  findVoiceMatch,
  matchVoiceLibrary,
} from "../src/main/meeting/meetingVoiceLibrary.js";

/** 构造 2 维单位向量：给定角度返回余弦/正弦分量。 */
function unit(angleRad: number): Float32Array {
  return new Float32Array([Math.cos(angleRad), Math.sin(angleRad)]);
}

/** 构造声纹档案（可直接喂给纯函数测试）。 */
function makeProfile(id: string, name: string, angleRad: number, samples = 1): MeetingVoiceProfile {
  const vec = unit(angleRad);
  return {
    id,
    name,
    embedding: Array.from(vec),
    samples,
    updatedAtMs: 1000,
  };
}

/** 向量模长。 */
function normOf(values: ArrayLike<number>): number {
  let sum = 0;
  for (let index = 0; index < values.length; index += 1) sum += values[index]! * values[index]!;
  return Math.sqrt(sum);
}

describe("声纹库常量", () => {
  it("阈值与边距常量符合计划", () => {
    expect(VOICE_LIBRARY_AUTO_MIN_SIMILARITY).toBe(0.62);
    expect(VOICE_LIBRARY_AUTO_MARGIN).toBe(0.05);
    expect(VOICE_LIBRARY_SUGGEST_MIN_SIMILARITY).toBe(0.55);
    expect(VOICE_LIBRARY_SUGGEST_MARGIN).toBe(0.08);
  });
});

describe("findVoiceMatch 纯函数", () => {
  it("空候选返回 null", () => {
    expect(findVoiceMatch([], unit(0), { minSimilarity: 0.5, margin: 0.05 })).toBeNull();
  });

  it("单候选时第二名按 0 处理：top - 0 >= margin 才命中", () => {
    // 与 unit(0) 相似度 = cos(acos(0.58)) = 0.58
    const target = unit(0);
    const profiles = [makeProfile("a", "甲", Math.acos(0.58))];
    // 0.58 - 0 = 0.58 >= 0.5 → 命中
    const hit = findVoiceMatch(profiles, target, { minSimilarity: 0.5, margin: 0.5 });
    expect(hit?.profile.id).toBe("a");
    expect(hit?.similarity).toBeCloseTo(0.58, 5);
    // 0.58 - 0 = 0.58 < 0.6 → 不命中（固定 second = 0 语义）
    expect(findVoiceMatch(profiles, target, { minSimilarity: 0.5, margin: 0.6 })).toBeNull();
  });

  it("取最高分并与第二名做 margin 判定", () => {
    const target = unit(0);
    // 两个候选相似度分别为 0.9553 和 0.9394，差值约 0.016
    const profiles = [
      makeProfile("a", "甲", 0.3),
      makeProfile("b", "乙", 0.35),
    ];
    // 差值不足 margin → null
    expect(findVoiceMatch(profiles, target, { minSimilarity: 0.5, margin: 0.05 })).toBeNull();
    // 差值足够（margin 0.01）→ 命中最高分 a
    const hit = findVoiceMatch(profiles, target, { minSimilarity: 0.5, margin: 0.01 });
    expect(hit?.profile.id).toBe("a");
  });

  it("低于 minSimilarity 不命中", () => {
    const target = unit(0);
    const profiles = [makeProfile("a", "甲", Math.acos(0.4))];
    expect(findVoiceMatch(profiles, target, { minSimilarity: 0.55, margin: 0.05 })).toBeNull();
  });
});

describe("matchVoiceLibrary 纯函数", () => {
  it("相似度 0.9 → auto 命中，suggest 为 null", () => {
    const profiles = [makeProfile("a", "甲", Math.acos(0.9))];
    const result = matchVoiceLibrary(profiles, unit(0));
    expect(result.auto?.profile.id).toBe("a");
    expect(result.auto?.similarity).toBeCloseTo(0.9, 5);
    expect(result.suggest).toBeNull();
  });

  it("相似度 0.58 唯一候选 → auto 不命中，suggest 命中", () => {
    const profiles = [makeProfile("a", "甲", Math.acos(0.58))];
    const result = matchVoiceLibrary(profiles, unit(0));
    expect(result.auto).toBeNull();
    expect(result.suggest?.profile.id).toBe("a");
    expect(result.suggest?.similarity).toBeCloseTo(0.58, 5);
  });

  it("第二名差距小于 margin → auto 和 suggest 都不命中", () => {
    const target = unit(0);
    // 相似度约 0.9553 与 0.9394，差距约 0.016 < 0.05 且 < 0.08
    const profiles = [
      makeProfile("a", "甲", 0.3),
      makeProfile("b", "乙", 0.35),
    ];
    const result = matchVoiceLibrary(profiles, target);
    expect(result.auto).toBeNull();
    expect(result.suggest).toBeNull();
  });

  it("top 通过 suggest 阈值但差距不足 suggest margin → 都不命中", () => {
    const target = unit(0);
    // 相似度 0.60 与 0.54，top 0.60 < 0.62（auto 不命中）且差距 0.06 < 0.08（suggest 不命中）
    const profiles = [
      makeProfile("a", "甲", Math.acos(0.6)),
      makeProfile("b", "乙", Math.acos(0.54)),
    ];
    const result = matchVoiceLibrary(profiles, target);
    expect(result.auto).toBeNull();
    expect(result.suggest).toBeNull();
  });

  it("空库返回双 null", () => {
    expect(matchVoiceLibrary([], unit(0))).toEqual({ auto: null, suggest: null });
  });
});

describe("MeetingVoiceLibrary 本地声纹库", () => {
  let dir: string;
  let filePath: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "quin-voice-library-"));
    filePath = join(dir, "nested", "meeting-voice-library.json");
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("初始为空且惰性读文件（目录尚未创建也不报错）", () => {
    const library = new MeetingVoiceLibrary({ filePath });
    expect(library.list()).toEqual([]);
    expect(library.find("missing")).toBeUndefined();
  });

  it("enroll 新条目：id 12 位、samples 1、embedding 归一化并写盘", () => {
    const library = new MeetingVoiceLibrary({ filePath });
    const before = Date.now();
    // 未归一化的输入（模长 5），应被归一化为 0.6 / 0.8
    const profile = library.enroll({ name: "  张三  ", embedding: [3, 4] });
    expect(profile).not.toBeNull();
    expect(profile!.id).toHaveLength(12);
    expect(profile!.name).toBe("张三");
    expect(profile!.samples).toBe(1);
    expect(profile!.embedding).toHaveLength(2);
    expect(profile!.embedding[0]).toBeCloseTo(0.6, 5);
    expect(profile!.embedding[1]).toBeCloseTo(0.8, 5);
    expect(normOf(profile!.embedding)).toBeCloseTo(1, 5);
    expect(profile!.updatedAtMs).toBeGreaterThanOrEqual(before);

    // 文件格式为 { version: 1, profiles: [...] }
    const raw = JSON.parse(readFileSync(filePath, "utf8")) as {
      version: number;
      profiles: MeetingVoiceProfile[];
    };
    expect(raw.version).toBe(1);
    expect(raw.profiles).toHaveLength(1);
    expect(raw.profiles[0]!.id).toBe(profile!.id);
  });

  it("同名（忽略大小写）登记两次 → 合并为一个条目且 samples: 2", () => {
    const library = new MeetingVoiceLibrary({ filePath });
    const first = library.enroll({ name: "Alice", embedding: unit(0) })!;
    const second = library.enroll({ name: "alice", embedding: unit(Math.acos(0.9)) })!;
    expect(second.id).toBe(first.id);
    expect(second.samples).toBe(2);
    expect(library.list()).toHaveLength(1);
    expect(normOf(second.embedding)).toBeCloseTo(1, 5);
    // 保留既有显示名，不因大小写变化改写
    expect(second.name).toBe("Alice");
    // 加权平均方向应位于两个样本之间（两样本权重均 1）
    const expected = new Float32Array([1 + Math.cos(Math.acos(0.9)), Math.sin(Math.acos(0.9))]);
    const expectedNorm = normOf(expected);
    expect(second.embedding[0]).toBeCloseTo(expected[0] / expectedNorm, 5);
    expect(second.embedding[1]).toBeCloseTo(expected[1] / expectedNorm, 5);
  });

  it("同名合并时按已存样本数（上限 10）加权，避免一次误登记带偏", () => {
    // 直接种文件：samples = 10 的老条目方向为 (1, 0)
    const seeded: MeetingVoiceProfile = {
      id: "seedid000001",
      name: "王五",
      embedding: [1, 0],
      samples: 10,
      updatedAtMs: 1,
    };
    mkdirSync(join(dir, "nested"), { recursive: true });
    writeFileSync(filePath, JSON.stringify({ version: 1, profiles: [seeded] }), "utf8");

    const library = new MeetingVoiceLibrary({ filePath });
    // 新样本方向为 (0, 1)（与老条目正交）
    const merged = library.enroll({ name: "王五", embedding: [0, 1] })!;
    expect(merged.samples).toBe(11);
    // 权重 10 : 1 → 合并向量方向更靠近 (1, 0)
    expect(merged.embedding[0]).toBeGreaterThan(merged.embedding[1]!);
    const expectedLen = Math.sqrt(10 * 10 + 1);
    expect(merged.embedding[0]).toBeCloseTo(10 / expectedLen, 5);
    expect(merged.embedding[1]).toBeCloseTo(1 / expectedLen, 5);
  });

  it("samples 上限 100：达到 100 后继续登记不再增长", () => {
    const seeded: MeetingVoiceProfile = {
      id: "seedid000002",
      name: "赵六",
      embedding: [1, 0],
      samples: 99,
      updatedAtMs: 1,
    };
    mkdirSync(join(dir, "nested"), { recursive: true });
    writeFileSync(filePath, JSON.stringify({ version: 1, profiles: [seeded] }), "utf8");

    const library = new MeetingVoiceLibrary({ filePath });
    expect(library.enroll({ name: "赵六", embedding: [1, 0] })!.samples).toBe(100);
    expect(library.enroll({ name: "赵六", embedding: [1, 0] })!.samples).toBe(100);
  });

  it("enroll 拒绝空名字与零向量（返回 null 且不写盘）", () => {
    const library = new MeetingVoiceLibrary({ filePath });
    expect(library.enroll({ name: "   ", embedding: unit(0) })).toBeNull();
    expect(library.enroll({ name: "空向量", embedding: [0, 0] })).toBeNull();
    expect(library.list()).toEqual([]);
  });

  it("新实例能从文件读回已登记条目", () => {
    const first = new MeetingVoiceLibrary({ filePath });
    const enrolled = first.enroll({ name: "李四", embedding: unit(0) })!;
    const second = new MeetingVoiceLibrary({ filePath });
    expect(second.list()).toHaveLength(1);
    expect(second.find(enrolled.id)?.name).toBe("李四");
    // 读回的副本与内部状态隔离（修改返回值不影响库）
    const listed = second.list();
    listed[0]!.name = "被篡改";
    listed[0]!.embedding[0] = 999;
    expect(second.find(enrolled.id)?.name).toBe("李四");
    expect(second.find(enrolled.id)?.embedding[0]).toBeCloseTo(1, 5);
  });

  it("rename 后匹配结果中的 name 更新；找不到或空名返回 null", () => {
    const library = new MeetingVoiceLibrary({ filePath });
    const target = unit(0);
    const enrolled = library.enroll({ name: "旧名", embedding: target })!;

    const renamed = library.rename(enrolled.id, "  新名字  ");
    expect(renamed?.name).toBe("新名字");
    expect(renamed?.id).toBe(enrolled.id);
    expect(library.find(enrolled.id)?.name).toBe("新名字");

    const result = matchVoiceLibrary(library.list(), target);
    expect(result.auto?.profile.name).toBe("新名字");

    // 新实例读回改名后的结果
    expect(new MeetingVoiceLibrary({ filePath }).find(enrolled.id)?.name).toBe("新名字");

    expect(library.rename("missing", "任何")).toBeNull();
    expect(library.rename(enrolled.id, "   ")).toBeNull();
    expect(library.find(enrolled.id)?.name).toBe("新名字");
  });

  it("remove 后匹配不到，且变更落盘", () => {
    const library = new MeetingVoiceLibrary({ filePath });
    const target = unit(0);
    const enrolled = library.enroll({ name: "待删", embedding: target })!;
    expect(matchVoiceLibrary(library.list(), target).auto?.profile.id).toBe(enrolled.id);

    expect(library.remove(enrolled.id)).toBe(true);
    expect(library.remove(enrolled.id)).toBe(false);
    expect(library.list()).toEqual([]);
    expect(matchVoiceLibrary(library.list(), target)).toEqual({ auto: null, suggest: null });
    expect(new MeetingVoiceLibrary({ filePath }).list()).toEqual([]);
  });

  it("文件损坏（非法 JSON）→ list() 返回空，且可继续登记覆写", () => {
    mkdirSync(join(dir, "nested"), { recursive: true });
    writeFileSync(filePath, "{ not valid json !!!", "utf8");

    const library = new MeetingVoiceLibrary({ filePath });
    expect(library.list()).toEqual([]);
    const profile = library.enroll({ name: "恢复", embedding: unit(0) });
    expect(profile).not.toBeNull();
    expect(new MeetingVoiceLibrary({ filePath }).list()).toHaveLength(1);
  });

  it("文件结构非法（version 不符 / profiles 非数组）按空库处理", () => {
    mkdirSync(join(dir, "nested"), { recursive: true });
    writeFileSync(filePath, JSON.stringify({ version: 2, profiles: [] }), "utf8");
    expect(new MeetingVoiceLibrary({ filePath }).list()).toEqual([]);
    writeFileSync(filePath, JSON.stringify({ version: 1, profiles: "oops" }), "utf8");
    expect(new MeetingVoiceLibrary({ filePath }).list()).toEqual([]);
  });

  it("文件中的非法条目被丢弃，合法条目保留", () => {
    mkdirSync(join(dir, "nested"), { recursive: true });
    const valid = makeProfile("good00000001", "合法", 0);
    writeFileSync(
      filePath,
      JSON.stringify({
        version: 1,
        profiles: [valid, { id: "bad", name: 123, embedding: "x", samples: -1, updatedAtMs: 0 }, null],
      }),
      "utf8",
    );
    const library = new MeetingVoiceLibrary({ filePath });
    expect(library.list()).toHaveLength(1);
    expect(library.list()[0]!.id).toBe(valid.id);
  });
});

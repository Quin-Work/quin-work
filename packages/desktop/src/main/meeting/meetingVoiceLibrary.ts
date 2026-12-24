/**
 * 本地跨会议声纹库（方案 A：纯本地 JSON 文件）。
 *
 * 纪律：
 * - 只把声纹向量写入调用方给出的本地路径（`<数据目录>/meeting-voice-library.json`），
 *   绝不进云同步、绝不存音频、不碰网络；
 * - 惰性读文件；文件缺失或损坏一律按空库处理（不抛错）；
 * - 写盘用临时文件 + rename 原子替换，避免半截 JSON；
 * - 同名（忽略大小写）登记时按已存样本数（1..10）加权平均后重新归一化，避免一次误登记带偏。
 */

import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { MeetingVoiceProfile } from "@quin/shared";
import { logger } from "../logger.js";
import { cosineSimilarity, normalizeEmbedding } from "./meetingSpeakerClusterer.js";

/** 自动匹配（直接采用）的最低余弦相似度。 */
export const VOICE_LIBRARY_AUTO_MIN_SIMILARITY = 0.62;
/** 自动匹配要求最高分与第二名的最小差距。 */
export const VOICE_LIBRARY_AUTO_MARGIN = 0.05;
/** 建议匹配（交给用户确认）的最低余弦相似度。 */
export const VOICE_LIBRARY_SUGGEST_MIN_SIMILARITY = 0.55;
/** 建议匹配要求最高分与第二名的最小差距。 */
export const VOICE_LIBRARY_SUGGEST_MARGIN = 0.08;

/** 合并加权时旧样本权重的上限（samples 再大也按 10 计，防止老档案锁死）。 */
const MAX_WEIGHT_SAMPLES = 10;
/** 单个档案累计样本数上限。 */
const MAX_SAMPLES = 100;
/** 存储文件格式版本。 */
const LIBRARY_FILE_VERSION = 1;

/** 匹配选项：最低相似度与领先第二名的最小差距。 */
export interface VoiceMatchOptions {
  minSimilarity: number;
  margin: number;
}

/** 单个声纹档案的匹配结果。 */
export interface VoiceMatch {
  profile: MeetingVoiceProfile;
  similarity: number;
}

/** 声纹库匹配结果：auto 为直接采用；suggest 为待用户确认的建议。 */
export interface VoiceLibraryMatchResult {
  auto: VoiceMatch | null;
  suggest: VoiceMatch | null;
}

/** 声纹库文件结构。 */
interface VoiceLibraryFile {
  version: number;
  profiles: MeetingVoiceProfile[];
}

/** 复制档案，防止调用方修改内部状态。 */
function cloneProfile(profile: MeetingVoiceProfile): MeetingVoiceProfile {
  return {
    ...profile,
    embedding: [...profile.embedding],
  };
}

/**
 * 在候选档案中找最相似的一个。
 *
 * 规则：取相似度最高者（top）与第二名（second）做 margin 判定，
 * 要求 `top >= minSimilarity` 且 `top - second >= margin`。
 * 只有一个候选（或没有第二名）时 second 按 0 计，即要求 `top >= margin`。
 */
export function findVoiceMatch(
  profiles: readonly MeetingVoiceProfile[],
  embedding: ArrayLike<number>,
  options: VoiceMatchOptions,
): VoiceMatch | null {
  let best: MeetingVoiceProfile | null = null;
  let top = -Infinity;
  let second = -Infinity;
  for (const profile of profiles) {
    if (profile.samples < 1) continue;
    const similarity = cosineSimilarity(profile.embedding, embedding);
    if (similarity > top) {
      if (best !== null) second = top;
      top = similarity;
      best = profile;
    } else if (similarity > second) {
      second = similarity;
    }
  }
  if (best === null) return null;
  // 只有一个候选（无第二名）时 second 按 0 计
  const runnerUp = Number.isFinite(second) ? second : 0;
  if (top < options.minSimilarity) return null;
  if (top - runnerUp < options.margin) return null;
  return { profile: cloneProfile(best), similarity: top };
}

/**
 * 按两级阈值匹配声纹库：先按 auto 阈值判定，命中即返回；
 * auto 不命中时再按 suggest 阈值判定，返回待确认建议。
 */
export function matchVoiceLibrary(
  profiles: readonly MeetingVoiceProfile[],
  embedding: ArrayLike<number>,
): VoiceLibraryMatchResult {
  const auto = findVoiceMatch(profiles, embedding, {
    minSimilarity: VOICE_LIBRARY_AUTO_MIN_SIMILARITY,
    margin: VOICE_LIBRARY_AUTO_MARGIN,
  });
  if (auto !== null) return { auto, suggest: null };
  const suggest = findVoiceMatch(profiles, embedding, {
    minSimilarity: VOICE_LIBRARY_SUGGEST_MIN_SIMILARITY,
    margin: VOICE_LIBRARY_SUGGEST_MARGIN,
  });
  return { auto: null, suggest };
}

/** 校验并转换磁盘上的单条档案；结构非法返回 null。 */
function parseProfile(value: unknown): MeetingVoiceProfile | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const { id, name, embedding, samples, updatedAtMs } = record;
  if (typeof id !== "string" || id.length === 0) return null;
  if (typeof name !== "string") return null;
  if (!Array.isArray(embedding) || embedding.length === 0) return null;
  for (const item of embedding) {
    if (typeof item !== "number" || !Number.isFinite(item)) return null;
  }
  if (typeof samples !== "number" || !Number.isFinite(samples) || samples < 1) return null;
  if (typeof updatedAtMs !== "number" || !Number.isFinite(updatedAtMs)) return null;
  return {
    id,
    name,
    embedding: [...(embedding as number[])],
    samples: Math.floor(samples),
    updatedAtMs,
  };
}

/** 本地跨会议声纹库（JSON 单文件存储）。 */
export class MeetingVoiceLibrary {
  private readonly filePath: string;
  /** 内存中的档案列表；首次访问时从文件惰性加载。 */
  private profiles: MeetingVoiceProfile[] = [];
  private loaded = false;

  constructor(options: { filePath: string }) {
    this.filePath = options.filePath;
  }

  /** 返回全部档案的副本列表。 */
  list(): MeetingVoiceProfile[] {
    this.ensureLoaded();
    return this.profiles.map(cloneProfile);
  }

  /** 按 id 查找档案副本；不存在返回 undefined。 */
  find(id: string): MeetingVoiceProfile | undefined {
    this.ensureLoaded();
    const profile = this.profiles.find((item) => item.id === id);
    return profile ? cloneProfile(profile) : undefined;
  }

  /**
   * 登记一条声纹。
   * - 名字去空白后为空、或向量为零向量 → 返回 null 且不写盘；
   * - 同名（忽略大小写）已有档案时合并：按已存样本数（1..10）加权平均后重新归一化，
   *   `samples + 1`（上限 100），保留原 id 与显示名；
   * - 新档案：`id = randomUUID().slice(0, 12)`，`samples = 1`；
   * - 成功登记后立即写盘。
   */
  enroll(input: { name: string; embedding: ArrayLike<number> }): MeetingVoiceProfile | null {
    this.ensureLoaded();
    const name = input.name.trim();
    if (name.length === 0) return null;
    const normalized = normalizeEmbedding(input.embedding);
    if (normalized === null) return null;

    const now = Date.now();
    const existing = this.profiles.find(
      (item) => item.name.trim().toLowerCase() === name.toLowerCase(),
    );
    let result: MeetingVoiceProfile;
    if (existing) {
      const weight = Math.min(MAX_WEIGHT_SAMPLES, Math.max(1, Math.floor(existing.samples)));
      let mergedEmbedding: number[];
      if (existing.embedding.length === normalized.length) {
        const sum = new Float32Array(normalized.length);
        for (let index = 0; index < normalized.length; index += 1) {
          sum[index] = existing.embedding[index]! * weight + normalized[index]!;
        }
        const merged = normalizeEmbedding(sum);
        mergedEmbedding = merged ? Array.from(merged) : Array.from(normalized);
      } else {
        // 维度不一致（模型切换）：无法做加权平均，以新样本向量替换
        mergedEmbedding = Array.from(normalized);
      }
      result = {
        id: existing.id,
        name: existing.name,
        embedding: mergedEmbedding,
        samples: Math.min(MAX_SAMPLES, existing.samples + 1),
        updatedAtMs: now,
      };
      const index = this.profiles.indexOf(existing);
      this.profiles[index] = result;
    } else {
      result = {
        id: randomUUID().slice(0, 12),
        name,
        embedding: Array.from(normalized),
        samples: 1,
        updatedAtMs: now,
      };
      this.profiles.push(result);
    }
    this.save();
    return cloneProfile(result);
  }

  /** 改名；id 不存在或新名字去空白后为空返回 null。 */
  rename(id: string, name: string): MeetingVoiceProfile | null {
    this.ensureLoaded();
    const trimmed = name.trim();
    if (trimmed.length === 0) return null;
    const index = this.profiles.findIndex((item) => item.id === id);
    if (index < 0) return null;
    const updated: MeetingVoiceProfile = {
      ...this.profiles[index]!,
      name: trimmed,
      updatedAtMs: Date.now(),
    };
    this.profiles[index] = updated;
    this.save();
    return cloneProfile(updated);
  }

  /** 删除档案；存在并删除返回 true，不存在返回 false。 */
  remove(id: string): boolean {
    this.ensureLoaded();
    const index = this.profiles.findIndex((item) => item.id === id);
    if (index < 0) return false;
    this.profiles.splice(index, 1);
    this.save();
    return true;
  }

  /** 惰性加载：首次访问时读文件；缺失静默当空，损坏记日志后当空。 */
  private ensureLoaded(): void {
    if (this.loaded) return;
    this.loaded = true;
    let raw: string;
    try {
      raw = readFileSync(this.filePath, "utf8");
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "ENOENT") {
        logger.warn("声纹库读取失败，按空库处理", {
          filePath: this.filePath,
          error: error instanceof Error ? error.message : String(error),
        });
      }
      return;
    }
    try {
      const parsed = JSON.parse(raw) as Partial<VoiceLibraryFile> | null;
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        parsed.version !== LIBRARY_FILE_VERSION ||
        !Array.isArray(parsed.profiles)
      ) {
        logger.warn("声纹库文件结构非法，按空库处理", { filePath: this.filePath });
        return;
      }
      this.profiles = parsed.profiles
        .map(parseProfile)
        .filter((item): item is MeetingVoiceProfile => item !== null);
    } catch (error) {
      logger.warn("声纹库文件解析失败，按空库处理", {
        filePath: this.filePath,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /** 写盘：目录不存在先建；先写临时文件再 rename 原子替换。失败只记日志不抛错。 */
  private save(): void {
    try {
      mkdirSync(dirname(this.filePath), { recursive: true });
      const tempPath = `${this.filePath}.tmp`;
      const payload: VoiceLibraryFile = {
        version: LIBRARY_FILE_VERSION,
        profiles: this.profiles,
      };
      writeFileSync(tempPath, JSON.stringify(payload, null, 2), "utf8");
      renameSync(tempPath, this.filePath);
    } catch (error) {
      logger.warn("声纹库写盘失败", {
        filePath: this.filePath,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}

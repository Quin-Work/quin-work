import type { SkillsListingDelta } from "./contract.js";

export type { SkillsListingDelta };

/**
 * 持久化的 skill 列表增量：本条公告列出的 skill 显示名与整行指纹，两个数组等长。
 *
 * 恢复只信结构化数据，不从正文推断已公告的行。宽松字段：旧版本读到时忽略，
 * 校验失败只丢这一段，不影响条目本身。
 */
export function parseSkillsListingDelta(value: unknown): SkillsListingDelta | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const { names, fingerprints } = value as Record<string, unknown>;
  if (
    !isStringArray(names) ||
    !isStringArray(fingerprints) ||
    names.length !== fingerprints.length ||
    new Set(fingerprints).size !== fingerprints.length
  )
    return undefined;
  return { names: [...names], fingerprints: [...fingerprints] };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

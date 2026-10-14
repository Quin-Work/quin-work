import type { ProjectMemoryFileSummary } from "@luan/services";
import type { IntlInstance } from "@/i18n/IntlProvider.js";
import { memoryBodyWithoutFrontmatter } from "@/settings/memoryEditing.js";

/**
 * 记忆面板的**搜索规则**（PRD-Luan-Work.md FR-18.M4 的「搜索」）。
 *
 * 抽成纯函数的理由与 `memoryEditing.ts` 相同：这套 UI 没有组件渲染测试，
 * 凡是"哪条会出现、为什么出现、有没有漏搜"的规则都要落在可单测的地方。
 *
 * 三条规则：
 * 1. **匹配范围 = 名称 + 描述 + 正文**。名称与描述在目录快照里就有，正文要读文件——
 *    读多少、什么时候读由 `planMemoryContentReads` 决定，取数在 `useMemoryContentSearch`。
 * 2. **命中理由要说出来**：返回命中的字段列表，界面标出「命中：正文」等；
 *    只按名字过滤时用户还能猜到原因，范围一扩到正文就猜不到了。
 * 3. **读不出来的条目跳过并计数**，不谎报"没有命中"：正文读失败时该条仍按名称 / 描述参与匹配，
 *    界面另外提示有几条没参与正文搜索——少搜几条是现实的，装作搜全了才是问题。
 */

export type MemorySearchField = "name" | "description" | "content";

/** 搜索只看这三个字段；正文不在目录快照里，需要另读。 */
export type MemorySearchFile = Pick<ProjectMemoryFileSummary, "name" | "description" | "updatedAt">;

/**
 * 正文缓存里的一条。
 *
 * `updatedAt` 存的是**目录快照**的时间戳，不是读取时刻的磁盘时间：它当修订号用，
 * 快照没变就不重读，快照变了（刷新、别处写入）才重新读盘。
 * 存磁盘时间会让"读取期间文件又被改"变成永远对不上号的重读循环。
 */
export interface MemoryContentEntry {
  content: string;
  updatedAt: number;
}

export type MemoryContentCache = ReadonlyMap<string, MemoryContentEntry>;

export interface MemorySearchHit<T extends MemorySearchFile> {
  file: T;
  /** 命中的字段，按名称 → 描述 → 正文排列；空查询时不标任何理由。 */
  matches: readonly MemorySearchField[];
}

export function normalizeMemorySearchQuery(query: string): string {
  return query.trim().toLocaleLowerCase();
}

function includesNormalized(haystack: string | undefined, normalizedQuery: string): boolean {
  return typeof haystack === "string" && haystack.toLocaleLowerCase().includes(normalizedQuery);
}

/**
 * 一个条目命中了哪些字段。
 *
 * `content` 传**原文**（含 frontmatter）：剥壳在这里做，免得调用方漏掉那一步，
 * 把 frontmatter 里的描述也算成"命中正文"。
 */
export function matchMemorySearchFields(
  params: {
    name: string;
    description?: string | undefined;
    content?: string | undefined;
  },
  normalizedQuery: string,
): MemorySearchField[] {
  if (!normalizedQuery) return [];
  const matches: MemorySearchField[] = [];
  if (includesNormalized(params.name, normalizedQuery)) matches.push("name");
  if (includesNormalized(params.description, normalizedQuery)) matches.push("description");
  if (params.content !== undefined) {
    const body = memoryBodyWithoutFrontmatter(params.content);
    if (includesNormalized(body, normalizedQuery)) matches.push("content");
  }
  return matches;
}

/**
 * 这次查询还需要读哪些文件的正文。
 *
 * 三条判断合起来就是正文搜索的代价上限：**查询为空不读**、**缓存命中不读**、
 * **已经读失败的不重试**（失败的那条要等目录快照更新后才会再试，见 hook 里的说明）。
 */
export function planMemoryContentReads(params: {
  files: readonly MemorySearchFile[];
  cache: MemoryContentCache;
  failed: ReadonlySet<string>;
  normalizedQuery: string;
}): string[] {
  if (!params.normalizedQuery) return [];
  const plan: string[] = [];
  for (const file of params.files) {
    if (params.failed.has(file.name)) continue;
    const cached = params.cache.get(file.name);
    if (cached && cached.updatedAt === file.updatedAt) continue;
    plan.push(file.name);
  }
  return plan;
}

/**
 * 过滤 + 标注命中理由。
 *
 * 空查询返回全部条目且不带理由：列表本身就要全部展示，走同一条渲染路径比在组件里
 * 分叉出"搜索态 / 非搜索态"两套更不容易出错（组件里那份分叉正是 bug 的温床）。
 */
export function searchMemoryEntries<T extends MemorySearchFile>(params: {
  files: readonly T[];
  cache: MemoryContentCache;
  failed: ReadonlySet<string>;
  query: string;
}): { hits: MemorySearchHit<T>[]; skipped: number } {
  const normalizedQuery = normalizeMemorySearchQuery(params.query);
  const hits: MemorySearchHit<T>[] = [];
  let skipped = 0;
  for (const file of params.files) {
    const cached = params.cache.get(file.name);
    // 缓存项只在它对得上目录快照时才算数：对不上的（别的修订、别的来源）宁可当作没读过。
    const usableContent =
      cached && cached.updatedAt === file.updatedAt ? cached.content : undefined;
    if (normalizedQuery && params.failed.has(file.name)) skipped += 1;
    const matches = matchMemorySearchFields(
      {
        name: file.name,
        description: file.description,
        content: usableContent,
      },
      normalizedQuery,
    );
    if (!normalizedQuery || matches.length > 0) hits.push({ file, matches });
  }
  return { hits, skipped };
}

const MEMORY_SEARCH_FIELD_MESSAGE_IDS: Record<MemorySearchField, string> = {
  name: "settings.memory.viewer.match.name",
  description: "settings.memory.viewer.match.description",
  content: "settings.memory.viewer.match.content",
};

/** 命中理由的文案（多个字段用 ` · ` 连接）；没有命中返回 `null`，界面据此不标。 */
export function formatMemoryMatchReason(params: {
  formatMessage: IntlInstance["formatMessage"];
  matches: readonly MemorySearchField[];
}): string | null {
  if (params.matches.length === 0) return null;
  return params.matches
    .map((field) => params.formatMessage({ id: MEMORY_SEARCH_FIELD_MESSAGE_IDS[field] }))
    .join(" · ");
}

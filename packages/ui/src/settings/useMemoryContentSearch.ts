import { useEffect, useMemo, useState } from "react";
import type { IMemoryService } from "@quin/services";
import {
  normalizeMemorySearchQuery,
  planMemoryContentReads,
  searchMemoryEntries,
  type MemoryContentCache,
  type MemoryContentEntry,
  type MemorySearchFile,
  type MemorySearchHit,
} from "@/settings/memorySearch.js";

/**
 * 记忆面板的正文搜索取数（PRD-Quin-Work.md FR-18.M4）。
 *
 * 纯规则都在 `memorySearch.ts`（可单测），这里只做"按规则读盘 + 记住结果"。
 * 单独立一个 hook 是因为**读取策略本身就是要解释的东西**，埋进组件的 JSX 里就说不清了：
 *
 * - **查询为空不读任何文件**：空查询只按目录快照展示，没道理为了一个不存在的关键词读全目录；
 * - **按目录修订号缓存**：缓存项带着目录快照里那个 `updatedAt`，快照没变就永不重读，
 *   所以连续输入（一个字一个字敲）不会每敲一次都把全部文件读一遍，只会在第一次查询时读一轮；
 * - **读失败跳过并计数**：失败的文件记进 `failed`，正文不参与匹配（名称 / 描述照旧），
 *   界面提示有几条没参与正文搜索。目录快照更新（刷新、别处写入）时失败记录一起作废——
 *   抽取器正在改写文件导致的瞬时失败，不该把这条永久排除在搜索之外。
 */

export type MemoryContentSearchService = Pick<IMemoryService, "readProjectMemoryFile">;

const EMPTY_CACHE: MemoryContentCache = new Map();
const EMPTY_FAILED: ReadonlySet<string> = new Set();

/**
 * 读盘计划只认"查询非空"，**不认识关键词本身**（读哪些文件与关键词无关），
 * 所以这里用一个常量占位查询：计划因此不会因为用户继续敲字而变，
 * 正在进行的读取不会被打断，也不会把刚刚读过的文件重读一遍。
 * 真正的匹配仍然用 `normalizedQuery`（见下面的 `searchMemoryEntries`）。
 */
const READ_PLAN_QUERY = "\u0000";

export function useMemoryContentSearch<T extends MemorySearchFile>({
  files,
  query,
  service,
  workspaceId,
}: {
  files: readonly T[];
  query: string;
  service: MemoryContentSearchService;
  workspaceId: string;
}): {
  /** 还有条目等着读正文（界面据此说明搜索还在进行）。 */
  reading: boolean;
  results: readonly MemorySearchHit<T>[];
  /** 查询非空（= 列表是按关键词过滤过的）。空白字符不算查询。 */
  searching: boolean;
  /** 查询非空但正文没能参与匹配的条目数。 */
  skipped: number;
} {
  const normalizedQuery = normalizeMemorySearchQuery(query);
  const [cache, setCache] = useState<MemoryContentCache>(EMPTY_CACHE);
  const [failed, setFailed] = useState<ReadonlySet<string>>(EMPTY_FAILED);

  useEffect(() => {
    // 目录快照换了（刷新、切工作区、别处写入）→ 缓存与失败记录一起作废。
    // 已经空的时候就返回同一个空对象，别用一次白跑的重渲染换一次"清理"。
    setCache((previous) => (previous.size === 0 ? previous : EMPTY_CACHE));
    setFailed((previous) => (previous.size === 0 ? previous : EMPTY_FAILED));
  }, [files, workspaceId]);

  const searching = normalizedQuery.length > 0;
  const pending = useMemo(
    () =>
      searching
        ? planMemoryContentReads({ cache, failed, files, normalizedQuery: READ_PLAN_QUERY })
        : [],
    [cache, failed, files, searching],
  );

  useEffect(() => {
    if (pending.length === 0) return;
    let cancelled = false;
    const readAll = async (): Promise<void> => {
      const loaded: Array<[string, MemoryContentEntry]> = [];
      const unreadable: string[] = [];
      for (const name of pending) {
        if (cancelled) return;
        const file = files.find((candidate) => candidate.name === name);
        if (!file) continue;
        try {
          const result = await service.readProjectMemoryFile({ workspaceId, fileName: name });
          loaded.push([name, { content: result.content, updatedAt: file.updatedAt }]);
        } catch {
          // 读不出来 ≠ 没有命中：这条的正文不参与匹配，但名称 / 描述照旧，失败数由界面呈现。
          unreadable.push(name);
        }
      }
      setCache((previous) => new Map([...previous, ...loaded]));
      if (unreadable.length > 0) {
        setFailed((previous) => new Set([...previous, ...unreadable]));
      }
    };
    void readAll();
    return () => {
      cancelled = true;
    };
    // pending 已经由 useMemo 收敛：目录快照、缓存、失败集合没变时它是同一个数组，不会重复触发。
  }, [files, pending, service, workspaceId]);

  const { hits, skipped } = useMemo(
    () => searchMemoryEntries({ cache, failed, files, query: normalizedQuery }),
    [cache, failed, files, normalizedQuery],
  );

  return {
    reading: pending.length > 0,
    results: hits,
    searching: normalizedQuery.length > 0,
    skipped,
  };
}

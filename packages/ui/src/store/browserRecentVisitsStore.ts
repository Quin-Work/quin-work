import { useMemo } from "react";
import { create } from "zustand";
import { writeSafeLocalStorage } from "@/lib/browserEnvironment.js";

/** 访问历史的归属范围：工作区 + 远端连接。同一工作区下的任务与草稿共享历史。 */
export interface BrowserVisitScope {
  workspaceKey: string;
  remoteSessionId?: string;
}

export interface BrowserVisitRecord {
  url: string;
  title: string;
  faviconUrl: string | null;
  lastVisitedAt: number;
  /** 320×240 的 JPEG 缩略图；只存在于内存与 IndexedDB，不写进 localStorage 元数据。 */
  previewDataUrl?: string;
}

interface BrowserRecentVisitsState {
  scopes: Record<string, BrowserVisitRecord[]>;
}

const MAX_RECENT_VISITS = 20;
const MAX_RECENT_VISIT_SCOPES = 50;
const MAX_PERSISTED_FAVICON_URL_LENGTH = 2 * 1024;
const STORAGE_KEY_PREFIX = "quin-browser-recent-visits:";

function normalizePersistedVisit(record: BrowserVisitRecord): BrowserVisitRecord {
  const faviconUrl = record.faviconUrl;
  const safeFaviconUrl =
    faviconUrl && faviconUrl.length <= MAX_PERSISTED_FAVICON_URL_LENGTH && isHttpUrl(faviconUrl)
      ? faviconUrl
      : null;
  // 大图只进异步缓存，历史元数据的 localStorage 不承载截图。
  const { previewDataUrl: _preview, ...metadata } = record;
  return { ...metadata, faviconUrl: safeFaviconUrl };
}

function isHttpUrl(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function isBrowserVisitRecord(value: unknown): value is BrowserVisitRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Partial<BrowserVisitRecord>;
  return (
    typeof record.url === "string" &&
    isTrackableBrowserVisitUrl(record.url) &&
    typeof record.title === "string" &&
    (typeof record.faviconUrl === "string" || record.faviconUrl === null) &&
    typeof record.lastVisitedAt === "number" &&
    Number.isFinite(record.lastVisitedAt)
  );
}

/** 只认 2 段归属（工作区 + 远端连接）；3 段是带 sessionId 的旧键，只在加载时用于迁移。 */
function isValidScopeKey(scopeKey: string): boolean {
  try {
    const scope: unknown = JSON.parse(scopeKey);
    return (
      Array.isArray(scope) &&
      scope.length === 2 &&
      scope.every((part) => typeof part === "string") &&
      Boolean(scope[0]?.trim())
    );
  } catch {
    return false;
  }
}

function storedScopeKeys(storage: Storage): string[] {
  return Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(
    (key): key is string => Boolean(key?.startsWith(STORAGE_KEY_PREFIX)),
  );
}

function loadRecentVisits(): Record<string, BrowserVisitRecord[]> {
  if (typeof window === "undefined") return {};
  try {
    const storage = window.localStorage;
    const merged: Record<string, BrowserVisitRecord[]> = {};
    const migrated = new Map<string, string[]>();
    for (const key of storedScopeKeys(storage)) {
      try {
        const identity: unknown = JSON.parse(key.slice(STORAGE_KEY_PREFIX.length));
        // 旧版本按「工作区 + 远端连接 + 会话」分桶；会话已不再是归属维度，
        // 加载时并入 2 段桶，写盘成功后再删除旧键。
        if (
          !Array.isArray(identity) ||
          ![2, 3].includes(identity.length) ||
          !identity.every((part) => typeof part === "string") ||
          !identity[0]?.trim()
        )
          continue;
        const scopeKey = JSON.stringify(identity.slice(0, 2));
        const parsed: unknown = JSON.parse(storage.getItem(key) ?? "null");
        if (!Array.isArray(parsed)) continue;
        const visits = [
          ...(merged[scopeKey] ?? []),
          ...parsed.filter(isBrowserVisitRecord).map(normalizePersistedVisit),
        ].sort((a, b) => b.lastVisitedAt - a.lastVisitedAt);
        const seen = new Set<string>();
        merged[scopeKey] = visits
          .filter((visit) => {
            if (seen.has(visit.url)) return false;
            seen.add(visit.url);
            return true;
          })
          .slice(0, MAX_RECENT_VISITS);
        if (identity.length === 3) migrated.set(scopeKey, [...(migrated.get(scopeKey) ?? []), key]);
      } catch {
        // 单个损坏桶不影响其他工作区。
      }
    }
    const ranked = Object.entries(merged).sort((a, b) => newestVisitAt(b[1]) - newestVisitAt(a[1]));
    for (const [scopeKey, visits] of ranked) {
      try {
        // 保存成功后才删除旧任务桶，配额失败时保留原始历史供下次迁移。
        storage.setItem(STORAGE_KEY_PREFIX + scopeKey, JSON.stringify(visits));
        for (const key of migrated.get(scopeKey) ?? []) storage.removeItem(key);
      } catch {
        // 本次内存仍可展示。
      }
    }
    for (const [scopeKey] of ranked.slice(MAX_RECENT_VISIT_SCOPES)) removePersistedScope(scopeKey);
    return Object.fromEntries(
      ranked.slice(0, MAX_RECENT_VISIT_SCOPES).filter(([, visits]) => visits.length),
    );
  } catch {
    return {};
  }
}

function newestVisitAt(visits: BrowserVisitRecord[]): number {
  return visits.reduce((latest, visit) => Math.max(latest, visit.lastVisitedAt), 0);
}

function persistScopeVisits(scopeKey: string, visits: BrowserVisitRecord[]): void {
  writeSafeLocalStorage(
    `${STORAGE_KEY_PREFIX}${scopeKey}`,
    JSON.stringify(visits.slice(0, MAX_RECENT_VISITS).map(normalizePersistedVisit)),
  );
}

// 迁移写入失败会留下旧任务桶；删除必须同时处理旧桶，否则下次启动会恢复已删网址。
function removeLegacyVisit(scopeKey: string, url?: string): void {
  if (typeof window === "undefined") return;
  for (const key of storedScopeKeys(window.localStorage)) {
    try {
      const identity: unknown = JSON.parse(key.slice(STORAGE_KEY_PREFIX.length));
      if (
        !Array.isArray(identity) ||
        identity.length !== 3 ||
        JSON.stringify(identity.slice(0, 2)) !== scopeKey
      )
        continue;
      if (url === undefined) {
        window.localStorage.removeItem(key);
      } else {
        const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
        if (!Array.isArray(parsed)) continue;
        const retained = parsed.filter(
          (visit) => !isBrowserVisitRecord(visit) || visit.url !== url,
        );
        if (retained.length === parsed.length) continue;
        if (retained.length) window.localStorage.setItem(key, JSON.stringify(retained));
        else window.localStorage.removeItem(key);
      }
    } catch {
      // 单桶不可访问时继续清理其他桶；浏览器完全禁用存储时不能保证持久化删除。
    }
  }
}

function removePersistedScope(scopeKey: string): void {
  if (typeof window === "undefined") return;
  try {
    removeLegacyVisit(scopeKey);
    window.localStorage.removeItem(`${STORAGE_KEY_PREFIX}${scopeKey}`);
  } catch {
    // 清理历史不能阻断浏览器主流程。
  }
}

function removePersistedRecentVisits(): void {
  if (typeof window === "undefined") return;
  const storage = window.localStorage;
  // 显式清空必须向设置页报告存储失败，不能仍显示成功。
  storedScopeKeys(storage).forEach((key) => storage.removeItem(key));
}

function handleRecentVisitsStorage(event: StorageEvent): void {
  if (event.storageArea !== window.localStorage) return;
  if (event.key === null) {
    useBrowserRecentVisitsStore.setState({ scopes: {} });
    return;
  }
  if (!event.key.startsWith(STORAGE_KEY_PREFIX)) return;
  const scopeKey = event.key.slice(STORAGE_KEY_PREFIX.length);
  if (!isValidScopeKey(scopeKey)) return;
  const scopes = { ...useBrowserRecentVisitsStore.getState().scopes };
  if (event.newValue === null) {
    delete scopes[scopeKey];
  } else {
    try {
      const parsed: unknown = JSON.parse(event.newValue);
      const visits = Array.isArray(parsed)
        ? parsed
            .filter(isBrowserVisitRecord)
            .slice(0, MAX_RECENT_VISITS)
            .map((record) => {
              const visit = normalizePersistedVisit(record);
              const previous = scopes[scopeKey]?.find(
                (item) => item.url === visit.url && item.lastVisitedAt === visit.lastVisitedAt,
              );
              // storage 只携带元数据，标题变化不能清掉同一访问版本的本地图片。
              return previous?.previewDataUrl
                ? { ...visit, previewDataUrl: previous.previewDataUrl }
                : visit;
            })
        : [];
      if (visits.length > 0) scopes[scopeKey] = visits;
      else delete scopes[scopeKey];
    } catch {
      delete scopes[scopeKey];
    }
  }
  useBrowserRecentVisitsStore.setState({ scopes });
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", handleRecentVisitsStorage);
}

export const useBrowserRecentVisitsStore = create<BrowserRecentVisitsState>()(() => ({
  scopes: loadRecentVisits(),
}));

function updateScopes(
  update: (scopes: Record<string, BrowserVisitRecord[]>) => Record<string, BrowserVisitRecord[]>,
): void {
  const previous = useBrowserRecentVisitsStore.getState().scopes;
  const next = update(previous);
  const ranked = Object.entries(next).sort(
    (left, right) => newestVisitAt(right[1]) - newestVisitAt(left[1]),
  );
  const retained = ranked.slice(0, MAX_RECENT_VISIT_SCOPES);
  const scopes = Object.fromEntries(retained);
  const retainedKeys = new Set(retained.map(([scopeKey]) => scopeKey));
  for (const scopeKey of Object.keys(previous)) {
    if (!retainedKeys.has(scopeKey)) removePersistedScope(scopeKey);
  }
  useBrowserRecentVisitsStore.setState({ scopes });
  for (const [scopeKey, visits] of retained) {
    const previousVisits = previous[scopeKey] ?? [];
    if (
      visits !== previous[scopeKey] &&
      JSON.stringify(visits.map(normalizePersistedVisit)) !==
        JSON.stringify(previousVisits.map(normalizePersistedVisit))
    ) {
      persistScopeVisits(scopeKey, visits);
    }
  }
}

export function getBrowserVisitScopeKey(scope: BrowserVisitScope): string | null {
  const workspaceKey = scope.workspaceKey.trim();
  if (!workspaceKey) return null;
  return JSON.stringify([workspaceKey, scope.remoteSessionId?.trim() ?? ""]);
}

export function readBrowserRecentVisits(scopeKey: string | null): BrowserVisitRecord[] {
  if (!scopeKey) return [];
  return useBrowserRecentVisitsStore.getState().scopes[scopeKey] ?? [];
}

/** 读取某个作用域已落盘的元数据（不含缩略图）；预览缓存用它核对访问版本。 */
export function readPersistedScopeVisits(scopeKey: string): BrowserVisitRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY_PREFIX + scopeKey) ?? "[]",
    );
    return Array.isArray(parsed) ? parsed.filter(isBrowserVisitRecord) : [];
  } catch {
    return [];
  }
}

/** 清空全部已落盘的历史；内存部分由调用方决定何时重置。 */
export function clearPersistedBrowserRecentVisits(): void {
  removePersistedRecentVisits();
}

export function removeBrowserRecentVisit(scopeKey: string | null, url: string): void {
  if (!scopeKey) return;
  const current = useBrowserRecentVisitsStore.getState().scopes[scopeKey];
  if (!current?.some((visit) => visit.url === url)) return;
  try {
    removeLegacyVisit(scopeKey, url);
  } catch {
    // 存储不可用时仍更新内存。
  }
  updateScopes((scopes) => {
    const visits = current.filter((visit) => visit.url !== url);
    const next = { ...scopes };
    if (visits.length > 0) next[scopeKey] = visits;
    else delete next[scopeKey];
    return next;
  });
}

export function recordBrowserVisit(scopeKey: string | null, visit: BrowserVisitRecord): void {
  if (!scopeKey || !isTrackableBrowserVisitUrl(visit.url)) return;
  updateScopes((scopes) => {
    const current = scopes[scopeKey] ?? [];
    const existing = current.find((item) => item.url === visit.url);
    const next = [
      {
        ...visit,
        title: visit.title || existing?.title || "",
        faviconUrl: visit.faviconUrl ?? existing?.faviconUrl ?? null,
        previewDataUrl:
          existing?.lastVisitedAt === visit.lastVisitedAt ? existing.previewDataUrl : undefined,
      },
      ...current.filter((item) => item.url !== visit.url),
    ].slice(0, MAX_RECENT_VISITS);
    return { ...scopes, [scopeKey]: next };
  });
}

export function updateBrowserVisitMetadata(
  scopeKey: string | null,
  url: string,
  lastVisitedAt: number,
  metadata: Pick<BrowserVisitRecord, "title" | "faviconUrl">,
): void {
  if (!scopeKey) return;
  const scopes = useBrowserRecentVisitsStore.getState().scopes;
  const current = scopes[scopeKey];
  const existing = current?.find((item) => item.url === url);
  // 旧 tab 的标题和图标事件不能改写同 URL 的较新访问。
  if (!current || !existing || existing.lastVisitedAt !== lastVisitedAt) return;
  const title = metadata.title || existing.title;
  const faviconUrl = metadata.faviconUrl ?? existing.faviconUrl;
  // 内存展示保留页面原值；持久化归一化只在 updateScopes 写盘前比较，避免 data/file 图标更新被跳过。
  if (title === existing.title && faviconUrl === existing.faviconUrl) return;
  updateScopes((state) => ({
    ...state,
    [scopeKey]: current.map((item) => (item.url === url ? { ...item, title, faviconUrl } : item)),
  }));
}

export function isTrackableBrowserVisitUrl(url: string): boolean {
  try {
    const protocol = new URL(url).protocol;
    return protocol === "http:" || protocol === "https:" || protocol === "file:";
  } catch {
    return false;
  }
}

export function useBrowserRecentVisits(scopeKey: string | null): BrowserVisitRecord[] {
  const selector = useMemo(
    () => (state: BrowserRecentVisitsState) =>
      scopeKey ? (state.scopes[scopeKey] ?? EMPTY_VISITS) : EMPTY_VISITS,
    [scopeKey],
  );
  return useBrowserRecentVisitsStore(selector);
}

const EMPTY_VISITS: BrowserVisitRecord[] = [];


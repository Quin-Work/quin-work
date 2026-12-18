import {
  clearPersistedBrowserRecentVisits,
  readBrowserRecentVisits,
  readPersistedScopeVisits,
  useBrowserRecentVisitsStore,
} from "@/store/browserRecentVisitsStore.js";

// 最近访问缩略图的异步缓存（IndexedDB）。localStorage 只存元数据，截图体积大且可以重建，
// 所以单独放一层：内存里跟着访问记录走，落盘按访问版本淘汰，最多保留 100 张。

const PREVIEW_LIMIT = 100;
const MAX_PREVIEW_LENGTH = 48 * 1024;

type CachedPreview = {
  key: string;
  scopeKey: string;
  url: string;
  lastVisitedAt: number;
  data: string;
};

function isPreviewData(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.startsWith("data:image/jpeg;base64,") &&
    value.length <= MAX_PREVIEW_LENGTH
  );
}

export function updateBrowserVisitPreview(
  scopeKey: string | null,
  url: string,
  lastVisitedAt: number,
  data: string,
): void {
  if (!scopeKey || !isPreviewData(data)) return;
  const current = readBrowserRecentVisits(scopeKey);
  const visit = current.find((item) => item.url === url);
  // 截图属于发起时的访问，删除/重新访问后迟到的结果不能复活旧页面。
  if (!visit || visit.lastVisitedAt !== lastVisitedAt || visit.previewDataUrl === data) return;
  useBrowserRecentVisitsStore.setState((state) => ({
    scopes: {
      ...state.scopes,
      [scopeKey]: current.map((item) =>
        item === visit ? { ...item, previewDataUrl: data } : item,
      ),
    },
  }));
}

function previewRows(): CachedPreview[] {
  return Object.entries(useBrowserRecentVisitsStore.getState().scopes)
    .flatMap(([scopeKey, visits]) =>
      visits
        .filter((visit) => isPreviewData(visit.previewDataUrl))
        .map((visit) => ({
          key: JSON.stringify([scopeKey, visit.url]),
          scopeKey,
          url: visit.url,
          lastVisitedAt: visit.lastVisitedAt,
          data: visit.previewDataUrl!,
        })),
    )
    .sort((a, b) => b.lastVisitedAt - a.lastVisitedAt)
    .slice(0, PREVIEW_LIMIT);
}

let previewDatabase: Promise<IDBDatabase> | undefined;
function openPreviewDatabase(): Promise<IDBDatabase> {
  return (previewDatabase ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("quin-browser-visit-previews", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("previews", { keyPath: "key" });
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => {
      previewDatabase = undefined;
      reject(request.error);
    };
  }));
}

async function persistPreviewCache(clearAll = false): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const database = await openPreviewDatabase();
  await new Promise<void>((resolve, reject) => {
    // 在同一读写事务中读取共享缓存；窗口内快照看不到其他窗口新增的图片。
    const transaction = database.transaction("previews", "readwrite");
    const store = transaction.objectStore("previews");
    if (clearAll) store.clear();
    const request = clearAll ? null : store.getAll();
    if (request)
      request.onsuccess = () => {
        try {
          const previous = request.result as CachedPreview[];
          const scopes = new Map<string, ReturnType<typeof readPersistedScopeVisits>>();
          const isCurrent = (row: CachedPreview) => {
            if (!scopes.has(row.scopeKey)) {
              scopes.set(row.scopeKey, readPersistedScopeVisits(row.scopeKey));
            }
            return scopes
              .get(row.scopeKey)!
              .some((visit) => visit.url === row.url && visit.lastVisitedAt === row.lastVisitedAt);
          };
          // storage 事件可能尚未送达；以持久化访问版本拒绝清理前的迟到写入。
          const local = previewRows().filter(isCurrent);
          const next = [
            ...local,
            ...previous.filter(
              (row) => isCurrent(row) && !local.some((item) => item.key === row.key),
            ),
          ]
            .sort((a, b) => b.lastVisitedAt - a.lastVisitedAt)
            .slice(0, PREVIEW_LIMIT);
          for (const row of previous)
            if (!next.some((item) => item.key === row.key)) store.delete(row.key);
          for (const row of next)
            if (
              !previous.some(
                (old) =>
                  old.key === row.key &&
                  old.data === row.data &&
                  old.lastVisitedAt === row.lastVisitedAt,
              )
            )
              store.put(row);
        } catch {
          transaction.abort();
        }
      };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Preview transaction aborted"));
  });
}

async function initializePreviewCache(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const database = await openPreviewDatabase();
    const rows = await new Promise<CachedPreview[]>((resolve, reject) => {
      const request = database.transaction("previews").objectStore("previews").getAll();
      request.onsuccess = () => resolve(request.result as CachedPreview[]);
      request.onerror = () => reject(request.error);
    });
    for (const row of rows) {
      const visit = readBrowserRecentVisits(row.scopeKey).find((item) => item.url === row.url);
      if (visit && !visit.previewDataUrl && visit.lastVisitedAt === row.lastVisitedAt)
        updateBrowserVisitPreview(row.scopeKey, row.url, row.lastVisitedAt, row.data);
    }
    const persist = () => {
      void persistPreviewCache().catch(() => {
        // 缓存失败不阻断导航；显式清空仍向调用方报告失败。
      });
    };
    useBrowserRecentVisitsStore.subscribe(persist);
    persist();
  } catch {
    // 无存储权限时继续使用图标。
  }
}

/** 清空访问历史（元数据 + 缩略图）；调用方可据此向设置页报告存储失败。 */
export async function clearBrowserRecentVisits(): Promise<void> {
  useBrowserRecentVisitsStore.setState({ scopes: {} });
  clearPersistedBrowserRecentVisits();
  await persistPreviewCache(true);
}

void initializePreviewCache();

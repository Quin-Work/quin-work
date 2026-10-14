/**
 * "上次看的是哪张画布"的记住（PRD-Luan-Work.md FR-20.3）。
 *
 * 三条刻意的取舍：
 * - **存本地（localStorage）而不是存画布文档或 tab 模型**：这说的是"这台机器上的这个视图
 *   上次在看哪一张"，是**视图偏好**而不是画布的事实。写进文档会让它跟着画布走（别处打开也变成它），
 *   写进 tab 模型则要为"改一个字段"多铺一路回调。
 * - **按 scopeKey 分区**：同一个会话打开的画布列表与工作区身份不同，混在一个键下会互相覆盖。
 * - **坏数据一律当"没有记住"**：读不出来就回到默认那张（按 scopeKey 推导），
 *   而不是让画布打不开——这与 `canvasStore` 的坏数据策略一致。
 */

const ACTIVE_CANVAS_KEY_PREFIX = "luan-canvas-active:";

export interface ActiveCanvasStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function activeCanvasStorageKey(scopeKey: string): string {
  return `${ACTIVE_CANVAS_KEY_PREFIX}${scopeKey}`;
}

export function readActiveCanvasId(
  storage: ActiveCanvasStorage | undefined,
  scopeKey: string,
): string | undefined {
  if (!storage) return undefined;
  try {
    const raw = storage.getItem(activeCanvasStorageKey(scopeKey));
    const trimmed = raw?.trim() ?? "";
    // 画布 id 有白名单（见 `canvasId.ts`）：读出来的值不合规就当没记住，
    // 免得把一个非法 id 传给服务（那边会拒，而用户只看到"打不开"）。
    return /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u.test(trimmed) ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

export function writeActiveCanvasId(
  storage: ActiveCanvasStorage | undefined,
  scopeKey: string,
  canvasId: string,
): void {
  if (!storage) return;
  try {
    storage.setItem(activeCanvasStorageKey(scopeKey), canvasId);
  } catch {
    // 写不进去不是致命错误（隐私模式、配额满）：下次打开回到默认那张画布而已，不该打断当前操作。
  }
}

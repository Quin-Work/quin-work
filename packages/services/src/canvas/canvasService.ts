import type { ICanvasService } from "./canvas.js";
import { createCanvasStore, type CanvasStoreOptions } from "./canvasStore.js";

/**
 * 无限画布的服务面（PRD-Quin-Work.md FR-20.3 / 20.4）。
 *
 * 这一层只做"把落盘真相搬到 Host 侧"，业务规则（模型校验、路径白名单、原子写）
 * 全在 `canvasStore.ts` 与 `canvas.ts` 里——两份规则最后一定会漂移。
 *
 * 方法刻意保持"文档级"（整份读、整份写）：画布的编辑在渲染层是**连续交互**
 * （拖动、框选、对齐），逐字段 RPC 会变成一秒钟几十次往返；一次交互结束写一份文档
 * 才是这个数据形状该有的粒度。
 */

export interface CreateCanvasServiceOptions extends CanvasStoreOptions {
  /** 注入时钟便于测试生成稳定 id。 */
  readonly now?: () => Date;
}

export function createCanvasService(options: CreateCanvasServiceOptions = {}): ICanvasService {
  const store = createCanvasStore(options);
  const now = options.now ?? (() => new Date());

  return {
    async listCanvases(params) {
      return store.list(params.workspaceId);
    },
    async readCanvas(params) {
      return store.read(params.workspaceId, params.canvasId);
    },
    async createCanvas(params) {
      const id = params.id ?? generateCanvasId(params.workspaceId, now());
      return store.create({ id, name: params.name, workspaceId: params.workspaceId });
    },
    async writeCanvas(params) {
      return store.write(params.document);
    },
    async renameCanvas(params) {
      return store.rename(params.workspaceId, params.canvasId, params.name);
    },
    async deleteCanvas(params) {
      return { deleted: await store.remove(params.workspaceId, params.canvasId) };
    },
    async canvasDirectory(params) {
      return { directory: store.directoryFor(params.workspaceId) };
    },
  };
}

/**
 * 生成画布 id：`canvas-<时间戳>-<4 位随机>`。
 *
 * 用时间戳 + 随机后缀而不是 UUID：画布文件名是给人看的（`~/.quin/canvas/...`），
 * 一眼能看出先后顺序比"全局唯一但不可读"更实用；随机后缀负责避免同毫秒冲突。
 */
function generateCanvasId(workspaceId: string, date: Date): string {
  const stamp = date
    .toISOString()
    .replace(/[-:.TZ]/gu, "")
    .slice(0, 14);
  const suffix = Math.random().toString(36).slice(2, 6);
  const prefix = `canvas-${stamp}-${suffix}`;
  // 工作区不同的画布目录也不同，所以 id 里不需要再编码工作区；这里只做长度保护。
  return prefix.length > 64 ? prefix.slice(0, 64) : prefix;
}

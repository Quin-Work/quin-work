import { z } from "zod";
import { boardSnapshotSchema } from "./boardSnapshot.js";
import { ServiceChannels } from "@luan/shared";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * 无限画布的数据模型（PRD-Luan-Work.md FR-20.1 ~ FR-20.5）。
 *
 * 两条设计决定值得说清楚，因为它们决定了后面所有代码的形状：
 *
 * 1. **节点是判别联合**（`kind` 决定其余字段），不是一个"大对象 + 一堆可选字段"。
 *    判别联合让非法组合**写不出来**——表格节点不该有视频的播放字段，
 *    可选字段堆在一起时这种错误只能靠运行时检查发现。
 * 2. **HTML 节点带 `cspReady`**（FR-20.8）：CSP 未落地时渲染层要降级成
 *    「源码视图 + 新窗口打开」，而不是"尝试 iframe 然后失败"。状态写在数据里，
 *    渲染层不需要猜当前环境能不能沙箱。
 *
 * 画布本身不存"节点内容"：图片、视频、产物都只存**引用**（`luan-artifact://` 或绝对路径）。
 * 把二进制塞进画布文档会让它变成几 MB 的 JSON，列表、diff、手改全部变得不可用。
 */

export const CANVAS_DOCUMENT_VERSION = 1;

/** 画布 id 与工作区标签的白名单：只允许字母数字与 `._-`，从源头挡掉 `..` 与绝对路径。 */
export const CANVAS_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u;

export const CANVAS_NAME_MAX_LENGTH = 120;
export const CANVAS_NODE_ID_MAX_LENGTH = 128;
/** 单张画布的节点上限（FR-20.36 的降级阈值量级；真正降级由渲染层做）。 */
export const CANVAS_MAX_NODES = 2000;
/** 一张画布最多多少张画布（防手滑脚本把目录写爆）。 */
export const CANVAS_MAX_DOCUMENTS_PER_WORKSPACE = 500;

export class CanvasDocumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CanvasDocumentError";
  }
}

const canvasIdSchema = z
  .string()
  .regex(CANVAS_ID_PATTERN, "画布 id 只允许字母数字与 . _ -，且需以字母数字开头");
const canvasNameSchema = z.string().trim().min(1).max(CANVAS_NAME_MAX_LENGTH);
const nodeIdSchema = z.string().trim().min(1).max(CANVAS_NODE_ID_MAX_LENGTH);

export const canvasViewportSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  /** 10% ~ 400%（FR-20.1）。 */
  zoom: z.number().finite().min(0.1).max(4),
});

const baseNodeFields = {
  id: nodeIdSchema,
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().finite().positive(),
  height: z.number().finite().positive(),
  zIndex: z.number().int(),
  /** 锁定位置（FR-20.14）：拖动与自动布局都会跳过它。 */
  locked: z.boolean().optional(),
  /** 分组（FR-20.22）：组内整体移动。分组本身也是一类节点。 */
  groupId: nodeIdSchema.optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(32).optional(),
  note: z.string().max(4000).optional(),
  /** 产出它的会话（FR-20.29）：节点能跳回原会话，会话能跳回节点。 */
  sourceSessionId: z.string().trim().min(1).max(200).optional(),
  /**
   * 节点标题的**本地覆盖**（FR-20.14 的"重命名"）。
   *
   * 与产物的派生标题分开存：派生标题来自上游清单、随时可能变，用户自己起的名字不能被它冲掉。
   * 因此这里是"有就用它、没有就用派生的"，而不是把派生标题也抄一份进来。
   */
  title: z.string().trim().min(1).max(120).optional(),
} as const;

const artifactRefSchema = z.string().trim().min(1).max(2000);

export const canvasNodeSchema = z.discriminatedUnion("kind", [
  z.object({
    ...baseNodeFields,
    kind: z.literal("image"),
    artifactUri: artifactRefSchema,
    /** 原始尺寸还是适应框（FR-20.6）。 */
    fit: z.enum(["original", "contain"]).optional(),
    alt: z.string().max(500).optional(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("video"),
    artifactUri: artifactRefSchema,
    /** 封面帧；默认不自动播放、不预加载（FR-20.7）。 */
    posterUri: artifactRefSchema.optional(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("markdown"),
    artifactUri: artifactRefSchema.optional(),
    /** 小段内联文本可以直接写在文档里；大段一律走引用。 */
    source: z.string().max(20_000).optional(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("chart"),
    artifactUri: artifactRefSchema.optional(),
    source: z.string().max(20_000).optional(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("table"),
    artifactUri: artifactRefSchema.optional(),
    source: z.string().max(20_000).optional(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("metrics"),
    artifactUri: artifactRefSchema.optional(),
    source: z.string().max(20_000).optional(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("file"),
    /** 工作区内的文件卡片（FR-20.11）：路径与产物引用二选一。 */
    path: z.string().trim().min(1).max(2000).optional(),
    artifactUri: artifactRefSchema.optional(),
    fileName: z.string().trim().min(1).max(300),
    mimeType: z.string().max(120).optional(),
    sizeBytes: z.number().int().nonnegative().optional(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("pdf"),
    path: z.string().max(2000).optional(),
    artifactUri: artifactRefSchema.optional(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("office"),
    path: z.string().max(2000).optional(),
    artifactUri: artifactRefSchema.optional(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("board"),
    /** 复用既有 whiteboard 数据模型（FR-20.12），这里只存它的 id。 */
    boardId: z.string().trim().min(1).max(200),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("session"),
    sessionId: z.string().trim().min(1).max(200),
    turnId: z.string().trim().min(1).max(200).optional(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("html"),
    artifactUri: artifactRefSchema,
    /**
     * CSP 是否已就绪（FR-6.11 / FR-6.15）。未就绪时渲染层显示「源码视图 + 新窗口打开」，
     * 不去尝试 iframe——尝试失败比直接降级更让用户困惑。
     */
    cspReady: z.boolean(),
  }),
  z.object({
    ...baseNodeFields,
    kind: z.literal("group"),
    /** 组内成员 id（FR-20.22）。 */
    memberIds: z.array(nodeIdSchema).max(500),
    collapsed: z.boolean().optional(),
  }),
]);

export type CanvasNode = z.infer<typeof canvasNodeSchema>;
export type CanvasNodeKind = CanvasNode["kind"];

/**
 * 画布文档里**只属于界面**的那部分（FR-20.14 / FR-20.27）。
 *
 * 为什么单开一节而不是塞进节点：这两件事说的都不是"某个节点是什么"，
 * 而是"这张桌面上发生了什么"——被拿走的节点、以及复制出来的节点与原件的关系。
 * 把它们塞进节点会让"隐藏"需要一个不存在的节点、让"副本"需要把内容也存一份。
 */
export const canvasDocumentUiSchema = z
  .object({
    /** 副本节点 id → 原件 id（FR-20.14 的"复制"）。 */
    copies: z.record(nodeIdSchema, nodeIdSchema),
    /**
     * 分组（FR-20.22）：组只记成员与折叠状态，几何仍然只存在节点上。
     * 键是组 id，值是 `{ memberIds, collapsed?, name? }`。
     */
    groups: z
      .record(
        nodeIdSchema,
        z
          .object({
            collapsed: z.boolean().optional(),
            memberIds: z.array(nodeIdSchema).min(2).max(CANVAS_MAX_NODES),
            name: z.string().trim().min(1).max(CANVAS_NAME_MAX_LENGTH).optional(),
          })
          .strict(),
      )
      .optional(),
    /** 从画布上移除的节点 id（FR-20.14 的"删除"）：收起来了，不是删了。 */
    hidden: z.array(nodeIdSchema).max(CANVAS_MAX_NODES),
    /**
     * 画板引擎（Quickdraw 移植版）的快照：白板层（笔画/形状/便签）与产物节点的位置。
     * 可选——旧文档没有这一节也要能读，缺省等于"这张画布还没用画板引擎画过东西"。
     */
    board: boardSnapshotSchema.optional(),
  })
  .strict();

export const canvasDocumentSchema = z
  .object({
    version: z.literal(CANVAS_DOCUMENT_VERSION),
    id: canvasIdSchema,
    name: canvasNameSchema,
    workspaceId: z.string().trim().min(1).max(300),
    viewport: canvasViewportSchema,
    nodes: z.array(canvasNodeSchema).max(CANVAS_MAX_NODES),
    /**
     * 界面态。**可选**：老文档（或手写的文档）没有这一节也要能读，
     * 缺省等于"没有隐藏、没有副本"——那是这两个字段的自然零值。
     */
    ui: canvasDocumentUiSchema.optional(),
    createdAt: z.string().trim().min(1),
    updatedAt: z.string().trim().min(1),
  })
  .strict();

export type CanvasDocument = z.infer<typeof canvasDocumentSchema>;

/** 列表页要的元信息：**不含节点正文**（画布可能有 200 个节点，列表不需要它们）。 */
export interface CanvasDocumentSummary {
  id: string;
  name: string;
  nodeCount: number;
  updatedAt: string;
  createdAt: string;
}

export function summarizeCanvasDocument(document: CanvasDocument): CanvasDocumentSummary {
  return {
    createdAt: document.createdAt,
    id: document.id,
    name: document.name,
    nodeCount: document.nodes.length,
    updatedAt: document.updatedAt,
  };
}

/** 新建一张空画布。调用方给 id 与名称，其余字段由这里统一填，避免各处拼装出不一致的文档。 */
export function createEmptyCanvasDocument(input: {
  id: string;
  name: string;
  workspaceId: string;
  now?: Date;
}): CanvasDocument {
  const now = (input.now ?? new Date()).toISOString();
  return {
    version: CANVAS_DOCUMENT_VERSION,
    id: input.id,
    name: input.name,
    workspaceId: input.workspaceId,
    viewport: { x: 0, y: 0, zoom: 1 },
    nodes: [],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * 无限画布的服务契约（PRD-Luan-Work.md FR-20.3 / 20.4）。
 *
 * **契约必须住在这个文件里**，而不是 `canvasService.ts`：根 `index.ts` 只允许导出
 * 「descriptor + 类型 + 纯模型」，而 `canvasService.ts` 会 import 落盘层
 * （→ `fs/atomicFileUtils` → `node:timers/promises`）。渲染层经 `@luan/services`
 * 拉进那条链的话，**整个应用会黑屏**（仓库里已有先例，index.ts 里写着这条注释）。
 *
 * 方法刻意保持"文档级"（整份读、整份写）：画布编辑在渲染层是连续交互（拖动、框选、对齐），
 * 逐字段 RPC 会变成一秒钟几十次往返；一次交互结束写一份文档才是这个数据形状该有的粒度。
 */
export interface CanvasCreateInput {
  workspaceId: string;
  /** 不传则按时间生成一个合法 id（渲染层不必自己造 id）。 */
  id?: string;
  name: string;
}

export interface ICanvasService {
  /** 某个工作区的画布列表（只含元信息）。 */
  listCanvases(params: { workspaceId: string }): Promise<CanvasDocumentSummary[]>;
  /** 读一份画布；不存在返回 `null`。 */
  readCanvas(params: { workspaceId: string; canvasId: string }): Promise<CanvasDocument | null>;
  createCanvas(params: CanvasCreateInput): Promise<CanvasDocument>;
  writeCanvas(params: { document: CanvasDocument }): Promise<CanvasDocument>;
  renameCanvas(params: {
    workspaceId: string;
    canvasId: string;
    name: string;
  }): Promise<CanvasDocument>;
  deleteCanvas(params: { workspaceId: string; canvasId: string }): Promise<{ deleted: boolean }>;
  /** 画布目录（设置页/调试用："打开画布目录"）。 */
  canvasDirectory(params: { workspaceId: string }): Promise<{ directory: string }>;
}

export const ICanvasService = createServiceDescriptor<ICanvasService>(ServiceChannels.Canvas);

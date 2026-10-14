# 无限画布的数据模型与持久化（PRD-Luan-Work.md FR-20）

## 为什么这一层先做

FR-20 有 36 条需求，但**没有数据模型就没有画布**：节点放哪、多大、谁在上层、
分组怎么表示、跨会话怎么恢复——这些先定下来，渲染层（`packages/ui/src/canvas/`）
才有东西可画。PRD 的分层裁决也是这么切的：

- **数据模型与持久化 → `packages/services/src/canvas/`**（可纳管、可服务端持久化）；
- **渲染 → `packages/ui/src/canvas/`**（纯 UI，用已在依赖树里的 `@xyflow/react`）。

不新增包：`@xyflow/react` 已经是 `packages/ui` 的直接依赖。

## 落盘位置与形状

```
<dataRoot>/canvas/<workspaceLabel>/<canvasId>.json
```

- `workspaceLabel` 由工作区标识推导（与记忆同一套规则：可读前缀 + 短哈希）；
- 一个 workspace 可有**多张**画布（FR-20.3）；
- 每张画布一个 JSON 文件，**人可读**、可版本化、可手改；
- `LUAN_CANVAS_DIR` 可覆盖根目录（与 `LUAN_IDENTITY_DIR` 同一套纪律）。

### 为什么一个画布一个文件

把整张画布写进一个文件意味着"改一个节点的位置"要重写整份文档——但那已经是**同一张画布**
的全部状态，拆得更细只会引入跨文件一致性问题（节点在 A 文件、分组在 B 文件，
半写状态下读出来就是坏的）。落盘用**原子写**（临时文件 + 改名）保证外部读到的永远是完整版本。

## 文档模型

```ts
CanvasDocument {
  version: 1
  id: string                 // 文件名主干（受限字符集）
  name: string
  workspaceId: string
  viewport: { x, y, zoom }   // FR-20.5 视口记忆
  nodes: CanvasNode[]
  createdAt / updatedAt: ISO 字符串
}
```

节点是**判别联合**（kind 决定其余字段），而不是"一个大对象加一堆可选字段"：
判别联合让非法组合根本写不出来（表格节点不该有视频的播放字段）。

| kind                                       | 用途                       | 关键字段                                                |
| ------------------------------------------ | -------------------------- | ------------------------------------------------------- |
| `image` / `video`                          | 内联媒体（FR-20.6 / 20.7） | `artifactUri`、`fit: "original" \| "contain"`           |
| `markdown` / `chart` / `table` / `metrics` | 产物渲染（FR-20.9）        | `artifactUri`、`source`（可选内联文本）                 |
| `file`                                     | 文件卡片（FR-20.11）       | `path` 或 `artifactUri`、`fileName`、`size`、`mimeType` |
| `pdf` / `office`                           | 预览复用（FR-20.10）       | `path` 或 `artifactUri`                                 |
| `board`                                    | 白板嵌入（FR-20.12）       | `boardId`（复用既有 whiteboard 数据模型，不改造）       |
| `session`                                  | 会话快照（FR-20.13）       | `sessionId`、`turnId?`                                  |
| `html`                                     | 沙箱 iframe（FR-20.8）     | `artifactUri`、`cspReady: boolean`                      |

**HTML 节点的降级是显式字段而不是猜测**：CSP 未落地时 `cspReady=false`，
渲染层据此显示「源码视图 + 新窗口打开」（PRD 的硬依赖裁决）。

通用几何字段：`id`、`x`、`y`、`width`、`height`、`zIndex`、`locked?`、`groupId?`、
`tags?`、`note?`、`sourceSessionId?`（FR-20.29 双向关联）、`originWorkspace?`、
以及 **`title?`**——节点标题的**本地覆盖**（FR-20.14 的重命名）。它与产物的派生标题分开存：
派生标题来自上游清单、随时可能变，用户自己起的名字不能被它冲掉。

### 界面态那一节（`ui`，可选）

```ts
CanvasDocument.ui?: {
  copies: Record<节点 id, 原件 id>   // FR-20.14 的"复制"：副本与原件共用内容，只多一条关系
  hidden: string[]                  // FR-20.14 的"删除"：收起来了，不是删了
}
```

它说的是"这张桌面上发生了什么"，而不是"某个节点是什么"——所以没有塞进节点：
塞进去会让"隐藏"需要一个不存在的节点、让"副本"需要把内容也存一份。
**可选**：老文档与手写文档没有这一节也要能读，缺省等于两个字段的自然零值。

## 读写语义

- **读**：文件不存在返回 `null`（不是空画布——"没有这张画布"和"画布是空的"是两件事）；
  内容坏掉时抛 `CanvasDocumentError`，不静默返回空画布（那会让用户以为画布被清空了）；
- **写**：总是写 `version: 1` 与新的 `updatedAt`；原子写；
- **列表**：只读每个文件的元信息（id/name/节点数/updatedAt），**不把全文读进内存**——
  画布里可能有 200 个节点，列表页不需要它们；
- **删除**：连同文件一起删；不存在时返回 `false`（幂等）。
- **路径安全**：`canvasId` 与 `workspaceLabel` 都过白名单（字母数字 `._-`），拒绝 `..` 与绝对路径。

## 验收场景

- 写入后读回：节点、视口、名称、时间戳一致；
- 列表不加载全文（用"文件里塞了超大节点数组，列表仍很快"来间接验证语义：只解析元信息）；
- 读不存在的画布返回 `null`；读坏文件抛错；
- 非法 id（`../x`、绝对路径）被拒；
- 重命名只改 `name`，不动节点与视口；
- 删除后列表里不再出现，重复删除返回 `false`。

## 与既有「产物画布」的关系（重要，别造第二张画布）

仓库里**已经有一张画布**：`packages/ui/src/app-shell/canvas/`（PRD FR-15.10 的产物画布，
挂在侧栏 `canvas` tab 上）。它已经具备：手写 pan/zoom/marquee/移动、
自动排布（`canvasLayout.ts`）、并排对比（`CanvasCompareDialog.tsx`）、工具条、
以及**按 scopeKey 存进 localStorage 的条目位置与视口**（`canvasStore.ts`）。

本模块**不是**它的替代，而是补上它缺的那两件（这正是 FR-20 现状缺口里写的）：

| FR-20 缺口             | 既有实现                                    | 本模块                                                                      |
| ---------------------- | ------------------------------------------- | --------------------------------------------------------------------------- |
| **FR-20.4 持久化位置** | localStorage（浏览器侧，跨设备/跨端不共享） | `~/.luan/canvas/<workspaceLabel>/<canvasId>.json`（Host 侧，per-workspace） |
| **FR-20.3 多画布**     | 单张（一个 scopeKey 一份状态）              | 一个 workspace 多张画布，可命名/重命名/删除                                 |

**迁移方向**：既有画布的渲染、排布、对比继续留在 `app-shell/canvas/`；
把它的「位置 + 视口」持久化从 localStorage 换成这里的文档存储（**单一写者**），
而不是新写一套渲染层。写这条是因为差点犯过：先按"渲染放 `packages/ui/src/canvas/`"
新写了一份画布表面，发现与既有实现重复，已删除——同一个功能不该有两个实现。

## 硬约束：契约不能住在会拉 Node 链的模块里

`ICanvasService`（接口 + descriptor）住在 `canvas.ts`（纯模型，只依赖 zod 与 `@luan/shared`），
**不在 `canvasService.ts`**。原因不是洁癖，是踩过的坑：

根 `index.ts` 会被渲染层 value import 拉进浏览器包。只要它导出**任何**会连带
`canvasStore.ts` 的符号（store 工厂、甚至 `ICanvasService` 若定义在实现文件里），
打包链就会走到 `fs/atomicFileUtils.ts` → `node:timers/promises`，
渲染层加载即抛错——**整个桌面端黑屏**。

`packages/services/src/index.ts` 里原本就写着这条规则的注释（onboarding 服务那段），
我在 canvas 上违反了它一次，真机表现为白屏加控制台
`Module "node:timers/promises" has been externalized for browser compatibility`。
所以：**根 index 只导出 descriptor + 类型 + 纯模型；实现与落盘层只从 `node.ts` 走。**


## 画板引擎（Quickdraw 移植版）的快照落点

`ui.board`（可选）存放画板引擎的整份快照：`{ version: 1, records: { id: 记录 } }`，
与引擎 `store.getSnapshot().document.store` 同构（往复转换见 `boardSnapshot.ts`）。

三条决定：

1. **与产物节点同生共死**：白板层的笔画与画布上的产物节点必须存在同一份文档里——
   分两份存储会出现"产物在、笔画丢"的半张画布，用户看到的是坏掉的工作台；
2. **`ui` 是既有归属**：这一节本来就是"这张桌面上发生了什么"（副本/分组/隐藏），
   画板快照同理，不为它新开文档类型、也不塞进节点（节点描述的是"某个节点是什么"）；
3. **宽松但受限**：记录是引擎自己的可辨识联合，服务层复制一份 zod 联合只会让两边永久漂移，
   所以只校验"对象 + 非空 id + typeName + 数字 z"，另设两道天花板
   （单条字段数 64、总记录数 5000）——跑飞的客户端写不出一张几百 MB 的画布。

旧文档没有这一节照常可读（`board` 缺省 = 这张画布还没用画板引擎画过东西）。

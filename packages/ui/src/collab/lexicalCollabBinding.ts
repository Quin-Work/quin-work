import type { Provider } from "@lexical/yjs";
import type { LexicalEditor } from "lexical";
import { $createParagraphNode, $createTextNode, $getRoot } from "lexical";

import type { CollabRoom } from "@quin/collab";

import { PROGRAMMATIC_UPDATE_TAG } from "@/lib/editorUpdateTags.js";

/**
 * Lexical ↔ Yjs 的**节点级绑定**（PRD-Quin-Work.md FR-5.10）。
 *
 * 这一层只做一件事：把已有的 `CollabRoom` 适配成 `@lexical/yjs` 要的 `Provider`。
 * 之前是"文本级"同步（把整篇 `Y.Text` 内容互相覆盖），节点级绑定之后**每个节点各自合并**——
 * 两个人在不同段落里打字不会互相抹掉。
 *
 * 三条必须说清的事：
 *
 * 1. **传输不用动**：房间本来就持有 `Y.Doc`，客户端也早就在传 Yjs 增量（`sync-request`/`update`）。
 *    所以"已同步"对我们是"本地文档就绪"——`connect()` 后下一个宏任务里发 `sync(true)` 即可，
 *    不假装做了一次网络握手；
 * 2. **播种只在共享文档为空时发生**：`@lexical/yjs` 的 bootstrap 条件是
 *    `shouldBootstrap && root.isEmpty() && root._xmlText._length === 0`，我们只要给 `initialEditorState`。
 *    播种内容优先用**旧的文本级内容**（升级前房间里已有的草稿），否则用本地草稿；
 * 3. **awareness 用房间那一份**：光标/在线状态已经在房间层做过了，这里不再造一套。
 */

export interface CollabLexicalBinding {
  /** 卸载时清掉待发的宏任务，避免留一个"幽灵 sync"。 */
  dispose(): void;
  provider: Provider;
}

type SyncListener = (isSynced: boolean) => void;
type StatusListener = (payload: { status: string }) => void;

/**
 * 编辑器级协同绑定（PRD D8「一次做到实时协同编辑」）。
 *
 * 2026-09-22 真机：装配 `<CollaborationPlugin>` 后输入框进入 `Maximum update depth exceeded`——
 * 协同绑定把远端变更回灌成编辑器更新，编辑器的 `onChange` 又同步驱动 composer 的 `setState`，
 * 两边在同一批次里互相触发。当时的结论是"必须先有'这次更新来自远端'这个信号才能开"。
 *
 * **那个信号已经做出来了**（`editorChangeMirroring`）：远端协同更新改为**推迟一拍**镜像
 * （`queueMicrotask`），本地输入仍同步镜像。两件事因此分开：
 *   - 环被切断（同步 setState ↔ 编辑器回灌不再同批次）；
 *   - 文本仍然会到 composer 的 `textRef`（提交与自动保存读它）——**直接跳过会丢协作者的字**。
 *
 * 配套的一条：协同中**本地草稿不回灌**编辑器（见 `ConversationComposer` 的草稿恢复注释），
 * 否则"我重写全文"会覆盖协作者的改动。
 *
 * **仍未验的**：双客户端真机（两个窗口/两台机器同时打字）。一行回退方式：
 * 把这里改回 `false`（房间与 presence 不受影响，只是编辑器不参与节点级合并）。
 */
export const EDITOR_COLLAB_BINDING_ENABLED = true;

export function createCollabLexicalBinding(room: CollabRoom): CollabLexicalBinding {
  const syncListeners = new Set<SyncListener>();
  const statusListeners = new Set<StatusListener>();
  let pending: ReturnType<typeof setTimeout> | null = null;

  const provider: Provider = {
    // 与房间共用同一份 awareness：光标、在线名单都走既有那条链路。
    // 经 unknown：y-protocols 的 Awareness 与 Lexical 的 ProviderAwareness 方法一致，
    // 但 getStates() 的泛型形态不同，直接断言会被 TS 判成"不重叠"。
    awareness: room.awareness as unknown as Provider["awareness"],
    connect(): void {
      // 房间已经连着：这里只负责"告诉绑定可以开始了"。
      // 用宏任务而不是微任务——绑定在同一个 effect 批次里注册 `sync` 监听，
      // 微任务会赶在注册之前把事件发掉（踩过一次的顺序问题）。
      if (pending !== null) clearTimeout(pending);
      pending = setTimeout(() => {
        pending = null;
        for (const listener of statusListeners) listener({ status: "connected" });
        for (const listener of syncListeners) listener(true);
      }, 0);
    },
    disconnect(): void {
      if (pending !== null) {
        clearTimeout(pending);
        pending = null;
      }
      for (const listener of statusListeners) listener({ status: "disconnected" });
    },
    on(type: string, listener: never): void {
      if (type === "sync") syncListeners.add(listener as SyncListener);
      else if (type === "status") statusListeners.add(listener as StatusListener);
    },
    off(type: string, listener: never): void {
      if (type === "sync") syncListeners.delete(listener as SyncListener);
      else if (type === "status") statusListeners.delete(listener as StatusListener);
    },
  } as Provider;

  return {
    dispose(): void {
      if (pending !== null) {
        clearTimeout(pending);
        pending = null;
      }
      syncListeners.clear();
      statusListeners.clear();
    },
    provider,
  };
}

/**
 * 播种用哪份文本：**旧的文本级内容优先**（升级前房间里已经有的草稿不能丢），
 * 其次才是本地草稿；都没有就不播种（共享文档为空且本地也空，本来就没什么可播的）。
 */
export function resolveCollabSeedText(params: {
  legacySharedText: string;
  localDraft: string;
}): string {
  if (params.legacySharedText.trim().length > 0) return params.legacySharedText;
  return params.localDraft;
}

/**
 * `initialEditorState`：把播种文本按**空行分段**塞进编辑器（与文本级时代的拆分规则一致，
 * 这样升级后草稿的段落结构不会变）。
 */
export function createCollabInitialEditorState(seedText: string): (editor: LexicalEditor) => void {
  return (editor: LexicalEditor) => {
    editor.update(
      () => {
        const root = $getRoot();
        root.clear();
        const paragraphs = seedText.split("\n\n");
        for (const paragraph of paragraphs) {
          const node = $createParagraphNode();
          if (paragraph.length > 0) node.append($createTextNode(paragraph));
          root.append(node);
        }
        root.getLastChild()?.selectEnd();
      },
      { tag: PROGRAMMATIC_UPDATE_TAG },
    );
  };
}

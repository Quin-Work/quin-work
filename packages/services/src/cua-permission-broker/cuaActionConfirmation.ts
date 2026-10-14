import { ServiceChannels } from "@luan/shared";
import { createServiceDescriptor } from "../descriptors.js";
import type { CuaActionPreview } from "./cuaActionPreview.js";

/**
 * Computer Use 动作前确认的**纯面**（PRD FR-7.7）：描述符与类型。
 *
 * 为什么和实现分成两个文件：**渲染层要 import 这个描述符**（RPC 代理按 channelName 建通道），
 * 而实现里有 `node:crypto`（生成待确认 id）。渲染层的模块图不能出现 Node 内置模块
 * （有一条浏览器边界用例专门守这个），所以"能被 UI 引用的东西"必须不含 Node 依赖。
 *
 * 广播频道名不在这里：宿主发、界面收，两端共用的约定统一放在 `@luan/shared`
 * （`CUA_ACTION_CONFIRMATION_CHANNEL` / `CUA_APP_GRANTS_CHANGED_CHANNEL`）。
 */

export interface CuaPendingActionConfirmation {
  readonly id: string;
  readonly method: string;
  readonly preview?: CuaActionPreview | undefined;
  readonly requestedAtMs: number;
  readonly expiresAtMs: number;
  readonly targetExePath?: string | undefined;
}

export type CuaActionConfirmationDecision = "allow-always" | "allow-once" | "deny";

export interface ICuaActionConfirmationService {
  /** 列出仍然有效的待确认（过期的顺手清掉）。 */
  listPending(): Promise<CuaPendingActionConfirmation[]>;
  /** 给一个待确认下结论；返回是否真的命中了（过期/未知都返回 false）。 */
  respond(params: { id: string; decision: CuaActionConfirmationDecision }): Promise<boolean>;
}

export const ICuaActionConfirmationService = createServiceDescriptor<ICuaActionConfirmationService>(
  ServiceChannels.CuaActionConfirmation,
);

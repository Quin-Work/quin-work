import { ServiceChannels } from "@luan/shared";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * 「宿主事实」的只读面（给设置页用）。**本文件必须保持浏览器安全**：
 * 界面从 `@luan/services` 根入口拿这个描述符，而根入口会被打进浏览器包——
 * 一旦这里 import 了 fs，整条 Node 依赖就会被拖进渲染层（仓库里专门有用例在盯这件事）。
 * 读文件的实现放在 `hostFactsService.ts`（Node 侧），只从 `@luan/services/node` 暴露。
 *
 * 用途：界面上有几件事必须知道**本机状态**，而它们由 CLI/Agent 进程写在磁盘上
 *（沙箱工作副本占了多少、本地生成的工作流模板放哪了）。渲染进程读不到那些目录。
 * 与 FR-20 的「工具产物清单」是同一类问题、同一套做法（见 `session/toolArtifacts.ts`）。
 */

export interface HostFactsSandboxCopies {
  readonly count: number;
  readonly rootDir: string;
  readonly staleCount: number;
  readonly totalBytes: number;
}

export interface HostFactsWorkflow {
  readonly exists: boolean;
  readonly path: string;
}

export interface HostFacts {
  readonly sandboxCopies: HostFactsSandboxCopies;
  readonly workflows: { readonly image: HostFactsWorkflow; readonly video: HostFactsWorkflow };
}

/**
 * 只读面：不创建目录、不删除副本。清理是 `luan sandbox copies prune` 的职责，
 * 界面按钮将来要调的是那条路，而不是让渲染进程直接删文件。
 */
export interface IHostFactsService {
  /** 取当前机器上的宿主事实。目录不存在时返回零值。 */
  get(): Promise<HostFacts>;
}

export const IHostFactsService = createServiceDescriptor<IHostFactsService>(
  ServiceChannels.HostFacts,
);

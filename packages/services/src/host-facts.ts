import { existsSync, lstatSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  COMFY_IMAGE_WORKFLOW_FILE_NAME,
  COMFY_VIDEO_WORKFLOW_FILE_NAME,
  COMFY_WORKFLOW_RELATIVE_DIRECTORY,
  SANDBOX_COPIES_DEFAULT_TTL_MS,
  SANDBOX_COPIES_RELATIVE_DIRECTORY,
} from "@quin/shared";

import type { HostFacts, HostFactsSandboxCopies, HostFactsWorkflow } from "./setting/hostFacts.js";

/**
 * 「宿主事实」的只读读取（给界面用）。**Node 专属**：类型定义在 `setting/hostFacts.ts`
 *（浏览器安全），这里只负责按磁盘状态算出那些值。
 *
 * 界面上有几件事**必须知道本机状态**，但它们都在 agent/宿主进程里：本地生成的工作流模板放哪了、
 * 沙箱工作副本占了多少磁盘。界面进程读同一批文件即可，但**路径约定与默认数字必须只有一份**
 * （放在 `@quin/shared` 的 `cli-paths.ts`），否则会出现"设置页说缺模板、agent 却读到了"这种
 * 从任何一边看都像对方有 bug 的不一致。
 *
 * 本模块**只读**：不创建目录、不删除副本（清理是 `quin sandbox copies prune` 的职责，
 * 界面按钮将来要走那条路，而不是让渲染进程直接删文件）。
 *
 * 与 CLI 侧的既有实现的关系：那边（`sandbox-workspace-lifecycle.ts`）负责**计划与执行回收**，
 * 需要目录名规则、保留名单、三道闸；这里只需要"有几份、占多少、几份过期"，
 * 因此刻意不共用代码——共用会把这层不需要的删除能力也带进来。
 */

export type { HostFacts, HostFactsSandboxCopies, HostFactsWorkflow };

export interface ReadHostFactsInput {
  readonly now?: number | undefined;
  readonly rootDir?: string | undefined;
  /** 应用配置目录（`getAppConfigDir()` 的产物）；缺省时不读任何东西（返回零值）。 */
  readonly storageRoot?: string | undefined;
}

/** 沙箱副本目录名规则（与 CLI 侧同一形状：`<名>-<8 位十六进制>`）。 */
const SANDBOX_COPY_DIR_PATTERN = /^[\w.-]{1,60}-[0-9a-f]{8}$/u;

function directoryBytes(path: string): number {
  let total = 0;
  const walk = (current: string): void => {
    let entries: string[];
    try {
      entries = readdirSync(current);
    } catch {
      return;
    }
    for (const entry of entries) {
      const child = join(current, entry);
      let stat: ReturnType<typeof lstatSync>;
      try {
        stat = lstatSync(child);
      } catch {
        continue;
      }
      // 符号链接不算体积（跟随会把别人的目录算进来，甚至走出根目录）。
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        walk(child);
        continue;
      }
      total += stat.size;
    }
  };
  walk(path);
  return total;
}

export function readHostFacts(input: ReadHostFactsInput = {}): HostFacts {
  const storageRoot = input.storageRoot;
  const sandboxRoot =
    input.rootDir ??
    (storageRoot ? join(storageRoot, ...SANDBOX_COPIES_RELATIVE_DIRECTORY.split("/")) : undefined);
  const workflowPath = (fileName: string): string | undefined =>
    storageRoot ? join(storageRoot, ...COMFY_WORKFLOW_RELATIVE_DIRECTORY.split("/"), fileName) : undefined;

  // `input.now` 是**数值**（不是时钟函数）：写成 `?? Date.now` 会让下面变成"函数减数字" = NaN，
  // 于是所有副本都不算过期——而这种错在真实数据上表现为"过期数永远是 0"，很难联想到类型。
  const now = input.now ?? Date.now();
  let count = 0;
  let staleCount = 0;
  let totalBytes = 0;
  if (sandboxRoot) {
    let names: string[] = [];
    try {
      names = readdirSync(sandboxRoot);
    } catch {
      names = [];
    }
    for (const name of names) {
      if (!SANDBOX_COPY_DIR_PATTERN.test(name)) continue;
      const path = join(sandboxRoot, name);
      let stat: ReturnType<typeof lstatSync>;
      try {
        stat = lstatSync(path);
      } catch {
        continue;
      }
      if (!stat.isDirectory() || stat.isSymbolicLink()) continue;
      count += 1;
      totalBytes += directoryBytes(path);
      if (now - stat.mtimeMs >= SANDBOX_COPIES_DEFAULT_TTL_MS) staleCount += 1;
    }
  }

  const imagePath = workflowPath(COMFY_IMAGE_WORKFLOW_FILE_NAME);
  const videoPath = workflowPath(COMFY_VIDEO_WORKFLOW_FILE_NAME);
  return {
    sandboxCopies: {
      count,
      rootDir: sandboxRoot ?? "",
      staleCount,
      totalBytes,
    },
    workflows: {
      image: { exists: imagePath ? existsSync(imagePath) : false, path: imagePath ?? "" },
      video: { exists: videoPath ? existsSync(videoPath) : false, path: videoPath ?? "" },
    },
  };
}

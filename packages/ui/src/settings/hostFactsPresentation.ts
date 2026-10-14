import type { HostFacts } from "@quin/services";

/**
 * 宿主事实的展示格式化（纯函数）。
 *
 * 抽出来是为了能被测：本仓库的 UI 用例不做组件渲染，而"几份副本、占多少、几份过期"
 * 与"模板在不在"这类文案的边界（0 份、拿不到事实、只有视频模板缺）恰好最容易写错。
 *
 * 一条口径：**未知与零值不同**。`null`（拿不到宿主事实）与 `count: 0`（真的没有副本）
 * 必须给出不同的结果——前者是"这次连接看不到"，后者是"这台机器没有"。
 */

export interface HostFactsPresentation {
  /** 沙箱副本那一行；`null` 表示拿不到宿主事实（应当整块不渲染）。 */
  readonly sandboxCopies: string | null;
  /** 图像工作流那一行。 */
  readonly workflowImage: string | null;
  /** 视频工作流那一行。 */
  readonly workflowVideo: string | null;
  /** 该不该提示"本地生成还差一步"（图像模板不在 = 本地出图会失败）。 */
  readonly imageWorkflowMissing: boolean;
}

export interface HostFactsPresentationCopy {
  readonly copies: (input: { count: number; humanBytes: string; staleCount: number }) => string;
  readonly copiesEmpty: string;
  readonly workflowImage: (input: { exists: boolean; path: string }) => string;
  readonly workflowVideo: (input: { exists: boolean; path: string }) => string;
}

/** 人类可读的字节数（与 CLI 的 `formatBytes` 同口径：1024 进制、一位小数）。 */
export function formatHostBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KiB", "MiB", "GiB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(1)} ${units[unit]}`;
}

export function presentHostFacts(
  facts: HostFacts | null,
  copy: HostFactsPresentationCopy,
): HostFactsPresentation {
  if (facts === null) {
    return {
      imageWorkflowMissing: false,
      sandboxCopies: null,
      workflowImage: null,
      workflowVideo: null,
    };
  }

  const { count, staleCount, totalBytes } = facts.sandboxCopies;
  return {
    imageWorkflowMissing: !facts.workflows.image.exists,
    sandboxCopies:
      count === 0
        ? copy.copiesEmpty
        : copy.copies({ count, humanBytes: formatHostBytes(totalBytes), staleCount }),
    workflowImage: copy.workflowImage(facts.workflows.image),
    workflowVideo: copy.workflowVideo(facts.workflows.video),
  };
}

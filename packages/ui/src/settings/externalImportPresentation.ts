/**
 * 数据导入页的类目展示纯逻辑。
 *
 * 只做状态到文案键与参数的映射，不依赖 React 与 i18n 实例，方便 Task 8 组件直接复用与单测。
 * 所有函数都返回新对象，不修改传入的来源状态。
 */
import type {
  ExternalImportCategoryId,
  ExternalImportCategoryStatus,
  ExternalImportSourceStatus,
} from "@quin/shared";

/** 类目固定展示顺序：项目、会话、定时任务、记忆、能力。 */
export const EXTERNAL_IMPORT_CATEGORY_ORDER: readonly ExternalImportCategoryId[] = [
  "projects",
  "sessions",
  "automations",
  "memory",
  "capabilities",
];

/**
 * 界面实际展示的类目顺序（2026-12-23 需求）：
 * 「项目」不再单独展示，会话（任务记录）导入时按原路径自动归入对应项目。
 * 展示、默认勾选、计数与导入循环统一使用这份顺序，避免隐藏类目仍被静默导入。
 */
export const EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER: readonly ExternalImportCategoryId[] =
  EXTERNAL_IMPORT_CATEGORY_ORDER.filter((category) => category !== "projects");

/** 每个类目的勾选状态。 */
export type CategoryCheckState = Record<ExternalImportCategoryId, boolean>;

/** 单个类目扫描的前端视图态（不承载条目，只驱动文案）。 */
export type CategoryScanView = { status: "idle" | "loading" | "error" | "ready" };

/**
 * 取某个类目的新增总数。
 *
 * 会话类目沿用旧字段投影 `source.sessions.count`（非会话类目读各自的 `total`）。
 */
function categoryTotal(source: ExternalImportSourceStatus, category: ExternalImportCategoryId): number {
  if (category === "sessions") {
    return source.sessions.count;
  }
  return source.categories[category].total;
}

/** 默认勾选：类目受支持且确实有新增（total>0）时才勾上。隐藏的「项目」永不勾选。 */
export function defaultSelectedCategories(source: ExternalImportSourceStatus): CategoryCheckState {
  const next: CategoryCheckState = {
    sessions: false,
    projects: false,
    automations: false,
    memory: false,
    capabilities: false,
  };
  for (const category of EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER) {
    const status = source.categories[category];
    next[category] = status.supported && categoryTotal(source, category) > 0;
  }
  return next;
}

/** 已选择条数：选中、受支持且有新增的类目 `total` 之和（不含隐藏的「项目」）。 */
export function countSelectedItems(source: ExternalImportSourceStatus, selected: CategoryCheckState): number {
  let count = 0;
  for (const category of EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER) {
    if (!selected[category]) continue;
    if (!source.categories[category].supported) continue;
    count += categoryTotal(source, category);
  }
  return count;
}

/** 该类目当前是否可导入：已勾选、来源支持且存在新增。 */
export function canImportCategory(
  source: ExternalImportSourceStatus,
  category: ExternalImportCategoryId,
  selected: CategoryCheckState,
): boolean {
  return (
    selected[category] === true &&
    source.categories[category].supported &&
    categoryTotal(source, category) > 0
  );
}

/**
 * 按类目生成「发现 N 个…」的文案键与全部占位符参数。
 *
 * 细分参数一律补 0，保证任何 locale 的占位符集合都能被完整填充。
 */
export function formatCategoryCount(
  status: ExternalImportCategoryStatus,
  category: ExternalImportCategoryId,
): { id: string; values: Record<string, number> } {
  switch (category) {
    case "sessions":
      return { id: "externalImport.category.found", values: { count: status.total } };
    case "projects":
      return { id: "externalImport.category.projectsFound", values: { count: status.total } };
    case "automations":
      return {
        id: "externalImport.category.automationsFound",
        values: { count: status.total, runs: status.breakdown?.runs ?? 0 },
      };
    case "memory":
      return { id: "externalImport.category.memoryFound", values: { count: status.total } };
    case "capabilities":
      return {
        id: "externalImport.category.capabilitiesFound",
        values: {
          skills: status.breakdown?.skills ?? 0,
          mcp: status.breakdown?.mcp ?? 0,
          plugins: status.breakdown?.plugins ?? 0,
          commands: status.breakdown?.commands ?? 0,
        },
      };
  }
}

/**
 * 取类目描述文案，优先级：
 * 已完成 > 扫描中 > 扫描失败 > 不支持 > 无新增 / 发现数量。
 *
 * 未勾选但有新增时仍返回数量文案，让用户知道勾上会导入多少。
 */
export function formatCategoryStatusMessage(params: {
  source: ExternalImportSourceStatus;
  category: ExternalImportCategoryId;
  selected: boolean;
  scan?: CategoryScanView;
  completedCount?: number;
}): { id: string; values?: Record<string, number> } {
  const { source, category, scan } = params;
  if (params.completedCount !== undefined && params.completedCount > 0) {
    return { id: "externalImport.category.done", values: { count: params.completedCount } };
  }
  if (scan?.status === "loading") {
    return { id: "externalImport.category.scanning" };
  }
  if (scan?.status === "error") {
    return { id: "externalImport.category.scanFailed" };
  }
  const status = source.categories[category];
  // 检测阶段 provider 抛错：以 reason=scanFailed 区分「检测失败」与「没有新增」。
  if (status.reason === "scanFailed") {
    return { id: "externalImport.category.scanFailed" };
  }
  if (!status.supported) {
    return { id: "externalImport.category.unsupported" };
  }
  if (status.total <= 0) {
    return { id: "externalImport.category.noNew" };
  }
  return formatCategoryCount(status, category);
}
